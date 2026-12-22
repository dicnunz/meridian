import { Driveline } from './voices.js'
// One stereo source per local listener. This module and the worker
// both travel in the offline page. Neither needs a network request.
class Ignition extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super()
    this.unit = new Driveline(sampleRate)
    if (processorOptions?.enabled) this.unit.update(processorOptions)
    this.port.onmessage = ({ data }) => this.unit.update(data)
  }
  process(inputs, outputs) {
    const pair = outputs[0]
    if (pair?.length === 2) this.unit.process(pair[0], pair[1])
    return true
  }
}
registerProcessor('meridian-power', Ignition)
