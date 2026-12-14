import * as T from 'three'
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
  constructor() {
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
  quad(a, b, c, d, col, m = 0, u = 1, v = 1, shade = 1) {
    let j = this.p.length / 3
    let A = (col >> 16) & 255,
      B = (col >> 8) & 255,
      D = col & 255
    for (let q of [a, b, c, d]) {
      this.p.push(...this.point(...q))
      this.c.push((A * shade) / 255, (B * shade) / 255, (D * shade) / 255, m)
    }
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
    this.quad(p, q, r, s, col, m, w, h, 0.83)
    this.quad(u, t, l, v, col, m, w, h, 1.04)
    this.quad(q, u, v, r, col, m, d, h, 1.12)
    this.quad(t, p, s, l, col, m, d, h, 0.68)
    if (Array.isArray(lid)) this.quad(s, r, v, l, lid[0], lid[1], w, d)
    else this.quad(s, r, v, l, col, m, w, d, 1.19)
    this.quad(t, u, q, p, col, m, w, d, 0.51)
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
      )
      this.quad(at(a, 1), at(b, 1), [x, y + h, z], [x, y + h, z], col, m)
    }
  }
  beam(a, b, w, col, m = 0) {
    let A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      d = B.clone().sub(A).normalize(),
      p = new T.Vector3(0, 1, 0)
    if (Math.abs(d.y) > 0.97) p.set(0, 0, 1)
    let u = d
        .clone()
        .cross(p)
        .normalize()
        .multiplyScalar(w / 2),
      v = d.clone().cross(u)
    const point = (o, i) =>
      o.clone().addScaledVector(u, [1, 1, -1, -1][i]).addScaledVector(v, [1, -1, -1, 1][i]).toArray()
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      this.quad(
        point(A, i),
        point(B, i),
        point(B, j),
        point(A, j),
        col,
        m,
        A.distanceTo(B),
        w,
        [0.95, 0.71, 1.14, 0.67][i],
      )
    }
  }
  build() {
    if (!this.i.length) return null
    let g = geo({ position: [this.p, 3], uv: [this.st, 2], tint: [this.c, 4] }, this.i)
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
