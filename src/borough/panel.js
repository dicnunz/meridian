import { BufferAttribute, BufferGeometry } from 'three'
import { triangles } from './polygon.js'
import { dist } from './axis.js'
const { min, max, round } = Math
export const stonework = {
  plinth: 48,
  concrete: 49,
  zinc: 50,
  slate: 51,
  flat: 52,
  metal: 53,
  thermal: 54,
  flute: 55,
  shine: 56,
  tar: 57,
  grille: 60,
  beacon: 61,
  light: 62,
  enamel: 63,
  bronze: 64,
  veil: 65,
  verdure: 66,
  gardenPane: 67,
  gardenDoor: 68,
}
const put = (a, i, c, k) => {
  a[i] = c >> 16
  a[i + 1] = c >> 8
  a[i + 2] = c
  a[i + 3] = k
}
// The broad geometry is shared by every detail level. Facade chart UVs
// run from left to right in the observer's frame, opposite to the
// traversal around a clockwise lot. A complete range of windows on
// many levels requires a single pair of triangles.
export class Panels {
  constructor(size = 65536) {
    this.size = size
    this.n = 0
    this.m = 0
    this.p = new Float32Array(size * 3)
    this.st = new Float32Array(size * 2)
    this.color = new Uint8Array(size * 4)
    this.trim = new Uint8Array(size * 4)
    this.rate = new Int16Array(size * 4)
    this.i = new Uint32Array(size * 3)
    this.base = 0
    this.o = 0.78
    this.key = 0
    this.shop = 0
  }
  expand() {
    this.size = Math.ceil(this.size * 1.53)
    for (let k of ['p', 'st', 'color', 'trim', 'rate', 'i']) {
      const a = this[k],
        b = new a.constructor(Math.ceil(a.length * 1.54))
      b.set(a)
      this[k] = b
    }
  }
  stamp(type, main, accent = 0xe1c9a5, w = 1, h = 1) {
    this.type = type
    this.main = main
    this.accent = accent
    this.w = round(w * 256)
    this.h = round(h * 256)
  }
  vertex(p, y, u, v, a = this.o) {
    if (this.n === this.size) this.expand()
    let i = this.n++
    this.p[i * 3] = p[0]
    this.p[i * 3 + 1] = y
    this.p[i * 3 + 2] = p[1]
    this.st[i * 2] = u
    this.st[i * 2 + 1] = v
    put(this.color, i * 4, this.main, this.type)
    put(this.trim, i * 4, this.accent, this.key)
    this.rate[i * 4] = this.w
    this.rate[i * 4 + 1] = this.h
    this.rate[i * 4 + 2] = round(this.base * 128)
    this.rate[i * 4 + 3] = round(min(1, max(0, a)) * 1024) * 16 + this.shop
    return i
  }
  face(i, j, k) {
    if (this.m + 3 >= this.i.length) this.expand()
    this.i[this.m++] = i
    this.i[this.m++] = j
    this.i[this.m++] = k
  }
  quad() {
    const i = this.n
    this.face(i - 4, i - 3, i - 2)
    this.face(i - 4, i - 2, i - 1)
  }
  span(a, b, low, high, u0, u1, v0, v1, occ = null) {
    this.vertex(b, low, u0, v0, occ?.[0])
    this.vertex(a, low, u1, v0, occ?.[1])
    this.vertex(a, high, u1, v1, occ?.[2])
    this.vertex(b, high, u0, v1, occ?.[3])
    this.quad()
  }
  roof(ring, h, reverse = false) {
    const first = this.n
    for (let p of ring) this.vertex(p, h, p[0], p[1], 0.963)
    triangles(ring, (a, b, c) => this.face(first + a, first + (reverse ? c : b), first + (reverse ? b : c)))
  }
  ribbon(A, B, low, high, reverse = false) {
    const stride = A.length
    for (let k = 0; k < stride; k++) {
      const j = (k + 1) % stride,
        a = A[k],
        b = A[j],
        c = B[k],
        d = B[j]
      const w = dist(a, b),
        h = Math.hypot(high - low, dist(a, c))
      if (reverse) {
        this.vertex(a, low, 0, 0)
        this.vertex(b, low, w, 0)
        this.vertex(d, high, w, h)
        this.vertex(c, high, 0, h)
      } else {
        this.vertex(b, low, 0, 0)
        this.vertex(a, low, w, 0)
        this.vertex(c, high, w, h)
        this.vertex(d, high, 0, h)
      }
      this.quad()
    }
  }
  build() {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(this.p.slice(0, this.n * 3), 3))
    g.setAttribute('uv', new BufferAttribute(this.st.slice(0, this.n * 2), 2))
    g.setAttribute('paint', new BufferAttribute(this.color.slice(0, this.n * 4), 4, true))
    g.setAttribute('returns', new BufferAttribute(this.trim.slice(0, this.n * 4), 4, true))
    g.setAttribute('pitch', new BufferAttribute(this.rate.slice(0, this.n * 4), 4))
    g.setIndex(
      new BufferAttribute(
        this.n <= 65536 ? new Uint16Array(this.i.subarray(0, this.m)) : this.i.slice(0, this.m),
        1,
      ),
    )
    return g
  }
}
