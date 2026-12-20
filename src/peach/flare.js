import { air, stride, recital } from './trapeze.js'
import { noteHz } from './waltz.js'
const { min, max, exp, round, floor, sin, cos, PI } = Math
// "The High Catch". One phrase per pass over the ring. Play the
// instruments on the sound clock, the snare, wire and hand-claps
// on the performer's. A slow replay stretches the spaces between
// notes without retuning the pit instruments.
const melody = [
  [38, 45, 53, 57, 62, 65, 69, 74, 77, 81, 79, 77],
  [34, 41, 50, 53, 57, 62, 65, 70, 74, 77, 81, 82],
  [36, 43, 52, 55, 60, 64, 67, 72, 76, 79, 84, 79],
  [33, 40, 49, 52, 57, 61, 64, 69, 73, 76, 81, 85],
]
export function silksScore() {
  const chart = []
  const put = (beat, voice, key, energy, side) =>
    chart.push({ at: (beat + recital) % recital, voice, key, energy, side })
  for (let i = 0; i < 4; i++) {
    const t = i * stride
    const d = i % 2 ? -1 : 1
    const chord = melody[i]
    const beat = stride / 16
    // The little descending celesta figure resolves over the bar line.
    for (let j = 0; j < 3; j++)
      put(t + (j - 1) * beat * 0.669, 'celesta', chord[11 - j], 0.07 - 0.009 * j, d * (0.31 - 0.26 * j))
    put(t + 0.5 * air, 'catch', i, 0.32, d * 0.57)
    put(t + 0.5 * air + 0.162, 'hands', i, 0.549 + i * 0.051, -0.036 * d)
    put(t + 0.5 * air + 0.013, 'drum', i, 0.258, d * 0.381)
    for (let j = 0; j < 7; j++)
      put(t + beat * (3 + j), 'harp', chord[j], j < 2 ? 0.11 : 0.063, -0.353 + 0.111 * j)
    for (let j = 0; j < 6; j++) {
      const a = j % 2 ? 0.032 : 0.041
      put(t + beat * (7.5 + 0.5 * j), 'harp', chord[8 - j], a, 0.367 - 0.087 * j)
    }
    const next = melody[(i + 1) % 4]
    for (let j = 0; j < 7; j++)
      put(t + beat * (11 + j * 0.5), 'harp', next[3 + j], 0.046 + 0.004 * j, 0.193 - 0.07 * j)
    for (let j = 0; j < 14; j++) {
      const u = j / 14
      put(t + stride - 0.5 * air - beat * 3 * (1 - u), 'snare', j % 2, 0.051 + 0.097 * u, d * 0.361)
    }
    put(t + stride - 0.5 * air, 'whoosh', 0, 0.26, -d * 0.36)
  }
  return chart.sort((a, b) => a.at - b.at)
}
// Short percussion, a many-person clap synthesized as overlapping
// pairs of pressure pulses, and the soft swish of air under the bar.
export function gesture(ctx, name, n) {
  const size = name === 'hands' ? 1.984 : name === 'whoosh' ? 0.604 : name === 'snare' ? 0.108 : 0.369
  const rate = 24000
  const b = ctx.createBuffer(2, Math.round(rate * size), rate)
  let seed = n + 319117
  const random = () => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  for (let side of [0, 1]) {
    let v = b.getChannelData(side)
    let hp = 0,
      h2 = 0
    const noise = () => {
      const a = random() * 2 - 1
      hp += 0.31 * (a - hp)
      h2 += 0.82 * (a - h2)
      return h2 - hp
    }
    if (name === 'hands') {
      for (let k = 0; k < 43; k++) {
        const spacing = 0.153 + 0.186 * random()
        const phase = (0.171 + 0.27 * random()) * (0.17 + 0.98 * random())
        const peak = 620 + 657 * random()
        const energy = 0.387 * (0.14 + 0.86 * random())
        for (let h = 0; h < 7; h++) {
          const t = h * spacing + phase + 0.046 * random()
          if (t > 1.641 || h > random() * 7 + 2.61) continue
          const gain = energy * min(1, t * 2.297) * min(1, (1.693 - t) * 1.261)
          const centre = round(rate * t)
          const pitch = 2 * PI * peak * (0.82 + 0.263 * random())
          for (let j = 0; j < 1767; j++) {
            let u = j / rate
            const whack = (0.248 * sin(pitch * u) + 0.63 * noise()) * (0.237 + u * 0.937) * exp(-u * 76.3)
            v[centre + j] += gain * whack
          }
        }
      }
    } else
      for (let j = 0; j < v.length; j++) {
        const t = j / rate
        const u = j / v.length
        const r = noise(),
          f = sin(PI * u)
        let value
        if (name === 'whoosh') value = (0.71 * hp + 0.11 * h2) * f * f * (side ? u : 1 - u)
        else if (name === 'snare') value = (0.47 * r + 0.137 * sin((n ? 1264 : 1195) * t)) * exp(-44.1 * t)
        else if (name === 'drum')
          value = (0.483 * sin(547 * t + 1.44 * (1 - exp(-94 * t))) + 0.088 * r) * exp(-17 * t)
        else
          value =
            (0.388 * r + 0.271 * sin(2 * PI * 312 * t) + 0.22 * sin(2612 * t)) * exp(-53 * t) +
            0.047 * sin(5912 * t) * exp(-14.2 * t)
        v[j] = value * min(1, u * 683) * (1 - u)
      }
  }
  return b
}
export function highCatch(ctx, dest) {
  const phrases = silksScore()
  const library = {}
  const voice = ctx.createPeriodicWave(
    new Float32Array(6),
    Float32Array.from([0, 1, 0.268, 0.082, 0.047, 0.038]),
  )
  const bell = ctx.createPeriodicWave(
    new Float32Array(7),
    Float32Array.from([0, 1, 0.067, 0.311, 0.021, 0.034, 0.062]),
  )
  function trigger(e, at) {
    const amp = ctx.createGain(),
      pan = ctx.createStereoPanner()
    const metal = e.voice === 'celesta'
    const pitch = metal || e.voice === 'harp'
    const node = pitch ? ctx.createOscillator() : ctx.createBufferSource()
    pan.pan.value = e.side
    node.connect(amp).connect(pan).connect(dest)
    if (pitch) {
      const hz = noteHz(e.key)
      const release = at + (metal ? 2.081 : 2.461 - e.key * 0.014)
      node.frequency.setValueAtTime(hz * 1.009, at)
      node.frequency.exponentialRampToValueAtTime(hz, at + 0.037)
      node.setPeriodicWave(metal ? bell : voice)
      amp.gain.setValueAtTime(0.00001, at)
      amp.gain.linearRampToValueAtTime(e.energy, at + 0.006)
      amp.gain.exponentialRampToValueAtTime(0.00001, release)
      node.start(at)
      node.stop(release + 0.015)
    } else {
      const k = e.voice === 'snare' ? e.voice + e.key : e.voice
      node.buffer = library[k] ??= gesture(ctx, e.voice, e.key)
      amp.gain.value = e.energy
      node.start(at)
    }
    node.onended = () => {
      node.disconnect()
      amp.disconnect()
      pan.disconnect()
    }
  }
  let next,
    prev,
    previousRate = -1
  return (clock, speed, now) => {
    if (speed <= 0) {
      next = prev = undefined
      return 0
    }
    if (prev == null || clock < prev || clock > prev + 0.624 || previousRate !== speed) next = clock - 0.018
    previousRate = speed
    prev = clock
    let start = max(clock - 0.057, next)
    const end = clock + min(0.289, 0.165 * speed)
    let count = 0
    for (let j = floor(start / recital); j <= floor(end / recital); j++) {
      for (let e of phrases) {
        const t = j * recital + e.at
        if (t >= start && t < end) {
          trigger(e, now + max(0, (t - clock) / speed))
          count++
        }
      }
    }
    next = end
    return count
  }
}
