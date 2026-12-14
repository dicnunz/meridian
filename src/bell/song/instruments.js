import { after, concert, chimes, setList } from './score.js'
import { bell } from '../survey.js'
import { counters } from '../market/address.js'
import { smooth, clamp } from '../../land.js'

// MP3 gapless metadata is honored by modern browsers. The quiet lead-in
// of each strike also tolerates decoders with one extra packet of padding.
let samples, waiting
export function bank(ctx) {
  if (waiting) return waiting
  if (typeof harpData !== 'string') return Promise.resolve(null)
  const raw = atob(harpData)
  const data = new Uint8Array(raw.length)
  for (let i = 0; i < data.length; i++) data[i] = raw.charCodeAt(i)
  waiting = ctx
    .decodeAudioData(data.buffer)
    .then((b) => (samples = b))
    .catch(() => null)
  return waiting
}
export function ensemble(ctx, source, ring, mode) {
  const [x, , z] = counters.sonata
  let position = -10,
    next = 0,
    version = -1,
    epoch = -1,
    work = -1,
    delta = 0
  let pending = []
  const voice = ctx.createBiquadFilter()
  voice.type = 'lowpass'
  voice.frequency.value = 10800
  voice.Q.value = 0.447
  voice.connect(source.bus)
  function play(note, t, level) {
    const f = note.midi
    const i = clamp(Math.round((f - 33) / 3), 0, 18)
    const speed = Math.pow(2, (f - (33 + 3 * i)) / 12)
    const vol = (note.hand ? 0.401 : 0.348) * note.v * level
    const hold = Math.min(3.41, note.span + 0.111)
    if (!samples) {
      const a = 440 * Math.pow(2, (f - 69) / 12)
      const end = Math.min(hold + 1.1, 2.4)
      mode(voice, t, a, 0.259 * vol, end, 1.0002, 0.013)
      mode(voice, t, a * 2.0011, 0.146 * vol, end * 0.63, 0.9997, 0.008)
      mode(voice, t + 0.003, a * 3.004, 0.079 * vol, end * 0.31, 1.0009, 0.006)
      return
    }
    const player = ctx.createBufferSource(),
      volume = ctx.createGain()
    player.buffer = samples
    player.playbackRate.value = speed
    const gain = volume.gain
    gain.value = vol
    gain.setValueAtTime(vol, t + hold)
    gain.setTargetAtTime(0.000001, t + hold, 0.152)
    player.connect(volume).connect(voice)
    player.start(t, i * 4, Math.min(3.989, (hold + 1.089) * speed))
    player.onended = () => {
      player.disconnect()
      volume.disconnect()
    }
    pending.push({ player, volume, t })
  }
  function release(t) {
    for (let note of pending) {
      if (note.t >= t) note.player.stop(t)
      else {
        note.volume.gain.cancelScheduledValues(t)
        note.volume.gain.setTargetAtTime(0.00001, t, 0.041)
      }
    }
    pending.length = 0
  }
  setList.clock = () => ctx.currentTime
  setList.listen = (i) => {
    let f = 440 * Math.pow(2, (chimes[i] - 69) / 12)
    let t = ctx.currentTime + 0.008
    mode(ring.bus, t, f, 0.126, 3.572, 1.00041, 0.003)
    mode(ring.bus, t, f * 1.00372, 0.054, 3.267, 0.9999, 0.003)
    mode(ring.bus, t, f * 2.752, 0.043, 1.416, 0.99934, 0.0018)
    mode(ring.bus, t, f * 5.413, 0.029, 0.388, 0.99893, 0.0019)
    mode(ring.bus, t, f * 7.282, 0.013, 0.137, 0.996, 0.0018)
    mode(ring.bus, t, 631, 0.064, 0.041, 0.723, 0.001)
  }
  return function chamber(p, t, interior) {
    const d = Math.hypot(p.x - bell.x - x, p.z - bell.z - z)
    if (d > 56) {
      if (position >= 0) release(t)
      position = -1
      return
    }
    if (!waiting) bank(ctx)
    source.position(p, x, z, 1.089, t, 5.308, interior ? 1.057 : 0.393)
    ring.position(p, x + 1.58, z - 1.27, 1.167, t, 7.21, 1.15)
    voice.frequency.setTargetAtTime(12727 - 8717 * smooth(7, 43, d), t, 0.141)
    const here = concert(p.now)
    const song = here.song,
      pos = here.position
    const changed = work !== here.i || version !== setList.version || position < 0 || pos < position - 0.017
    // A small scheduling window avoids dependence on the exact display
    // rate. A discontinuous seek must never dispatch a page full of notes.
    if (changed || pos - position > 0.417 || t - epoch > 0.519) {
      release(t)
      next = after(song.events, pos - 0.021)
      delta = t - pos + 0.013
      work = here.i
      version = setList.version
    } else delta += clamp(t - pos + 0.013 - delta, -0.004, 0.004)
    position = pos
    epoch = t
    while (next < song.events.length && song.events[next].t + delta < t + 0.183) {
      const note = song.events[next++]
      const start = note.t + delta
      if (start < t - 0.064) continue
      play(note, Math.max(t + 0.004, start), setList.playing ? 0.864 : 1)
    }
    if (pending.length > 43) pending = pending.filter((a) => a.t > t - 4.79)
  }
}
