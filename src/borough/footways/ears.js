// Sounds travelling with people on the pavement. Collect only those
// on the current animation frame. Pair speech is distant unintelligible
// overlapping voices. A nearby heel is timed from the actual shoe.
import { bell } from '../../bell/survey.js'
import { loudspeaker } from '../../bell/walla.js'
import { soleSample, foleyRate } from '../../shoeSound.js'
import { hash, rng, clamp, smooth } from '../../land.js'
const { min, sin, cos, floor, sqrt } = Math
const count = 32
const queue = Array.from({ length: count }, () => ({}))
let n = 0
export function hear(person, time, x, z, speed, id, pair, reading) {
  hearOutside(person, time, bell.x + x, bell.z + z, speed, id, pair, reading)
}
export function hearOutside(person, time, x, z, speed, id, pair, reading) {
  if (n >= count) return
  const q = queue[n++]
  const k = reading ? floor((time * 0.511 - 0.69) / (Math.PI * 2)) : 0
  q.person = person
  q.reading = reading
  q.cue = reading && k === person.soundTick + 1
  person.soundTick = k
  q.speed = speed
  q.x = x
  q.z = z
  q.h = person.base
  q.mates = pair
  q.speech = person.exchange?.voice
  q.id = person.actor
  q.phase = k
}
// hearOutside reserves a voice in front of the draw call. Finish its
// heel cue here using the planted shoe, even if the rate changes or
// someone has just waited to cross. Never replay skipped contacts.
export function heelStrike(person, state) {
  const q = queue[n - 1]
  if (!q || q.person !== person || q.reading) return
  q.phase = state.beat
  q.cue = state.strike && q.speed > 0.287
  if (q.cue) {
    const foot = state.feet[q.phase & 1]
    q.x = foot.x
    q.z = foot.z
  }
}
export function clearHearing() {
  n = 0
}
export function voicesNear(ear) {
  for (let i = 0; i < n; i++) {
    const q = queue[i]
    if ((ear.x - q.x) ** 2 + (ear.z - q.z) ** 2 + (ear.y - 1.514 - q.h) ** 2 < 225) return true
  }
  return false
}
function rustle() {
  const data = new Float32Array(floor(foleyRate * 0.344))
  const random = rng(239002)
  // A series of small folds under a longer sliding noise.
  for (let i = 0; i < 30; i++) {
    const at = floor(foleyRate * random() * 0.27)
    const width = floor(foleyRate * (0.0024 + 0.046 * random()))
    const gain = (0.056 + 0.163 * random()) * min(1, 1.5 * sin((Math.PI * at) / (foleyRate * 0.277)))
    let prev = 0
    for (let j = 0; j < width; j++) {
      const s = random() - 0.5
      data[at + j] += gain * (s - 0.742 * prev) * sin((j * Math.PI) / width)
      prev = s
    }
  }
  return data
}
export function streetVoices(ctx, master) {
  const root = ctx.createGain(),
    wall = ctx.createBiquadFilter()
  root.gain.value = 0
  wall.type = 'lowpass'
  wall.Q.value = -2.1
  root.connect(wall).connect(master)
  let previous = -1,
    last = 0
  const cache = new Map()
  const tracks = [0, 1, 2].map((i) => {
    const g = ctx.createGain(),
      stereo = ctx.createStereoPanner()
    g.gain.value = 0
    g.connect(stereo).connect(root)
    loudspeaker(ctx, g, [0.97, 1.06, 0.913][i], [5.613, 13.113, 20.773][i])
    return { gain: g.gain, pan: stereo.pan, level: 0, balance: 0 }
  })
  function sample(type, i) {
    const k = type + i
    let b = cache.get(k)
    if (!b) {
      const data = type === 'paper' ? rustle() : soleSample(type, i)
      b = ctx.createBuffer(1, data.length, foleyRate)
      b.getChannelData(0).set(data)
      cache.set(k, b)
    }
    return b
  }
  function one(at, q, wet, pan, d2) {
    const s = ctx.createBufferSource(),
      g = ctx.createGain(),
      ear = ctx.createStereoPanner()
    const a = q.reading ? 'paper' : wet ? 'wet' : hash(q.id, 414) < 0.621 ? 'road' : 'tile'
    s.buffer = sample(a, q.reading ? 0 : (((q.id + q.phase) % 3) + 3) % 3)
    s.playbackRate.value = 0.827 + 0.231 * hash(q.id, 811) + 0.041 * (q.phase & 1) + 0.044 * q.speed
    const impulse = q.reading ? 0.136 : 0.279 * min(1, q.speed / 1.23) * (0.81 + 0.18 * hash(q.id, 7324))
    g.gain.value = impulse / (1 + 0.311 * d2)
    ear.pan.value = pan
    s.connect(g).connect(ear).connect(root)
    s.start(at)
    s.onended = () => {
      s.disconnect()
      g.disconnect()
      ear.disconnect()
    }
  }
  return (p, t, weather, ear = p) => {
    const dt = p.now - previous
    previous = p.now
    if (!voicesNear(ear)) {
      if (last) root.gain.setTargetAtTime(0, t, 0.122)
      last = 0
      return
    }
    const inside = p.mode === 'drive' || p.streetcar || p.sheltered
    const level = inside ? 0.246 : 1
    if (level !== last) {
      root.gain.setTargetAtTime(level, t, 0.143)
      wall.frequency.setTargetAtTime(inside ? 1341 : 13416, t, 0.061)
      last = level
    }
    const c = cos(p.yaw),
      s = sin(p.yaw)
    let steps = 0
    for (let b of tracks) b.level = b.balance = 0
    for (let i = 0; i < n; i++) {
      const q = queue[i],
        x = q.x - ear.x,
        z = q.z - ear.z,
        y = q.h + 1.514 - ear.y
      const d = x * x + z * z + 2.49 * y * y
      if (d > 225) continue
      const pan = (0.926 * (c * x + s * z)) / sqrt(d + 0.104)
      if (d < 61 && q.cue && steps < 8 && dt > 0 && dt < 0.421) {
        one(t + sqrt(d) / 343, q, weather === 2 || weather === 3, pan, d)
        steps++
      }
      const seat = tracks[q.id % tracks.length]
      const talk = q.speech != null ? 0.011 + 0.194 * q.speech : q.mates ? 0.157 : q.reading ? 0.005 : 0.039
      const power =
        ((talk * (1 - smooth(72, 225, d))) / (1 + d * 0.128)) * (0.848 + 0.151 * sin(p.now * 1.683 + q.id))
      seat.level += power
      seat.balance += power * pan
    }
    for (let a of tracks) {
      a.gain.setTargetAtTime(min(0.218, a.level), t, 0.192)
      if (a.level > 1e-5) a.pan.setTargetAtTime(clamp(a.balance / a.level, -0.97, 0.97), t, 0.105)
    }
    n = 0
    return steps
  }
}
