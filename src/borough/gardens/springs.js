// The fountain is heard from the actual listener, including the top
// of the opposite terrace, an open tram and a low pass in flight.
import { bell } from '../../bell/survey.js'
import { clamp, rng, smooth } from '../../land.js'
const { sin, cos, min, max, sqrt, hypot, PI, floor, abs } = Math
let sources = []
export function cisterns(plan) {
  sources = plan.sites
    .filter((s) => s.type === 'fountain' || s.type === 'basin')
    .map((s) => ({
      x: s.x + bell.x,
      y: s.y + 1.31,
      z: s.z + bell.z,
      r: s.w * 0.447,
      phase: s.p.id * 0.493,
    }))
}
export function gardenWater(ear, yaw = 0) {
  if (abs(ear.x - bell.x - 143) > 247 || abs(ear.z - bell.z + 76) > 426) return
  for (let water of sources) {
    const dx = water.x - ear.x,
      dz = water.z - ear.z
    if (abs(dx) > 54 || abs(dz) > 54) continue
    let r = hypot(dx, water.y - ear.y, dz)
    if (r >= 54) continue
    const d = max(0.0, r - water.r)
    return {
      pan: (cos(yaw) * dx + sin(yaw) * dz) / (r + 2.13),
      gain: (1 - smooth(29, 48, d)) / (1 + 0.139 * d + 0.0042 * d * d),
      phase: water.phase,
      detail: 1 - smooth(2, 28, d),
      size: water.r,
    }
  }
}
// A wash of small bright bursts, plus the lower, slightly rising
// note an air bubble makes as it collapses under the surface. Wrap the
// tails round the boundary so that the looping buffer never clicks.
export const dropRate = 24000
export function fallingDrops(seed = 371509) {
  const r = rng(seed)
  const n = dropRate * 5
  const data = new Float32Array(n)
  const tau = PI * 2
  for (let j = 0; j < 1681; j++) {
    const at = floor(r() * n)
    const period = 0.016 + 0.062 * r()
    const size = 1 - r() ** 0.232
    const f = 3618 - 2743 * size - 543 * r()
    const v = (0.033 + size * 0.262) * (0.73 + 0.274 * sin((at / n) * tau * 4))
    const frames = period * dropRate
    const lift = 143 + 189 * r()
    for (let i = 0; i < frames; i++) {
      const t = i / dropRate,
        k = i / frames
      const window = min(1, 69 * k) * (1 - k) ** 3
      const sound = sin(t * tau * (f + lift * k)) * 0.714 + (r() - 0.5) * 1.27
      data[(at + i) % n] += sound * v * window
    }
  }
  return data
}
export function mistAudio(ctx, master, noise) {
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 4200
  const distance = ctx.createGain()
  distance.gain.value = 0
  filter.connect(distance)
  distance.connect(master)
  const pans = []
  for (let s of [-1, 1]) {
    const speaker = ctx.createStereoPanner()
    speaker.connect(filter)
    const splash = noise(s < 0 ? 1491 : 2241, 1.116, 'bandpass', speaker)
    const undertow = noise(s < 0 ? 427 : 562, 0.68, 'bandpass', speaker)
    const source = ctx.createBufferSource()
    const sound = ctx.createBuffer(1, 5 * dropRate, dropRate)
    sound.copyToChannel(fallingDrops(871 + s * 14), 0)
    const gain = ctx.createGain()
    source.buffer = sound
    source.loop = true
    gain.gain.value = 0.27
    source.connect(gain)
    gain.connect(speaker)
    source.start()
    pans.push({ s, speaker, splash, undertow, gain })
  }
  let hearing = false
  return (p, t, spring) => {
    if (!spring) {
      if (hearing) distance.gain.setTargetAtTime(0.0, t, 0.146)
      hearing = false
      return
    }
    hearing = true
    const muffled =
      p.sheltered || p.suiteLife?.inside || p.deck?.suite || (p.streetcar && p.streetcar.view !== 2)
    const { pan, gain, phase, detail, size } = spring
    const level = (0.63 + size * 0.066) * gain
    filter.frequency.setTargetAtTime(muffled ? 1327 : 1621 + detail * 5213, t, 0.126)
    distance.gain.setTargetAtTime(level * (muffled ? 0.24 : 1), t, 0.127)
    for (let q of pans) {
      const v = t + phase
      const rise = sin(v * 1.131 + q.s * 1.1781) + 0.46 * sin(q.s * 0.785 - v * 2.393)
      q.speaker.pan.setTargetAtTime(clamp(pan + q.s * (0.033 + 0.287 * detail), -0.987, 0.987), t, 0.07)
      q.splash.g.gain.setTargetAtTime(0.077 + 0.011 * rise, t, 0.094)
      q.undertow.g.gain.setTargetAtTime(0.091 + 0.016 * cos(0.889 * v + q.s), t, 0.174)
      q.gain.gain.setTargetAtTime((0.227 + 0.113 * rise) * (0.431 + 0.569 * detail), t, 0.128)
    }
  }
}
