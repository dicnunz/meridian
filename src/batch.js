import * as T from 'three'
const beamShade = [0.95, 0.71, 1.14, 0.67]
// Most houses follow the cardinal grid. For a diagonal footprint, retain
// the plan angle so that an open door stays open in the collision mesh.
function bounds(x, y, z, w, h, d, a, b) {
  return Math.abs(b) < 0.00001
    ? [x, y, z, w / 2, h, d / 2]
    : Math.abs(a) < 0.00001
      ? [x, y, z, d / 2, h, w / 2]
      : [x, y, z, w / 2, h, d / 2, a, b]
}
export function contact(box, x, z, pad = 0) {
  x -= box[0]
  z -= box[2]
  if (box.length === 6) return Math.abs(x) < box[3] + pad && Math.abs(z) < box[5] + pad
  if (box.length === 7) return x * x + z * z < (box[3] + pad) ** 2
  return (
    Math.abs(box[6] * x - box[7] * z) < box[3] + pad && Math.abs(box[7] * x + box[6] * z) < box[5] + pad
  )
}
// Batch static meshes per survey cell. Local building Y is relative to its foundation.
export class Batch {
  constructor(profile = false) {
    // Keep the extra dimensions only on assemblies that can be inspected
    // at arm's length. One packed entry per face during construction.
    this.profiles = profile === true ? [] : null
    this.p = []
    this.c = []
    this.st = []
    this.i = []
    this.bounds = []
    this.roofs = []
    this.origin(0, 0, 0)
  }
  origin(x, y, z, rot = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.a = Math.cos(rot)
    this.b = Math.sin(rot)
  }
  point(x, y, z) {
    return [this.x + x * this.a + z * this.b, this.y + y, this.z + z * this.a - x * this.b]
  }
  block(x, y, z, w, h, d) {
    let [a, b, c] = this.point(x, y, z)
    this.bounds.push(bounds(a, b, c, w, h * 0.5, d, this.a, this.b))
  }
  column(x, y, z, r, h) {
    this.bounds.push([...this.point(x, y, z), r, h * 0.5, r, 1])
  }
  shelter(w, h, d) {
    this.roofs.push(bounds(this.x, this.y, this.z, w, h, d, this.a, this.b))
  }
  quad(a, b, c, d, col, m = 0, u = 1, v = 1, shade = 1, form = 1) {
    if (this.profiles)
      this.profiles.push((form << 16) | Math.min(65535, Math.max(1, Math.round(shade * 4096))))
    let j = this.p.length / 3
    let A = (col >> 16) & 255,
      B = (col >> 8) & 255,
      D = col & 255
    // Avoid the intermediate arrays and spread calls for the common
    // rigid frame. The ring builder has a curved point transform.
    if (this.point === Batch.prototype.point) {
      const co = this.a,
        si = this.b,
        x = this.x,
        y = this.y,
        z = this.z
      this.p.push(
        x + a[0] * co + a[2] * si,
        y + a[1],
        z + a[2] * co - a[0] * si,
        x + b[0] * co + b[2] * si,
        y + b[1],
        z + b[2] * co - b[0] * si,
        x + c[0] * co + c[2] * si,
        y + c[1],
        z + c[2] * co - c[0] * si,
        x + d[0] * co + d[2] * si,
        y + d[1],
        z + d[2] * co - d[0] * si,
      )
    } else for (const q of [a, b, c, d]) this.p.push(...this.point(...q))
    A = (A * shade) / 255
    B = (B * shade) / 255
    D = (D * shade) / 255
    this.c.push(A, B, D, m, A, B, D, m, A, B, D, m, A, B, D, m)
    this.st.push(0, 0, u, 0, u, v, 0, v)
    this.i.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  box(x, y, z, w, h, d, col, m = 0, lid = null) {
    let a = x - w * 0.5,
      b = x + w * 0.5,
      c = y - h * 0.5,
      e = y + h * 0.5,
      f = z - d * 0.5,
      g = z + d * 0.5
    let p = [a, c, g],
      q = [b, c, g],
      r = [b, e, g],
      s = [a, e, g],
      t = [a, c, f],
      u = [b, c, f],
      v = [b, e, f],
      l = [a, e, f]
    this.quad(p, q, r, s, col, m, w, h, 0.83, 2)
    this.quad(u, t, l, v, col, m, w, h, 1.04, 2)
    this.quad(q, u, v, r, col, m, d, h, 1.12, 2)
    this.quad(t, p, s, l, col, m, d, h, 0.68, 2)
    if (Array.isArray(lid)) this.quad(s, r, v, l, lid[0], lid[1], w, d)
    else this.quad(s, r, v, l, col, m, w, d, 1.19, 2)
    this.quad(t, u, q, p, col, m, w, d, 0.51, 2)
  }
  tube(x, y, z, r, h, col, m = 0, n = 14, top = r) {
    for (let i = 0; i < n; i++) {
      let a = (i * Math.PI * 2) / n,
        b = ((i + 1) * Math.PI * 2) / n
      const at = (t, v) => [x + Math.sin(t) * (v ? top : r), y + h * v, z + Math.cos(t) * (v ? top : r)]
      this.quad(
        at(a, 0),
        at(b, 0),
        at(b, 1),
        at(a, 1),
        col,
        m,
        (r * 6.28) / n,
        h,
        0.77 + 0.36 * Math.sin(a - 0.46),
        n + 4,
      )
      this.quad(at(a, 1), at(b, 1), [x, y + h, z], [x, y + h, z], col, m)
    }
  }
  beam(a, b, w, col, m = 0) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2]
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz)
    const inv = 1 / (length || 1),
      x = dx * inv,
      y = dy * inv,
      z = dz * inv
    const axial = Math.abs(y) > 0.97
    const scale = (w * 0.5) / (Math.sqrt(x * x + (axial ? y * y : z * z)) || 1)
    const ux = (axial ? y : -z) * scale,
      uy = axial ? -x * scale : 0,
      uz = axial ? 0 : x * scale
    const vx = y * uz - z * uy,
      vy = z * ux - x * uz,
      vz = x * uy - y * ux
    const pts = (this.beamPoints ??= Array.from({ length: 8 }, () => [0, 0, 0]))
    for (let i = 0; i < 4; i++) {
      const su = i < 2 ? 1 : -1,
        sv = i === 0 || i === 3 ? 1 : -1
      const u = pts[i],
        v = pts[i + 4]
      u[0] = a[0] + su * ux + sv * vx
      u[1] = a[1] + su * uy + sv * vy
      u[2] = a[2] + su * uz + sv * vz
      v[0] = b[0] + su * ux + sv * vx
      v[1] = b[1] + su * uy + sv * vy
      v[2] = b[2] + su * uz + sv * vz
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) & 3
      this.quad(pts[i], pts[i + 4], pts[j + 4], pts[j], col, m, length, w, beamShade[i], 3)
    }
  }
  // A named curved patch supplies normals at the four corners of the
  // previously emitted face. Keep them sparse until the buffer is built.
  soften(a, b, c, d) {
    if (!this.profiles) return
    this.curves ??= new Map()
    const data = []
    for (const n of [a, b, c, d]) {
      const [x, y, z] = n,
        q = 1 / (Math.hypot(x, y, z) || 1)
      data.push((this.a * x + this.b * z) * q, y * q, (this.a * z - this.b * x) * q)
    }
    this.curves.set(this.p.length / 12 - 1, data)
  }
  build() {
    if (!this.i.length) return null
    let g = geo({ position: [this.p, 3], uv: [this.st, 2], tint: [this.c, 4] }, this.i)
    if (this.profiles && this.profiles.length * 12 === this.p.length) {
      // Millimetre dimensions are copied to all four corners. This makes
      // the edge distance available after triangle and LOD selection.
      const data = new Uint16Array(this.profiles.length * 16)
      for (let i = 0, d = 0; i < this.profiles.length; i++) {
        const u = Math.min(65535, Math.round(Math.abs(this.st[8 * i + 2]) * 1024)),
          v = Math.min(65535, Math.round(Math.abs(this.st[8 * i + 5]) * 1024)),
          bits = this.profiles[i]
        for (let j = 0; j < 4; j++) {
          data[d++] = u
          data[d++] = v
          data[d++] = bits & 65535
          data[d++] = bits >>> 16
        }
      }
      g.setAttribute('facet', new T.Uint16BufferAttribute(data, 4))
    }
    if (this.curves) {
      const normals = new Int8Array(this.p.length)
      for (const [index, v] of this.curves)
        for (let j = 0; j < 12; j++) normals[index * 12 + j] = Math.round(v[j] * 127)
      g.setAttribute('roundNormal', new T.BufferAttribute(normals, 3, true))
    }
    if (this.indirect) g.setAttribute('radiosity', new T.BufferAttribute(this.indirect, 2))
    g.userData.bounds = this.bounds
    g.userData.roofs = this.roofs
    return g
  }
}
export function geo(attrs, indices) {
  let g = new T.BufferGeometry()
  for (let [name, [arr, n]] of Object.entries(attrs))
    g.setAttribute(name, new T.Float32BufferAttribute(arr, n))
  if (indices) g.setIndex(indices)
  return g
}
