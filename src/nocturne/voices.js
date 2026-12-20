// Original glass and pipe voices. The pendulum of the two short echoes
// follows the tempo. Each pass uses the same pitches, attacks and room
// taps in the open air and in an exported, sample-aligned stereo loop.
import { phrase, riff } from '../borough/gardens/swing.js'
import { frequency } from './music.js'
const { min, max, round } = Math
function instrument(ctx, output, id, beat, offline = false) {
  const sources = new Set()
  const bus = ctx.createGain()
  const gain = ctx.createGain()
  gain.gain.value = 0.94
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -10
  limit.ratio.value = 3.4
  limit.attack.value = 0.0046
  limit.release.value = 0.216
  limit.knee.value = 5.2
  bus.connect(gain).connect(limit).connect(output)
  const room = []
  for (let [delay, side, level, cut] of [
    [0.063, -0.533, 0.191, 7342],
    [0.14, 0.528, 0.135, 5800],
    [beat * 0.75, 0.682, 0.124, 3255],
    [beat * 1.25, -0.612, 0.079, 2441],
  ]) {
    const line = ctx.createDelay(2)
    line.delayTime.value = delay
    const pan = ctx.createStereoPanner(),
      volume = ctx.createGain(),
      air = ctx.createBiquadFilter()
    volume.gain.value = level
    pan.pan.value = side
    air.type = 'lowpass'
    air.frequency.value = cut
    bus.connect(line).connect(air).connect(volume).connect(pan).connect(gain)
    room.push(line, air, volume, pan)
  }
  // A single gain envelope per partial is intentional. The glass transients
  // fade away first, leaving a long, slightly inharmonic pair of fundamentals.
  function voice(at, zone, freq, amount, side) {
    const pan = ctx.createStereoPanner()
    pan.pan.value = side
    pan.connect(bus)
    let active = 0
    return (multiple, strength, rise, length, drift = 0, settle = 1, swell = 0.049, wait = 0) => {
      const f = multiple * freq
      if (f > 15800) return
      const begin = at + wait
      const end = begin + max(0.029, length)
      const sound = ctx.createOscillator(),
        v = ctx.createGain()
      sound.frequency.setValueAtTime(f, begin)
      if (drift) {
        sound.frequency.exponentialRampToValueAtTime(f * 2 ** (drift / 1200), begin + length * 0.35)
        sound.frequency.exponentialRampToValueAtTime(f * settle, end)
      }
      let a = v.gain
      const power = amount * strength
      a.setValueAtTime(0.000001, begin)
      a.linearRampToValueAtTime(power, begin + rise)
      const hold = begin + rise + (length - rise) * swell
      a.exponentialRampToValueAtTime(0.704 * power, hold)
      a.exponentialRampToValueAtTime(0.000008, end)
      a.linearRampToValueAtTime(0, end + 0.009)
      sound.connect(v).connect(pan)
      sound.start(begin)
      sound.stop(end + 0.014)
      if (!offline) {
        active++
        const entry = { sound, v, zone, begin }
        sources.add(entry)
        sound.onended = () => {
          sources.delete(entry)
          v.disconnect()
          sound.disconnect()
          if (!--active) pan.disconnect()
        }
      }
    }
  }
  function lead(event, at, notes, zone = 'song') {
    const { key, weight } = event
    const tone = voice(
      at,
      zone,
      frequency(notes[key]),
      (0.79 + 0.21 * (1 - key / 7)) * weight,
      (key - 3.5) * 0.102,
    )
    tone(1, 0.217, 0.006, 3.81, -2, 0.998, 0.23)
    tone(1.004, 0.081, 0.013, 2.773, -3, 0.998, 0.174)
    tone(2.003, 0.072, 0.003, 1.339, 3, 0.999, 0.121)
    tone(id ? 3.876 : 2.749, id ? 0.048 : 0.027, 0.002, 0.883, -7, 0.997, 0.098)
    tone(id ? 5.447 : 4.018, 0.036, 0.0024, 0.428, 6, 1.001)
    tone(7.88, 0.022, 0.0014, 0.173, -11, 0.996)
  }
  function part(event, at) {
    const { voice: colour, midi, duration: d, weight, pan } = event
    const tone = voice(at, 'band', frequency(midi), weight, pan)
    switch (colour) {
      case 'cello':
        tone(1, 0.133, 0.384, d * 1.293, 3, 0.998, 0.638)
        tone(2.001, 0.045, 0.481, d * 1.218, -5, 1.001, 0.543)
        tone(3, 0.028, 0.313, d * 0.91, 4, 0.999, 0.439)
        tone(4.004, 0.009, 0.153, d * 0.832, -6, 0.999, 0.414)
        break
      case 'veil':
        tone(0.996, 0.053, 0.467, d * 1.01, 8, 1.003, 0.721)
        tone(1.003, 0.045, 0.73, d * 1.063, -4, 0.999, 0.645)
        tone(1.994, 0.019, 0.518, d * 0.917, 5, 0.998, 0.558)
        tone(3.01, 0.006, 0.691, d * 0.845, -3, 1.001, 0.39)
        break
      case 'reed':
        tone(1, 0.116, 0.017, d * 1.483, 2, 0.998, 0.195)
        tone(2, 0.032, 0.011, d * 1.014, -5, 0.999, 0.189)
        tone(3.004, 0.038, 0.006, d * 0.614, -3, 0.998, 0.132)
        tone(6.207, 0.009, 0.002, d * 0.389, -9, 0.996)
        break
      case 'reply':
        if (!id) {
          // A soft, ascending harmonic call between the two longer phrases.
          tone(0.5, 0.089, 0.559, d * 1.118, 312, 0.93, 0.318)
          tone(1, 0.076, 0.676, d * 1.071, 314, 0.94, 0.36)
          tone(1.502, 0.039, 0.427, d * 0.983, 310, 0.946, 0.268)
        } else {
          tone(2, 0.08, 0.116, d * 0.861, 8, 1.001, 0.162)
          tone(3, 0.065, 0.158, d * 0.79, -4, 1.002, 0.123, 0.192)
          tone(4, 0.046, 0.167, d * 0.841, 3, 1.001, 0.158, 0.365)
        }
        break
    }
  }
  function mute(what) {
    const t = ctx.currentTime
    for (let entry of sources) {
      if (what && entry.zone !== what) continue
      if (t < entry.begin) entry.sound.stop(t)
      else if (!what || t - entry.begin < 0.1) {
        entry.v.gain.cancelScheduledValues(t)
        entry.v.gain.setTargetAtTime(0, t, 0.021)
        entry.sound.stop(t + 0.149)
      }
    }
  }
  function stop() {
    gain.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.041)
    mute(null)
    setTimeout(() => {
      for (let node of [bus, gain, limit, ...room]) node.disconnect()
    }, 378)
  }
  return { lead, part, mute, stop }
}
export function performanceAudio(ctx, destination) {
  let recent, dispose
  return (s) => {
    if (recent === s) return
    dispose?.()
    recent = s
    dispose = null
    if (!s) return
    const { beat, lead, band, length, notes } = s.chart
    const inst = instrument(ctx, destination, s.id, beat)
    let epoch = ctx.currentTime - s.elapsed
    let version = s.version,
      until = s.elapsed,
      right = until
    s.audioClock = () => (ctx.state === 'running' ? Math.max(0, ctx.currentTime - epoch) : null)
    s.play = (event) => inst.lead(event, ctx.currentTime, notes, 'live')
    function plan() {
      if (s.stopped || ctx.state === 'closed') return
      const now = ctx.currentTime
      if (now - epoch < s.elapsed - 0.195) {
        epoch = now - s.elapsed
        inst.mute('song')
        inst.mute('band')
        right = until = s.elapsed
      }
      const t = now - epoch
      const end = t + 0.68
      const push = (event, x) => inst.lead(event, max(now, epoch + x), notes)
      if (version !== s.version) {
        inst.mute('song')
        version = s.version
        right = t
      }
      const from = max(t - 0.047, right)
      if (s.theme) phrase(lead, length, from, end, push)
      phrase(s.take, length, from, end, push)
      phrase(band, length, max(t - 0.041, until), end, (event, x) => inst.part(event, max(now, epoch + x)))
      right = until = end
    }
    plan()
    // Keep the audio thread fed even on a software-rendered display.
    const token = setInterval(plan, 89)
    dispose = () => {
      clearInterval(token)
      s.play = s.audioClock = null
      inst.stop()
    }
  }
}
export async function pressGlass(s) {
  const { beat, band, lead, length, notes } = s.chart
  const rate = 44100,
    size = round(rate * length)
  const ctx = new OfflineAudioContext(2, size * 2, rate)
  const v = instrument(ctx, ctx.destination, s.id, beat, true)
  for (let offset of [0, size / rate]) {
    for (let item of band) v.part(item, offset + item.t)
    if (s.theme) for (let item of lead) v.lead(item, offset + item.t, notes)
    for (let item of s.take) v.lead(item, offset + item.t, notes)
  }
  const sound = await ctx.startRendering()
  return riff(sound.getChannelData(0).subarray(size), sound.getChannelData(1).subarray(size), rate)
}
