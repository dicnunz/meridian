// Use a common clock for a group, even when some members are outside
// the draw range. Each person looks towards the actual speaking seat.
// An early glance invites a reply. The shoulders follow a little later.
import { hash, rng, mod, clamp, mix, smooth } from '../../land.js'
const { abs, sin, cos, atan2, floor, min } = Math

function line(turn, i, bearings) {
  return bearings[i][i === turn.who ? turn.to : turn.who]
}
function swell(t, start, peak, end) {
  return smooth(start, peak, t) * (1 - smooth(peak, end, t))
}
export function conversation(seats, key, close = false) {
  const n = seats.length
  if (n < 2) return []
  const bearings = seats.map((a) =>
    seats.map((b) => {
      if (a === b) return 0
      const w = atan2(b.x - a.x, b.z - a.z) - (a.a ?? a.angle)
      return clamp(atan2(sin(w), cos(w)), -1.17, 1.17)
    }),
  )
  const r = rng(key)
  const turns = []
  // Enough complete rotations for every person to have several turns.
  // A trio occasionally reverses direction as a question is answered.
  let duration = 0
  let order = Array.from({ length: n }, (_, i) => i)
  for (let pass = 0; pass < 8; pass++) {
    if (n > 2 && r() < 0.54) order = [0, ...order.slice(1).reverse()]
    for (let who of order) {
      const short = r() < 0.28
      const time = short ? 0.684 + 0.766 * r() : 1.576 + 3.229 * r()
      const breath = 0.438 + r() ** 2 * 1.348
      turns.push({
        at: duration,
        who,
        time,
        amount: 0.481 + 0.494 * r(),
        lift: r() < 0.263 ? 0.034 : 0.383 + 0.61 * r(),
        smile: r() ** 2,
        stress: 0.23 + r() * 0.512,
        pace: 3.1 + r() * 2.141,
        phase: r() * 6.283,
      })
      duration += time + breath
    }
  }
  for (let j = 0; j < turns.length; j++) turns[j].to = turns[(j + 1) % turns.length].who
  const offset = duration * r()
  // One mutable result per seat. No persistent state depends on frame
  // rate, playback direction or a distant crowd mesh being replaced.
  return seats.map((_, i) => {
    const cue = { seat: i }
    const wait = 0.119 + 0.217 * hash(key, i, 3601)
    const follow = 0.697 + 0.278 * hash(key, i, 548)
    const energy = 0.63 + 0.37 * hash(key, i, 768)
    const drift = hash(key, i, 1091) * 6.28
    return (time) => {
      const clock = mod(time + offset, duration)
      let j = turns.length - 1
      while (j > 0 && turns[j].at > clock) j--
      const current = turns[j],
        previous = turns[j ? j - 1 : turns.length - 1]
      const { who, at, time: length, stress, pace, amount, smile, phase } = current
      const t = clock - at
      const active = who === i
      const aim = line(current, i, bearings),
        last = line(previous, i, bearings)
      const delay = active ? 0 : wait
      const face = mix(last, aim, smooth(0.121 + delay, 0.659 + delay + 0.271 * abs(aim - last), t))
      const eye = mix(last, aim, smooth(0.011 + delay, 0.137 + delay, t))
      const lane = time * 0.71 + drift
      const low = sin(lane) * cos(0.53 * lane)
      const aside = smooth(0.605, 0.913, low)
      const attention = 1 - 0.54 * aside
      const speech = t - 0.176
      const level = smooth(0, 0.172, speech) * (1 - smooth(length - 0.159, length, speech))
      const breath =
        length > 2.34 ? 1 - 0.953 * swell(speech, length * 0.336, length * 0.414, length * 0.466) : 1
      const pulse = swell(t, 0.212, length * stress + 0.128, length + 0.191)
      const accent = swell(t, 0.16, length * 0.427 + 0.105, length + 0.218)
      const second = length > 2.5 ? swell(t, length * 0.487, length * 0.823, length + 0.18) : 0
      const phrase = active ? level * breath : 0
      const shape = pace * speech + 0.027 * sin(4.3 * speech + phase)
      const beat = floor(shape)
      const vowel = swell(shape - beat, 0, 0.457, 1)
      const tone = hash(key, 397 * j + beat, 2683)
      const previousTone = hash(key, 397 * j + beat - 1, 2683)
      const syllable = mix(previousTone, tone, smooth(0, 0.168, shape - beat))
      const beat2 = sin(6.283 * shape + phase)
      const small = sin(3.89 * t + phase)
      cue.who = who
      cue.to = current.to
      cue.aim = eye
      cue.glance = face * follow * 0.816 * attention + 0.061 * low
      cue.look = clamp((eye - cue.glance) * 0.877 - 0.273 * aside, -0.234, 0.234)
      cue.down = -0.122 * aside - 0.013 + 0.019 * sin(lane * 0.793)
      cue.turn = (face * 0.218 + 0.023 * sin(lane * 0.914)) * attention
      cue.voice = phrase * (0.793 + 0.207 * amount)
      cue.speak =
        phrase * clamp(0.034 + vowel * (0.321 + 0.535 * syllable) + 0.037 * beat2 + 0.05 * syllable)
      cue.smile = smile * accent * (active ? 0.356 : 0.421)
      cue.nod = active
        ? 0.047 * accent * small
        : 0.124 *
          energy *
          sin((t - wait - 0.269) * 11.59) *
          swell(t, 0.238 + wait, 0.44 + wait, min(1.291, length + 0.376))
      cue.raise = active
        ? amount * pulse
        : 0.24 * swell(t, 0.19 + wait, 0.47 + wait, min(1.38, length + 0.311))
      cue.lean = 0.029 * aside + (active ? 0.071 : -0.029) * accent
      // Lift from the knee, open on the stressed syllable, settle
      // before the next voice. At a shallow folding table the leading
      // hand is already over the top, so keep that elbow in place.
      cue.offer = close
        ? 1
        : active && current.lift > 0.36
          ? smooth(0.006, 0.513, t) * (1 - smooth(length - 0.161, length + 0.413, t))
          : 0
      cue.hand = active
        ? clamp(energy * current.lift * (accent * (0.861 + 0.137 * small) + 0.486 * second))
        : 0
      cue.tilt = active ? 0.048 * accent * cos(t * 0.913 + phase) : -0.047 * accent
      cue.open = active ? energy * current.lift * pulse : 0
      return cue
    }
  })
}
