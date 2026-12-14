import { BufferAttribute, BufferGeometry } from 'three'
// A strip shares vertices along the seam of consecutive road sections.
// Value per channel in this format is local metres, not texture repeats.
export class Slip {
  constructor(size = 16384) {
    this.n = this.m = 0
    this.p = new Float32Array(size * 3)
    this.t = new Float32Array(size * 2)
    this.k = new Int16Array(size * 4)
    this.i = new Uint32Array(size * 4)
  }
  expand(key) {
    const current = this[key]
    const next = new current.constructor(Math.round(current.length * 1.6))
    next.set(current)
    this[key] = next
  }
  vertex(q, y, s, d, kind, width = 0, span = 0, flags = 0) {
    let a = this.n++
    if (a * 3 + 2 >= this.p.length || a * 2 + 1 >= this.t.length || a * 4 + 3 >= this.k.length) {
      this.expand('p')
      this.expand('t')
      this.expand('k')
    }
    this.p[a * 3] = q[0]
    this.p[a * 3 + 1] = y
    this.p[a * 3 + 2] = q[1]
    this.t[a * 2] = s
    this.t[a * 2 + 1] = d
    this.k[a * 4] = kind
    this.k[a * 4 + 1] = Math.round(width * 256)
    this.k[a * 4 + 2] = Math.round(span * 64)
    this.k[a * 4 + 3] = flags
    return a
  }
  tri(a, b, c) {
    if (this.m + 3 >= this.i.length) this.expand('i')
    this.i[this.m++] = a
    this.i[this.m++] = b
    this.i[this.m++] = c
  }
  // Two consecutive transverse sections, both in the same direction.
  join(a, b) {
    for (let i = 1; i < a.length; i++) {
      this.tri(a[i - 1], a[i], b[i - 1])
      this.tri(b[i - 1], a[i], b[i])
    }
    return b
  }
  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(this.p.slice(0, this.n * 3), 3))
    g.setAttribute('uv', new BufferAttribute(this.t.slice(0, this.n * 2), 2))
    g.setAttribute('civil', new BufferAttribute(this.k.slice(0, this.n * 4), 4))
    g.setIndex(
      new BufferAttribute(
        this.n <= 65536 ? new Uint16Array(this.i.subarray(0, this.m)) : this.i.slice(0, this.m),
        1,
      ),
    )
    return g
  }
}
