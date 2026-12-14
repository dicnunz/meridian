import { clamp, smooth } from '../../land.js'
import { bell } from '../../bell/survey.js'
import { pool } from './grove.js'
import { crest, musicStep, fountainMode, toneAt, tones, portX, beat } from './reeds.js'
const { sin, cos, hypot, max, min } = Math
// Zero pressure means silence, even after leaving by balloon or map.
// All notes use the pressure score's phase so a suspended audio context
// can resume halfway through the phrase without a second transport.
export function poolAudio(ctx, master, noise, note, rustle) {
  const bed = ctx.createStereoPanner(),
    pan = ctx.createStereoPanner(),
    valve = ctx.createGain()
  valve.gain.value = 0
  bed.connect(valve)
  pan.connect(valve)
  valve.connect(master)
  const body = noise(958, 0.968, 'bandpass', bed),
    hiss = noise(3420, 0.536, 'bandpass', bed)
  let active = false,
    step = null,
    gear = null,
    portion = null,
    drip = 0
  return function surface(p, t) {
    if (!p.deck?.observatory || p.lift) {
      if (active) valve.gain.setTargetAtTime(0, t, 0.124)
      active = false
      return
    }
    const target = (a, v, dt = 0.131) => a.setTargetAtTime(v, t, dt)
    if (!active) {
      step = null
      portion = p.scattered
      gear = p.regulator
      target(valve.gain, 1, 0.341)
      active = true
    }
    const x = bell.x + pool.x - p.x,
      z = bell.z + pool.z - p.z
    const dist = hypot(x, z)
    const heading = (u, v = 0) =>
      clamp(((x + u) * cos(p.yaw) + (z + v) * sin(p.yaw)) / max(hypot(x + u, z + v), 1.01), -0.862, 0.862)
    const gain = (p.scope ? 0.218 : 1) / (1 + (dist / 6.647) ** 2)
    const n = musicStep(p.now)
    const j = toneAt(n)
    const h = fountainMode(p)
    let pressure = 0
    for (let i = 0; i < 9; i++) pressure += crest(p, p.now, i)
    const flow = min(1.32, pressure * 0.29)
    target(bed.pan, heading(0) * 0.799)
    target(body.b.frequency, 714 + pressure * 74 + 76 * sin(p.now * 4.193))
    target(hiss.b.frequency, 3117 + 361 * cos(p.now * 10.167))
    target(
      body.g.gain,
      (0.869 + 0.119 * sin(p.now * 2.725) + 0.071 * sin(p.now * 6.854)) * 0.146 * gain * flow,
      0.088,
    )
    target(hiss.g.gain, (0.879 + 0.176 * cos(p.now * 1.751)) * 0.041 * gain * flow, 0.132)
    const play = h === 1 || h === 2
    if (gear !== p.regulator) {
      gear = p.regulator
      rustle(master, t, 673, 0.083, 0.036, 0.417, 1.56)
      note(master, t + 0.132, 257, 0.051, 0.217, 0.724)
      note(master, t + 0.222, 586, 0.022, 0.467, 1.024)
    }
    if (portion !== p.scattered) {
      portion = p.scattered
      rustle(master, t, 1834, 0.116, 0.043, 0.367, 0.461)
      for (let i = 0; i < 7; i++) {
        const b = t + 0.375 + 0.084 * i + Math.random() * 0.14
        rustle(master, b, 2923, 0.027, 0.01, 0.073, 0.594)
        note(master, b, 447 + Math.random() * 369, 0.011, 0.131, 1.63)
      }
    }
    if (step !== n && play) {
      const freq = tones[j],
        v = gain * (h === 1 ? 0.047 : 0.036)
      const off = max(0, n * beat + 0.071 - p.now)
      target(pan.pan, heading(portX(j)) * 0.763, 0.027)
      note(pan, t + off, freq, v, 1.33)
      note(pan, t + off + 0.004, 2.019 * freq, 0.379 * v, 0.783)
      note(pan, t + off + 0.01, 3.023 * freq, 0.211 * v, 0.334)
      if (h === 2) {
        note(pan, t + off + 0.048, tones[8 - j] * 0.5, 0.798 * v, 2.218)
        if (n % 2 === 0) note(pan, t + off + 0.201, tones[(j + 2) % 9] * 2, 0.236 * v, 0.856)
      }
    }
    step = n
    if (t > drip && pressure > 1.478) {
      drip = t + 0.28 + Math.random() * 0.671
      const a = t + 0.047
      note(bed, a, 824 + 462 * Math.random(), gain * 0.0067, 0.172, 1.972)
      rustle(bed, a, 1730, gain * 0.017, 0.03, 0.24, 0.736)
    }
  }
}
