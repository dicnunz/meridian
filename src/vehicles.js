// Parametric road vehicles. Body and glass are independent reusable
// indexed surfaces. The reference wheelbase is adjusted by platform.js.
import * as T from 'three'
import { compactCar } from './motors/compact.js'
import { coach } from './motors/coach.js'
const PI = Math.PI,
  tau = PI * 2,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs
const mix = (a, b, t) => a + (b - a) * t
const steps = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
const sides = [-1, 1],
  white = 0xffffff
export const autoColours = [
  0x8b2016, 0xded8c5, 0x707e86, 0x2d546f, 0x27332e, 0xbdb9ab, 0xbd8140, 0x26364d, 0x34353b, 0x86857e,
  0x234441, 0x232124, 0xbfc3c7, 0x64212d, 0x9a6951, 0xdedcda,
]
export class Panels {
  constructor() {
    this.positions = []
    this.uv = []
    this.tints = []
    this.index = []
    this.welds = []
    this.slopes = []
  }
  // Shared rows provide smoothly interpolated highlights. Each separate
  // patch keeps a sharp outer boundary at seams, lamps and window gaskets.
  patch(horizontal, vertical, fn, colour = white, id = 0, loop = false) {
    const U = typeof horizontal === 'number' ? steps(horizontal) : horizontal
    const V = typeof vertical === 'number' ? steps(vertical) : vertical
    const r = (colour >> 16) / 255,
      g = ((colour >> 8) & 255) / 255,
      b = (colour & 255) / 255
    const start = this.positions.length / 3,
      n = U.length
    for (let j = 0; j < V.length; j++) {
      const row = start + j * n
      for (let i = 0; i < n; i++) {
        const point = fn(U[i], V[j])
        this.positions.push(point[0], point[1], point[2])
        this.tints.push(r, g, b, id)
        this.uv.push(i / (n - 1 || 1), j / (V.length - 1 || 1))
        if (i && j) {
          const k = row + i
          this.index.push(k - n - 1, k - n, k, k - n - 1, k, k - 1)
        }
      }
      if (loop) this.welds.push(row, row + n - 1)
    }
  }
  triangle(a, b, c, colour, id = 0) {
    const first = this.positions.length / 3
    for (const p of [a, b, c]) {
      this.positions.push(...p)
      this.uv.push(0, 0)
      this.tints.push((colour >> 16) / 255, ((colour >> 8) & 255) / 255, (colour & 255) / 255, id)
    }
    this.index.push(first, first + 1, first + 2)
  }
  quad(a, b, c, d, colour, id = 0) {
    this.patch(1, 1, (x, y) => (y ? (x ? c : d) : x ? b : a), colour, id)
  }
  // A tapered band between two arbitrary points.
  rod(a, b, r, col, id = 0, n = 5, r2 = r) {
    const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    const right = new T.Vector3(0, 1, 0)
    if (abs(axis.y) > 0.942) right.set(1, 0, 0)
    right.cross(axis).normalize()
    const up = axis.clone().cross(right)
    this.patch(
      n,
      1,
      (u, v) => {
        const radius = v ? r2 : r,
          x = cos(tau * u) * radius,
          y = sin(tau * u) * radius,
          pt = v ? b : a
        return [
          pt[0] + right.x * x + up.x * y,
          pt[1] + right.y * x + up.y * y,
          pt[2] + right.z * x + up.z * y,
        ]
      },
      col,
      id,
      true,
    )
  }
  // Finish a surface of revolution at one shared centre. Leaving a
  // very small circle makes a pinhole and creates sub-pixel slivers.
  pole(first, steps, point, col, id, start = false) {
    const k = this.positions.length / 3
    this.positions.push(...point)
    this.uv.push(0.5, start ? 0 : 1)
    this.tints.push((col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255, id)
    for (let i = 0; i < steps; i++) {
      const j = first + i
      if (start) this.index.push(k, j + 1, j)
      else this.index.push(j, j + 1, k)
    }
    return k
  }
  oval(x, y, z, w, h, d, col, id = 0, n = 9, m = 5) {
    const cols = n + 1
    const first = this.positions.length / 3
    const r = (col >> 16) / 255,
      g = ((col >> 8) & 255) / 255,
      b = (col & 255) / 255
    for (let j = 1; j < m; j++) {
      const t = (j / m - 0.5) * PI
      const rad = cos(t),
        ny = sin(t) / h
      for (let i = 0; i <= n; i++) {
        const a = (tau * (i % n)) / n
        const u = rad * cos(a),
          v = rad * sin(a)
        const k = this.positions.length / 3
        this.positions.push(x + w * u, y + h * sin(t), z + d * v)
        this.tints.push(r, g, b, id)
        this.uv.push(i / n, j / m)
        if (i && j > 1) this.index.push(k - cols - 1, k - cols, k, k - cols - 1, k, k - 1)
        const nx = u / w,
          nz = v / d
        const len = -1 / Math.sqrt(nx * nx + ny * ny + nz * nz)
        this.slopes.push(k, nx * len, ny * len, nz * len)
      }
    }
    this.slopes.push(this.pole(first, n, [x, y - h, z], col, id, true), 0, 1, 0)
    this.slopes.push(this.pole(first + cols * (m - 2), n, [x, y + h, z], col, id), 0, -1, 0)
  }
  bar(x, y, z, w, h, d, col, id = 0) {
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    const p = (j, s) => [x + ring[j][0] * w * 0.5, y + h * s * 0.5, z + ring[j][1] * d * 0.5]
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4
      this.quad(p(i, -1), p(k, -1), p(k, 1), p(i, 1), col, id)
    }
    for (let s of sides) this.quad(p(0, s), p(1, s), p(2, s), p(3, s), col, id)
  }
  build() {
    if (!this.index.length) return null
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('tint', new T.Float32BufferAttribute(this.tints, 4))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const norm = g.attributes.normal
    const a = new T.Vector3(),
      b = new T.Vector3()
    for (let k = 0; k < this.welds.length; k += 2) {
      const i = this.welds[k],
        j = this.welds[k + 1]
      a.fromBufferAttribute(norm, i).add(b.fromBufferAttribute(norm, j)).normalize()
      norm.setXYZ(i, a.x, a.y, a.z)
      norm.setXYZ(j, a.x, a.y, a.z)
    }
    for (let k = 0; k < this.slopes.length; k += 4)
      norm.setXYZ(this.slopes[k], this.slopes[k + 1], this.slopes[k + 2], this.slopes[k + 3])
    return g
  }
}

export function makeAuto(variant, tier, parked = false, compact = false) {
  const shape = coach(new Panels(), new Panels(), variant, tier, parked)
  return compact && tier === 2 ? compactCar(shape, variant, parked) : shape
}
