import { curveGrid, curveIndex } from '../curveIndex.js'
import { Batch } from '../batch.js'
import { BufferGeometry, BufferAttribute } from 'three'

// Runtime storage for the station fabricator. Geometry tools still see
// exact survey vertices and the same per-face material ids. Vertex art
// arrives in its original eight-bit channels. There is no temporary
// JS array per normal, repeated index list or float colour copy.
// Double texture coordinates are retained until bevel widths have been
// computed. Shader buffers themselves use ordinary float coordinates.
export class Slab extends Batch {
  constructor(tag) {
    super(false)
    this.size = 0
    this.count = 0
    this.uvEnd = 0
    this.colourEnd = 0
    this.tag = tag
    this.normals = null
    this.facets = null
    this.grids = tag.curves && !tag.chart ? [] : null
    this.i = { length: 0 }
  }
  recordGrid(n, m, shape) {
    curveGrid(this.grids, this.count, n, m, shape)
  }
  reserve() {
    const expand = (type, list, size) => {
      const out = new type(size)
      if (list?.length) out.set(list)
      return out
    }
    const n = (this.size = Math.max(256, this.size * 2))
    this.p = expand(this.tag.chart ? Float64Array : Float32Array, this.p, n * 12)
    this.st = expand(Float64Array, this.st, n * 8)
    this.c = expand(this.tag.leaf ? Float64Array : Uint8Array, this.c, n * 16)
    if (!this.tag.leaf) this.facets = expand(Uint32Array, this.facets, n)
    if (this.normals) this.normals = expand(Int8Array, this.normals, n * 12)
  }
  quad(a, b, c, d, col, m = 0, u = 1, v = 1, shade = 1, form = 1) {
    if (this.count === this.size) this.reserve()
    const n = this.count++
    let j = n * 12
    const p = this.p,
      ca = this.a,
      si = this.b,
      x = this.x,
      y = this.y,
      z = this.z
    p[j++] = x + a[0] * ca + a[2] * si
    p[j++] = y + a[1]
    p[j++] = z + a[2] * ca - a[0] * si
    p[j++] = x + b[0] * ca + b[2] * si
    p[j++] = y + b[1]
    p[j++] = z + b[2] * ca - b[0] * si
    p[j++] = x + c[0] * ca + c[2] * si
    p[j++] = y + c[1]
    p[j++] = z + c[2] * ca - c[0] * si
    p[j++] = x + d[0] * ca + d[2] * si
    p[j++] = y + d[1]
    p[j++] = z + d[2] * ca - d[0] * si
    const t = this.c
    j = n * 16
    let red = (col >> 16) & 255,
      green = (col >> 8) & 255,
      blue = col & 255
    if (this.tag.leaf) {
      red = (red * shade) / 255
      green = (green * shade) / 255
      blue = (blue * shade) / 255
    } else {
      this.facets[n] = (form << 16) | Math.min(65535, Math.max(1, Math.round(shade * 4096)))
      if (form < 2 && shade !== 1) {
        red = Math.round(red * shade)
        green = Math.round(green * shade)
        blue = Math.round(blue * shade)
      }
    }
    for (let k = 0; k < 4; k++) {
      t[j++] = red
      t[j++] = green
      t[j++] = blue
      t[j++] = m
    }
    this.colourEnd = j
    const s = this.st
    j = n * 8
    s[j++] = 0
    s[j++] = 0
    s[j++] = u
    s[j++] = 0
    s[j++] = u
    s[j++] = v
    s[j++] = 0
    s[j++] = v
    this.uvEnd = j
    this.i.length += 6
  }
  soften(a, b, c, d) {
    const data = this.normals ?? (this.normals = new Int8Array(this.size * 12))
    let j = this.count * 12 - 12
    for (let k = 0; k < 4; k++) {
      const v = k === 0 ? a : k === 1 ? b : k === 2 ? c : d
      const x = v[0],
        y = v[1],
        z = v[2],
        r = 1 / (Math.hypot(x, y, z) || 1)
      data[j++] = Math.round((this.a * x + this.b * z) * r * 127)
      data[j++] = Math.round(y * r * 127)
      data[j++] = Math.round((this.a * z - this.b * x) * r * 127)
    }
  }
  // Chart compiler and the older mesh builder expect definitive lengths.
  seal() {
    this.p = this.p.subarray(0, this.count * 12)
    this.c = this.c.subarray(0, this.count * 16)
    this.st = this.st.subarray(0, this.count * 8)
  }
  build() {
    const n = this.count
    if (!n) return null
    const g = new BufferGeometry()
    const attr = (key, a, size, norm = false) => g.setAttribute(key, new BufferAttribute(a, size, norm))
    const Index = n * 4 >= 65536 ? Uint32Array : Uint16Array,
      idx = new Index(n * 6)
    for (let i = 0, j = 0; i < n * 4; i += 4) {
      idx[j++] = i
      idx[j++] = i + 1
      idx[j++] = i + 2
      idx[j++] = i
      idx[j++] = i + 2
      idx[j++] = i + 3
    }
    g.setIndex(new BufferAttribute(idx, 1))
    const compact = curveIndex(idx, this.grids)
    if (compact) g.userData.curveIndex = compact
    attr('position', new Float32Array(this.p), 3)
    attr('uv', new Float32Array(this.st), 2)
    attr('tint', this.tag.leaf ? new Float32Array(this.c) : this.c.slice(), 4)
    if (this.facets) {
      const data = new Uint16Array(n * 16)
      for (let i = 0, d = 0; i < n; i++) {
        const u = Math.min(65535, Math.round(Math.abs(this.st[8 * i + 2]) * 1024)),
          v = Math.min(65535, Math.round(Math.abs(this.st[8 * i + 5]) * 1024))
        const bits = this.facets[i]
        for (let k = 0; k < 4; k++) {
          data[d++] = u
          data[d++] = v
          data[d++] = bits & 65535
          data[d++] = bits >>> 16
        }
      }
      attr('facet', data, 4)
    }
    if (this.normals) attr('roundNormal', this.normals.slice(0, n * 12), 3, true)
    if (this.indirect) attr('radiosity', this.indirect, 2)
    g.userData.bounds = this.bounds
    g.userData.roofs = this.roofs
    this.p = this.c = this.st = this.normals = this.facets = null
    return g
  }
}
