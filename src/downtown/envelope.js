// A facade is a collection of complete openings. Measure the finished
// wall before choosing their spacing. No window wraps a corner, straddles
// a cornice or ends up on the underside of a setback.
import { BufferGeometry, BufferAttribute } from 'three'
import { Batch } from '../batch.js'
import { C } from '../roads/frame.js'
import { storeys as elevations, balconyBay } from './courses.js'
const { min, max, round, abs, hypot, imul } = Math
const ring = (x) => x - round(x / C) * C
const stone = 14
function digest(x) {
  x = imul(x ^ (x >>> 16), 0x7feb352d)
  x = imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) & 65535
}
const byte = (x) => max(0, min(255, round(x)))
const dim = (x) => max(1, min(65535, round(x * 4096)))
export function elevationPitch(m, key, type) {
  if (type === 6) return 2.83
  const p = (key >>> 7) & 7
  return m === 6
    ? p < 2
      ? 2.493
      : p === 2
        ? 3.466
        : 2.907
    : m === 17
      ? p > 4
        ? 2.413
        : 2.193
      : p === 3
        ? 2.898
        : 3.567
}

class Curtain {
  constructor() {
    this.p = []
    this.st = []
    this.c = []
    this.s = []
    this.b = []
    this.i = []
  }
  face(world, a, b, c, d, col, m, x, y, shade, key, number) {
    const j = this.p.length / 3
    const left = world.point(...a),
      right = world.point(...b)
    const tx = right[0] - left[0],
      tz = right[2] - left[2]
    const width = hypot(tx, tz)
    const h = c[1] - b[1]
    const n = 32767 / max(0.001, width)
    const along = round(n * tx),
      away = round(n * tz)
    const tint = 0.849 + 0.151 * shade
    const r = byte((col >> 16) * tint),
      g = byte(((col >> 8) & 255) * tint),
      z = byte((col & 255) * tint)
    const panel = world.tenant
    const gallery =
      panel?.style === 2 &&
      panel.shop > 0 &&
      a[1] >= panel.shop - 0.01 &&
      abs(b[2] - a[2]) < 0.1 &&
      m === 39
    const type =
      panel?.portico != null
        ? 32 + (m - 390) * 8 + panel.portico
        : gallery
          ? 16 + balconyBay(panel.seed, x)
          : m >= 390
            ? 4 + (m - 390)
            : m === 6
              ? 1
              : m === 17
                ? 2
                : 3
    const u = dim(width / x),
      v = dim(h / y)
    this.p.push(...left, ...right, ...world.point(...c), ...world.point(...d))
    this.st.push(0, 0, x, 0, x, y, 0, y)
    for (let k = 0; k < 4; k++) {
      this.b.push(along, away)
      this.s.push(key, number, u, v)
      this.c.push(r, g, z, type)
    }
    this.i.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  finish(shell) {
    if (!this.p.length) return
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3))
    g.setAttribute('uv', new BufferAttribute(new Uint16Array(this.st), 2))
    g.setAttribute('bearings', new BufferAttribute(new Int16Array(this.b), 2, true))
    g.setAttribute('parcel', new BufferAttribute(new Uint16Array(this.s), 4))
    g.setAttribute('mortar', new BufferAttribute(new Uint8Array(this.c), 4))
    g.setIndex(this.i)
    g.userData.bounds = []
    g.userData.roofs = []
    // Occluders, horizon mass and glazed faces must switch on one and
    // the same frame, even when the car mirror sees a different street.
    if (!shell.boundingSphere) shell.computeBoundingSphere()
    const extent = shell.boundingSphere
    // Keep the original centre of the survey cell. Only increase the
    // radius if a jamb projects beyond the rest of its assembly.
    for (let i = 0; i < this.p.length; i += 3) {
      const d =
        (this.p[i] - extent.center.x) ** 2 +
        (this.p[i + 1] - extent.center.y) ** 2 +
        (this.p[i + 2] - extent.center.z) ** 2
      if (d > extent.radius * extent.radius) extent.radius = Math.sqrt(d)
    }
    g.boundingSphere = extent.clone()
    return g
  }
}

// Rigid and glazed batches share the very same frame. Curved profiles,
// districts arriving from a worker and the synchronous close view all
// use this path. The address is independent of stream order and LOD.
export class District extends Batch {
  constructor(profile) {
    super(profile)
    this.bays = new Curtain()
    this.tenant = null
  }
  lease(seed, style = -1, shop = 0) {
    const x = round(ring(this.x) * 16),
      z = round(this.z * 16)
    const id = digest(imul(x, 0x5b1d36f1) ^ imul(z, 0xdab89bc1) ^ seed)
    this.tenant = { id, style, shop, seed }
  }
  quad(a, b, c, d, col, m = 0, u = 1, v = 1, shade = 1, form = 1) {
    const fitted = m >= 390 && m <= 395
    if (!fitted && m !== 6 && m !== 17 && m !== 39) return super.quad(a, b, c, d, col, m, u, v, shade, form)
    const width = hypot(b[0] - a[0], b[2] - a[2]),
      height = c[1] - b[1]
    if (width < 0.726 || height < 2.204 || abs(a[1] - b[1]) > 0.004 || abs(c[1] - d[1]) > 0.004)
      return super.quad(a, b, c, d, col, stone, u, v, shade, form)
    const tenant = this.tenant
    const key = tenant?.id ?? digest(round(ring(this.x) * 16) + round(this.z * 16) * 811)
    const family = tenant?.style ?? -1
    const level = tenant?.shop ?? 0
    const pitch = elevationPitch(m, key, family)
    const bays = fitted
      ? max(1, round(u))
      : family === 6 && abs(b[2] - a[2]) < 0.1
        ? 10
        : max(1, round(width / pitch))
    function wall(world, lo, ro, rt, lt, floors) {
      // The side, the height of its sill and the actual endpoints keep
      // two neighbouring elevations distinct even across the ring seam.
      const seed =
        imul(round(lo[0] * 71), 73513) + imul(round(lo[2] * 71), 8629) + imul(round(lo[1] * 101), 21283)
      const number = digest(
        seed +
          imul(round(ro[0] * 31), 38419) +
          imul(round(ro[2] * 31), 50773) +
          key +
          round(ring(world.x) * 8) * 71 +
          round(world.z * 8) * 239,
      )
      world.bays.face(world, lo, ro, rt, lt, col, m, bays, floors, shade, key, number)
    }
    // A recessed, enterable lobby disappears on the distant mesh.
    // Replace only the lobby so that every upper room keeps its owner.
    if (
      !fitted &&
      level > 0 &&
      a[1] < 0.001 &&
      c[1] > level + 0.02 &&
      abs(a[0] - d[0]) + abs(a[2] - d[2]) < 0.01
    ) {
      const l = [a[0], level, a[2]],
        r = [b[0], level, b[2]]
      wall(this, a, b, r, l, 2)
      if (c[1] - level < 2.204) return super.quad(l, r, c, d, col, stone, u, c[1] - level, shade, form)
      wall(this, l, r, c, d, elevations(c[1] - level))
      return
    }
    wall(this, a, b, c, d, fitted ? max(1, round(v)) : elevations(height))
  }
}
