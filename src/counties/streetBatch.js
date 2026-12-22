// A pavement tile can contain tens of thousands of small quads.  Write
// each transformed position exactly once in single precision and keep
// one copy of the colour/material until shipping the tile. Positions stay
// in the same station coordinates used by the collision and shell meshes.
// The ordinary Batch still owns the shape generators and contact maths.
import { BufferAttribute, BufferGeometry } from 'three'
import { Batch } from '../batch.js'
const { min, max, round, abs } = Math
// Native half buffers also survive a transferable postMessage without a
// conversion. Older engines and their workers keep the original floats.
const Small = globalThis.Float16Array || Float32Array
let spare
class Scratch {
  constructor() {
    this.length = 0
    this.cap = 0
    this.more()
  }
  more() {
    this.cap = this.cap ? this.cap * 2 : 4096
    const p = new Float32Array(this.cap * 12)
    const c = new Float32Array(this.cap * 4)
    if (this.xyz) {
      p.set(this.xyz)
      c.set(this.tint)
    }
    this.xyz = p
    this.tint = c
  }
}
export class StreetBatch extends Batch {
  constructor() {
    super(true)
    this.p = spare || new Scratch()
    this.p.length = 0
    spare = null
  }
  quad(a, b, c, d, col, m = 0, u = 1, v = 1, shade = 1, form = 1) {
    const bank = this.p
    const face = this.profiles.length
    if (face === bank.cap) bank.more()
    let k = bank.length
    const p = bank.xyz
    const co = this.a,
      si = this.b,
      x = this.x,
      y = this.y,
      z = this.z
    p[k++] = x + a[0] * co + a[2] * si
    p[k++] = y + a[1]
    p[k++] = z + a[2] * co - a[0] * si
    p[k++] = x + b[0] * co + b[2] * si
    p[k++] = y + b[1]
    p[k++] = z + b[2] * co - b[0] * si
    p[k++] = x + c[0] * co + c[2] * si
    p[k++] = y + c[1]
    p[k++] = z + c[2] * co - c[0] * si
    p[k++] = x + d[0] * co + d[2] * si
    p[k++] = y + d[1]
    p[k++] = z + d[2] * co - d[0] * si
    bank.length = k
    const j = face * 4
    const ink = bank.tint
    ink[j] = (((col >> 16) & 255) * shade) / 255
    ink[j + 1] = (((col >> 8) & 255) * shade) / 255
    ink[j + 2] = ((col & 255) * shade) / 255
    ink[j + 3] = m
    this.st.push(0, 0, u, 0, u, v, 0, v)
    this.profiles.push((form << 16) | min(65535, max(1, round(shade * 4096))))
  }
  build() {
    const p = this.p
    this.p = null
    if (p.cap <= 131072) spare = p
    const n = this.profiles.length
    if (!n) return null
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(p.xyz.slice(0, p.length), 3))
    const tex = new Small(this.st)
    g.setAttribute('uv', new BufferAttribute(tex, 2))
    const tint = new Small(n * 16),
      facets = new Uint16Array(n * 16)
    const ix = n >= 16384 ? new Uint32Array(n * 6) : new Uint16Array(n * 6)
    let k = 0,
      s = 0
    for (let i = 0; i < n; i++) {
      const j = i * 4
      const c = p.tint[j],
        d = p.tint[j + 1],
        e = p.tint[j + 2],
        m = p.tint[j + 3]
      const u = min(65535, round(abs(this.st[8 * i + 2]) * 1024))
      const v = min(65535, round(abs(this.st[8 * i + 5]) * 1024))
      const bits = this.profiles[i]
      for (let end = k + 16; k < end; k += 4) {
        tint[k] = c
        tint[k + 1] = d
        tint[k + 2] = e
        tint[k + 3] = m
        facets[k] = u
        facets[k + 1] = v
        facets[k + 2] = bits & 65535
        facets[k + 3] = bits >>> 16
      }
      ix[s++] = j
      ix[s++] = j + 1
      ix[s++] = j + 2
      ix[s++] = j
      ix[s++] = j + 2
      ix[s++] = j + 3
    }
    g.setAttribute('tint', new BufferAttribute(tint, 4))
    g.setAttribute('facet', new BufferAttribute(facets, 4))
    if (this.curves) {
      const normals = new Int8Array(p.length)
      for (const [index, value] of this.curves)
        for (let j = 0; j < 12; j++) normals[index * 12 + j] = round(value[j] * 127)
      g.setAttribute('roundNormal', new BufferAttribute(normals, 3, true))
    }
    g.setIndex(new BufferAttribute(ix, 1))
    g.userData.bounds = this.bounds
    g.userData.roofs = this.roofs
    return g
  }
}
