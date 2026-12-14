import { nearCafe } from './roastery.js'
import { smooth, clamp } from './land.js'

// Original small-combo arrangement in F. The notes are scheduled to the
// audio clock, so a long graphics frame does not change the tempo.
const bars = [
  [29, 52, 57, 60, 67],
  [26, 53, 57, 60, 64],
  [31, 53, 58, 62, 69],
  [24, 52, 58, 62, 69],
  [29, 52, 57, 60, 67],
  [28, 50, 56, 60, 64],
  [33, 55, 60, 64, 71],
  [26, 54, 60, 64, 69],
  [31, 53, 58, 62, 69],
  [24, 52, 58, 62, 67],
  [33, 55, 60, 64, 71],
  [26, 54, 60, 65, 69],
  [31, 53, 58, 62, 69],
  [24, 52, 58, 62, 69],
  [29, 52, 57, 60, 67],
  [24, 53, 58, 62, 69],
]
const phrases = [
  [0, 72, 76, 0, 0, 74, 72, 69],
  [0, 0, 67, 0, 0, 69, 72, 0],
  [0, 70, 69, 67, 0, 62, 0, 0],
  [64, 0, 0, 67, 69, 0, 0, 0],
  [0, 0, 76, 0, 74, 72, 69, 0],
  [68, 0, 67, 0, 64, 0, 0, 0],
  [0, 0, 69, 72, 0, 76, 0, 0],
  [74, 0, 0, 72, 0, 69, 66, 0],
  [0, 67, 70, 0, 0, 74, 76, 0],
  [0, 74, 0, 72, 0, 70, 69, 67],
  [0, 0, 0, 0, 64, 0, 67, 0],
  [66, 0, 0, 0, 69, 0, 72, 74],
  [0, 74, 77, 76, 74, 0, 70, 0],
  [69, 0, 0, 67, 64, 0, 0, 0],
  [65, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 67, 69, 70],
]
export function houseMusic(ctx, master, bursts) {
  const amplifier = ctx.createGain()
  amplifier.gain.value = 0
  const position = ctx.createStereoPanner(),
    tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 1800
  tone.Q.value = 0.46
  amplifier.connect(tone)
  tone.connect(position)
  position.connect(master)
  const wave = (partials) =>
    ctx.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]))
  const piano = wave([1, 0.168, 0.139, 0.014, 0.022, 0.008, 0.024, 0.003, 0.004])
  const bass = wave([1, 0.53, 0.312, 0.109, 0.028, 0.058, 0.009])
  function envelope(when, peak, attack, decay) {
    const volume = ctx.createGain()
    volume.gain.setValueAtTime(0, when)
    volume.gain.linearRampToValueAtTime(peak, when + attack)
    volume.gain.exponentialRampToValueAtTime(0.000016, when + attack + decay)
    volume.connect(amplifier)
    return volume
  }
  function key(when, note, amount = 1, low = false) {
    const osc = ctx.createOscillator()
    const life = low ? 1.31 : 2.26
    osc.setPeriodicWave(low ? bass : piano)
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12)
    osc.connect(envelope(when, (low ? 0.149 : 0.059) * amount, low ? 0.012 : 0.009, life))
    osc.start(when)
    osc.stop(when + life + 0.06)
  }
  function brush(when, frequency, duration, level) {
    const src = ctx.createBufferSource()
    src.buffer = bursts
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = 1.63
    src.connect(filter)
    filter.connect(envelope(when, level, 0.012, duration))
    src.start(when, Math.random() * 2)
    src.stop(when + duration + 0.06)
  }
  function dish(when) {
    for (let [pitch, gain] of [
      [1318, 0.061],
      [3011, 0.037],
      [3757, 0.028],
      [4423, 0.017],
    ]) {
      const o = ctx.createOscillator()
      o.frequency.value = pitch
      o.connect(envelope(when, gain, 0.001, 0.244))
      o.start(when)
      o.stop(when + 0.29)
    }
    brush(when, 377, 0.107, 0.069)
  }
  const beat = 60 / 81
  function measure(index, start, c) {
    const j = (index + c * 8) % bars.length
    const notes = bars[j]
    const next = bars[(j + 1) % bars.length]
    const up = c ? -2 : 0
    key(start, notes[0] + up, 1, true)
    key(start + beat * 2, notes[0] + up + 7, 0.73, true)
    if (j % 2 === 1) key(start + beat * 3.62, next[0] + up - 1, 0.579, true)
    for (let i = 1; i < 5; i++) {
      key(start + beat * (j % 2 ? 0.61 : 0.06) + 0.019 * i, notes[i] + up, 0.691)
      if (i !== 4) key(start + beat * 2.638 + 0.018 * (4 - i), notes[i] + up, 0.386)
    }
    for (let i = 0; i < 8; i++) {
      const where = Math.floor(i * 0.5) + (i % 2 ? 0.624 : 0)
      const n = phrases[j][i]
      if (n) key(start + beat * where + 0.034, n + up, 0.868)
      if (i % 2 === 0 || i === 3)
        brush(start + beat * where, 7050, i === 3 ? 0.168 : 0.454, i % 4 === 2 ? 0.037 : 0.019)
    }
    if (j % 3 === 1) brush(start + beat * 2.34, 2530, 1.674, 0.047)
    if (j % 5 === 2) {
      dish(start + beat)
      dish(start + beat + 0.154)
    }
  }
  let until = 0,
    index = 0,
    seat = null,
    active = false
  return (p, t) => {
    const site = nearCafe(p, 14)
    if (!site) {
      if (active) amplifier.gain.setTargetAtTime(0, t, 0.123)
      active = false
      seat = null
      return
    }
    active = true
    const x = site.x - p.x,
      z = site.z - p.z
    const dist = Math.hypot(
      Math.max(0, Math.abs(x) - 8),
      Math.max(0, Math.abs(z) - 4),
      site.floor + 1.45 - p.y,
    )
    const room = !!nearCafe(p)
    tone.frequency.setTargetAtTime(room ? 5080 : 1530, t, 0.158)
    amplifier.gain.setTargetAtTime((room ? 0.253 : 0.096) * (1 - smooth(0.5, 13, dist)), t, 0.132)
    position.pan.setTargetAtTime(
      clamp((x * Math.cos(p.yaw) + (z - 4) * Math.sin(p.yaw)) * 0.074, -0.63, 0.63),
      t,
      0.093,
    )
    if (p.cafeSeat && !seat) dish(t + 0.359)
    seat = p.cafeSeat
    if (until < t) until = t + 0.051
    while (until < t + 6.45) {
      measure(index++, until, site.index)
      until += beat * 4
    }
  }
}
