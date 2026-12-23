import { rng, clamp } from './land.js'

import { relativeToEye } from './tempest.js'

// Keep tracking the travelling pressure front after the bright channel
// dies. The weather boundary can cross an observer several seconds before
// the last strike reaches them. A quick car can also enter the next
// thunder cell while the first wave is still in flight.
export function pressureWaves() {
  let latest = null,
    lastTime = -1
  const travelling = []
  return (p, running, arrive) => {
    if (!running || p.now < lastTime - 0.04 || p.now > lastTime + 24) {
      travelling.length = 0
      latest = null
    }
    lastTime = p.now
    if (!running) return false
    const w = p.thunder
    if (w && w.source !== latest) {
      if (travelling.length >= 4) travelling.shift()
      travelling.push({ source: w.source, at: p.now - w.age })
      latest = w.source
    }
    let heard = false
    for (let k = travelling.length - 1; k >= 0; k--) {
      const { source, at } = travelling[k]
      let wave = w
      if (w?.source !== source) {
        const age = p.now - at
        const [x, y, z] = relativeToEye(source, p, source.y + 179)
        const distance = Math.hypot(x, y, z)
        const pan = Math.sin(Math.atan2(x, -z) - p.yaw)
        wave = { source, age, distance, pan, delay: distance / 343 }
      }
      const dt = wave.age - wave.delay
      if (dt < 0 && wave.age < 14.1) continue
      travelling.splice(k, 1)
      if (dt < 0 || dt > 1.214 || wave.distance > 4409) continue
      arrive(wave)
      heard = true
    }
    return heard
  }
}

// The fast attack arrives first, followed by separate rolls from higher
// sections of the same channel and softer, later returns across the lake.
export function soundStorm(ctx, destination, bursts) {
  const track = pressureWaves()
  let audioTime = 0
  const receive = (wave) => strike(wave, audioTime)
  const channel = ctx.createGain()
  channel.connect(destination)
  channel.gain.value = 0.001
  function strike(state, time) {
    const { source, distance, pan } = state
    const random = rng(source.seed + 35741)
    const amp = source.strength / (0.65 + (distance / 2163) ** 1.4)
    const hi = clamp(1450 / distance, 0.37, 1.4)
    function roll(delay, rise, tail, freq, level, side, q = 0.83) {
      const n = ctx.createBufferSource(),
        eq = ctx.createBiquadFilter()
      n.buffer = bursts
      n.loop = true
      const gain = ctx.createGain(),
        ear = ctx.createStereoPanner()
      const t = time + delay,
        end = t + rise + tail
      const pitch = clamp(freq * hi, 62, 5271)
      eq.type = 'lowpass'
      eq.Q.value = q
      eq.frequency.setValueAtTime(pitch, t)
      eq.frequency.exponentialRampToValueAtTime(Math.max(33, pitch * 0.31), end)
      gain.gain.setValueAtTime(0.00001, t)
      gain.gain.linearRampToValueAtTime(level * amp, t + rise)
      gain.gain.exponentialRampToValueAtTime(level * amp * 0.097, t + rise + tail * 0.719)
      gain.gain.exponentialRampToValueAtTime(0.00001, end)
      ear.pan.value = clamp(side, -0.89, 0.89)
      n.connect(eq)
      eq.connect(gain)
      gain.connect(ear)
      ear.connect(channel)
      n.start(t, random() * 5.9)
      n.stop(end + 0.021)
      n.onended = () => {
        n.disconnect()
        eq.disconnect()
        gain.disconnect()
        ear.disconnect()
      }
    }
    const spread = clamp((distance - 500) / 3000)
    roll(0, 0.017 + spread * 0.069, 0.517 + spread * 0.421, 1134, 0.21, pan * 0.868)
    roll(0.021, 0.048, 0.791, 338, 0.83, pan * 0.76)
    roll(0.061, 0.092, 1.941, 122, 1.38, pan * 0.562)
    roll(0.103, 0.279, 4.16, 78, 1.331, pan * 0.318, 1.448)
    for (let i = 0; i < 9; i++) {
      const delay = 0.143 + i * 0.294 + random() * 0.216
      roll(
        delay,
        0.047 + random() * 0.319,
        0.976 + random() * 1.791,
        82 + random() * 207,
        (0.679 + random() * 0.416) * Math.exp(-0.493 * delay),
        pan * 0.461 + 0.98 * (random() - 0.5),
        0.711 + random() * 1.292,
      )
    }
    roll(1.173, 0.811, 4.174, 74, 0.789, -pan * 0.419, 1.23)
    roll(2.811, 0.416, 3.776, 68, 0.394, -pan * 0.28)
  }
  return (p, t, running, closed = false) => {
    const level = running ? (closed ? 0.193 : 0.419) : 0
    channel.gain.setTargetAtTime(level, t, running ? 0.082 : 0.041)
    audioTime = t
    return track(p, running, receive)
  }
}
