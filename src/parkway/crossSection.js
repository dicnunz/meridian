// Manufacture the profile once. x is a distance from the signed
// shoulder (or the central axis), z goes from abutment to abutment.
// The same rail mould runs continuously through all widening lanes.
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { chordStep } from './swath.js'
export const conduit = ['bedA', 'bedB', 'axes', 'widths', 'rolls']

export function extrude(tier) {
  const p = [],
    n = [],
    k = [],
    index = []
  function face(side, left, right, kind, dark = 1, bright = dark, dx = 0, dy = 1) {
    const a = p.length / 3
    for (let [f, q] of [
      [0, left],
      [0, right],
      [1, right],
      [1, left],
    ]) {
      const [v, h, w = 1] = q
      p.push(v * side, h, f)
      n.push(dx * side, dy, w * side)
      k.push(kind, q === left ? dark : bright)
    }
    index.push(a, a + 1, a + 2, a + 2, a + 3, a)
  }
  function profile(side, kind, array, starting = 1, ending = 1) {
    for (let i = 1; i < array.length; i++) {
      const l = array[i - 1],
        h = array[i],
        u = h[0] - l[0],
        v = h[1] - l[1]
      const q = 1 / Math.hypot(u, v)
      face(side, l, h, h[4] ?? kind, l[3] ?? starting, h[3] ?? ending, -v * q, u * q)
    }
  }
  // Flags for the section shader. 0 is the wearing course, 1 poured
  // concrete, 2 median, 3 fascia, 4 steelwork, 5 box girder and 6 rail.
  face(1, [0, 0, -1], [0, 0], 0)
  for (let s of [-1, 1]) {
    if (tier === 0) {
      // Cast median with a low tyre kicker, a chamfer and a cap.
      profile(s, 2, [
        [0.002, 1.097, 0],
        [0.153, 1.097, 0],
        [0.187, 1.069, 0],
        [0.238, 0.428, 0, 0.89],
        [0.439, 0.142, 0, 0.86],
        [0.441, 0, 0, 0.48],
      ])
      // Rebated parapet, metal handrail and exposed underside.
      profile(s, 1, [
        [-0.506, 0, 1, 0.44],
        [-0.499, 0.107, 1, 0.79],
        [-0.358, 0.242, 1, 0.864],
        [-0.278, 0.754],
        [-0.25, 0.797],
        [-0.042, 0.797],
        [0, 0.763],
        [0, 0.178],
        [0.051, 0.132],
        [0.051, -0.104, 1, 0.84, 3],
        [0.021, -0.144, 1, 0.76],
        [0, -0.394, 1, 0.91],
        [0, -0.486, 1, 0.96, 3],
        [-0.233, -0.486, 1, 0.91],
        [-0.25, -0.431, 1, 0.716],
        [-0.417, -0.431, 1, 0.648],
        [-0.468, -0.56, 1, 0.62],
        [-0.9, -0.619, 1, 0.46],
      ])
      profile(s, 6, [
        [-0.235, 0.987],
        [-0.235, 1.061],
        [-0.2, 1.094],
        [-0.091, 1.094],
        [-0.051, 1.054],
        [-0.051, 0.984],
        [-0.085, 0.952],
        [-0.198, 0.952],
        [-0.235, 0.987],
      ])
      profile(s, 4, [
        [-0.58, -0.535, 1, 0.53],
        [-0.58, -0.85, 1, 0.699],
        [-0.812, -0.85, 1, 0.622],
        [-0.812, -0.59, 1, 0.48],
      ])
      profile(s, 5, [
        [-0.87, -0.611, 1, 0.45],
        [-1.03, -1.867, 1, 0.82],
        [-1.19, -1.966, 1, 0.85, 4],
        [-1.161, -2.054, 1, 0.89, 4],
        [-1.498, -2.054, 1, 0.801],
        [-1.498, -1.986, 1, 0.52, 4],
      ])
    } else if (tier === 1) {
      profile(s, 2, [
        [0.002, 1.082, 0],
        [0.191, 1.082, 0],
        [0.326, 0, 0, 0.597],
      ])
      profile(s, 1, [
        [-0.39, 0, 1, 0.63],
        [-0.246, 0.896],
        [-0.028, 0.896],
        [0, 0.171],
        [0, -0.408, 1, 0.9, 3],
        [-0.921, -0.652, 1, 0.48],
        [-1.21, -2, 1, 0.82, 5],
      ])
    } else if (tier === 2) {
      face(s, [0.28, 1.06, 0], [0.33, 0, 0], 2, 1, 0.7, 1, 0)
      face(s, [-0.26, 0], [-0.112, 0.876], 1, 0.73, 1, -0.99, 0.08)
      face(s, [-0.112, 0.876], [-0.573, -1.982], 3, 1, 0.73, 0.998, -0.052)
    } else {
      face(s, [0, 0.407], [-0.109, -1.99], 3, 1, 0.81, 1, 0)
    }
  }
  const d = tier === 0 ? -1.481 : tier === 1 ? -1.208 : tier === 2 ? -0.576 : -0.109
  face(1, [d, -1.987], [-d, -1.987, -1], 5, 0.545, 0.545, 0, -1)
  const g = new BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new Float32BufferAttribute(n, 3))
  g.setAttribute('uv', new Float32BufferAttribute(k, 2))
  return g
}
export const cadency = (r) => (r.paintScale ??= (Math.round(r.len / 48) * 48) / r.len)
const taper = (r, j) => Math.max(0.048, Math.min(1, (r.link.from ? r.len - r.s[j] : r.s[j]) * 0.103))
const typeOf = (r) =>
  r.closed ? 0 : r.link.kind === 'loop' ? 2 : r.link.kind === 'right' ? 1 : r.link.from ? 4 : 3
export const bandId = (r) => (r.closed ? r.id : (r.link.from || r.link.to).route)

export function emitDeck(chord) {
  return ({ r, a, b }, sink) => {
    const scale = cadency(r),
      step = chord < 10 ? 1 : chordStep(r, chord)
    const size = Math.ceil((b - a) / step)
    const target = sink.reserve(size)
    const type = typeOf(r),
      id = bandId(r)
    let k = sink.at,
      j = a
    for (let m = 1; m <= size; m++) {
      const q = a + Math.round((m * (b - a)) / size)
      const start = r.s[j] * scale,
        origin = Math.floor(start / 1920) * 1920
      target[k++] = r.x[j]
      target[k++] = r.y[j]
      target[k++] = r.z[j]
      target[k++] = start - origin
      target[k++] = r.x[q]
      target[k++] = r.y[q]
      target[k++] = r.z[q]
      target[k++] = r.s[q] * scale - origin
      target[k++] = r.dx[j]
      target[k++] = r.dz[j]
      target[k++] = r.dx[q]
      target[k++] = r.dz[q]
      if (r.closed) {
        target[k++] = 13 + r.wings[j * 4]
        target[k++] = 13 + r.wings[q * 4 - 3]
        target[k++] = 13 + r.wings[j * 4 + 2]
        target[k++] = 13 + r.wings[q * 4 - 1]
        target[k++] = 0
        target[k++] = 0
      } else {
        target[k++] = 3
        target[k++] = 3
        target[k++] = type >= 3 ? taper(r, j) : 1
        target[k++] = type >= 3 ? taper(r, q) : 1
        target[k++] = r.bank[j]
        target[k++] = r.bank[q]
      }
      target[k++] = id
      target[k++] = type
      j = q
    }
  }
}

export function retaining() {
  const p = [],
    n = [],
    uv = [],
    index = []
  for (let side of [-1, 1]) {
    const k = p.length / 3
    for (let [f, h, d] of [
      [0, -0.345, 0.461],
      [1, -0.345, 0.461],
      [1, -9.88, 0.079],
      [0, -9.88, 0.079],
    ]) {
      p.push(-d * side, h, f)
      n.push(side, 0.047, side)
      uv.push(7, h < -1 ? 0.81 : 0.69)
    }
    index.push(k, k + 1, k + 2, k + 2, k + 3, k)
  }
  const g = new BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new Float32BufferAttribute(n, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return g
}
export function emitWall() {
  const draw = emitDeck(1)
  return (z, sink) => {
    const a = z.r.abutment
    if (a && z.a >= a.low && z.b <= a.high) draw(z, sink)
  }
}
