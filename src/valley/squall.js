import { Patter } from './patter.js'
class Shower extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super()
    this.unit = new Patter(sampleRate)
    this.unit.update(processorOptions)
    this.port.onmessage = ({ data }) => this.unit.update(data)
  }
  process(inputs, outputs) {
    const pair = outputs[0]
    if (pair?.length === 2) this.unit.process(pair[0], pair[1])
    return true
  }
}
registerProcessor('meridian-rain', Shower)
