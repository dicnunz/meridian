import { Slab } from '../../bell/slab.js'
import { BufferAttribute } from 'three'

// A rigid assembly records the index of its frame per vertex. All the
// door leaves can then share a draw with the car and both bogies.
export class CarBuilder extends Slab {
  constructor(chart = false) {
    super({ chart, curves: !chart })
    this.sections = []
  }
  group(id, draw) {
    const start = this.count
    draw()
    if (this.count > start) this.sections.push({ start, end: this.count, id })
  }
  labels() {
    const sections = new Uint8Array(this.count * 4)
    for (let { start, end, id } of this.sections) sections.fill(id, start * 4, end * 4)
    return sections
  }
  finish() {
    this.seal()
    const n = this.count
    const g = this.build()
    if (!g) return null
    g.setAttribute('wheelhouse', new BufferAttribute(this.labels(), 1))
    if (!g.attributes.roundNormal)
      g.setAttribute('roundNormal', new BufferAttribute(new Int8Array(n * 12), 3, true))
    if (!g.attributes.radiosity) g.setAttribute('radiosity', new BufferAttribute(new Uint16Array(n * 8), 2))
    return g
  }
}
