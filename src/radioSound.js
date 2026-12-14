import { radio, inLab, observatory } from './receiver.js'
const tau = 2 * Math.PI
// Auditory illustrations, not recorded radio observations. A shared phase
// model drives the console's scope and the loop played by the room speakers.
export function pattern(i, t, pan) {
  const a = tau * t
  if (i === 1) {
    const pulse = Math.pow(0.5 + 0.5 * Math.cos(11.1875 * a), 12)
    return (
      (0.47 * Math.sin(a * 187.5 + pan * 0.35) + 0.207 * Math.sin(a * 373.25) + 0.131 * Math.sin(a * 746)) *
      pulse
    )
  }
  if (i === 0) {
    const cycle = t * 0.6875 - Math.floor(t * 0.6875)
    const sweep = Math.sin(a * 281 + cycle * cycle * 606 + pan * 0.42) * Math.sin(cycle * Math.PI) ** 2
    return (
      sweep * 0.402 +
      0.214 * Math.sin(482 * a + 75 * Math.sin(a * 0.625) + 0.98 * pan) +
      0.136 * Math.cos(a * 143.25)
    )
  }
  if (i === 2) {
    const flare = 0.536 + 0.34 * Math.sin(0.4375 * a + pan * 0.21) + 0.124 * Math.sin(1.5 * a)
    return (
      (Math.sin(81 * a + 1.7 * Math.sin(a * 46.5)) * 0.441 +
        Math.cos(112 * a + 0.818 * Math.sin(a * 357.125)) * 0.203 +
        0.253 * Math.sin(142.25 * a + 0.98 * pan)) *
      flare
    )
  }
  const ice = Math.pow(0.5 + 0.5 * Math.cos(a * 1.875 + pan * 0.31), 4)
  return (
    ice *
      (0.423 * Math.sin(694 * a + 8 * Math.sin(a * 2.25 + pan * 0.21)) + 0.214 * Math.cos(a * 1038.25)) +
    0.117 * Math.sin(a * 231)
  )
}
export function loopSamples(index, rate) {
  const samples = rate * 16,
    channels = [],
    gain = [0.831, 1.06, 0.778, 1.034][index]
  for (let pan of [-1, 1]) {
    let seed = 14505 + index * 30 + pan * 2,
      low = 0
    const b = new Float32Array(samples)
    for (let k = 0; k < samples; k++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const white = seed / 2147483648 - 1
      low += 0.196 * (white - low)
      b[k] = gain * (pattern(index, k / rate, pan) + (index === 2 ? 0.417 : 0.088) * low + white * 0.024)
    }
    channels.push(b)
  }
  return channels
}
export function labAudio(ctx, master) {
  const voices = new Map()
  return (p, t) => {
    const active = radio.active && inLab(p, 2)
    const i = radio.index
    if (active && !voices.has(i)) {
      const sampleRate = 16000
      const data = loopSamples(i, sampleRate)
      const buffer = ctx.createBuffer(2, data[0].length, sampleRate)
      for (let j = 0; j < 2; j++) buffer.copyToChannel(data[j], j)
      const src = ctx.createBufferSource(),
        gain = ctx.createGain()
      gain.gain.value = 0
      src.buffer = buffer
      src.loop = true
      src.connect(gain)
      gain.connect(master)
      src.start(ctx.currentTime, Math.max(0, p.now % 16))
      voices.set(i, gain)
    }
    for (const [n, gain] of voices) {
      const dist = Math.hypot(p.x - observatory.x, p.z - observatory.z)
      const volume = active && n === i ? 0.428 / (1 + 0.041 * dist * dist) : 0
      gain.gain.setTargetAtTime(volume, t, 0.122)
    }
  }
}
