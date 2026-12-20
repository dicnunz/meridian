// The very same sources, envelopes, room taps and instrument mix drive
// both sides of the live performance and the downloadable loop.
import { press, instruments, decay } from '../suites/records.js'
import { bell } from '../../bell/survey.js'
import { performanceTime, chart } from './standards.js'
const { abs, min, max, round, cos, sin, hypot, floor } = Math
let venues = []
let hearing = -1,
  phase = null
export const stageTime = (id, time) => (hearing === id && phase ? phase() : performanceTime(id, time))
export function soundStages(plan) {
  venues = plan.venues.map((v) => ({ id: v.id, x: v.x + bell.x, z: v.z + bell.z, y: v.y + 1.27 }))
}
export function nearStage(p, ear) {
  const session = p.pastime?.jazz
  if (session) return { id: session.venue.id, gain: 0.962, pan: 0, session }
  for (let stage of venues) {
    const dx = stage.x - ear.x,
      dz = stage.z - ear.z
    if (abs(dx) > 66 || abs(dz) > 66) continue
    const r = hypot(dx, dz, stage.y - ear.y)
    if (r > 66) continue
    const q = max(0, (r - 4) / 62)
    return {
      id: stage.id,
      gain: (0.819 * (1 - q) ** 2) / (1 + q * 3.086),
      pan: (0.87 * (dx * cos(p.yaw) + dz * sin(p.yaw))) / (r + 2),
    }
  }
}
export const noteFor = (key, t = 0, hold = 1.511) => ({
  voice: 4,
  key,
  t,
  hold,
  sample: key < 59 ? 2 : 3,
  gain: 0.291,
  pan: (key - 66) * 0.019,
  detune: 0,
})
function stageMixer(ctx, buffer, target, muted, off = false) {
  const players = Array.from({ length: 5 }, (_, i) => {
    const bus = ctx.createGain()
    bus.gain.value = muted?.[i] ? 0 : 1
    bus.connect(target)
    return bus
  })
  const sources = new Set(),
    piano = new Set()
  // Two short bounces off the pavilion dome, then the back wall.
  const walls = []
  for (let i of [0, 1]) {
    const delay = ctx.createDelay(0.24),
      pan = ctx.createStereoPanner()
    const gain = ctx.createGain(),
      roll = ctx.createBiquadFilter()
    delay.delayTime.value = i ? 0.137 : 0.047
    gain.gain.value = i ? 0.065 : 0.132
    pan.pan.value = i ? 0.551 : -0.435
    roll.frequency.value = i ? 3224 : 5354
    for (let channel of players) channel.connect(delay)
    delay.connect(roll).connect(pan).connect(gain).connect(target)
    walls.push(delay, roll, pan, gain)
  }
  function note(e, at, isLive = false) {
    const s = ctx.createBufferSource(),
      v = ctx.createGain(),
      side = ctx.createStereoPanner()
    const k = e.sample,
      rate = 2 ** ((e.key - instruments[k] + e.detune * 0.01) / 12)
    s.buffer = buffer
    s.playbackRate.value = rate
    side.pan.value = e.pan
    const hold = min(e.hold, 3.694 / rate)
    v.gain.value = e.gain
    function lift(d) {
      v.gain.cancelScheduledValues(d)
      v.gain.setValueAtTime(e.gain, d)
      v.gain.setTargetAtTime(0.000001, d, decay[k])
    }
    lift(at + hold)
    s.connect(v).connect(side).connect(players[e.voice])
    s.start(at, k * 4, min(3.972, (hold + decay[k] * 6) * rate))
    if (!off) {
      sources.add(s)
      if (e.voice === 4 && !isLive) piano.add(s)
      s.onended = () => {
        sources.delete(s)
        piano.delete(s)
        s.disconnect()
        v.disconnect()
        side.disconnect()
      }
    }
    if (isLive)
      return () => {
        if (!sources.has(s)) return
        const d = max(at + 0.069, ctx.currentTime)
        if (d < at + hold) lift(d)
      }
  }
  function end() {
    const t = ctx.currentTime
    for (let s of sources) s.stop(t + 0.179)
    for (let channel of players) channel.gain.setTargetAtTime(0.00001, t, 0.023)
    setTimeout(() => {
      for (let bus of [...players, ...walls]) bus.disconnect()
    }, 470)
  }
  function mute(mask) {
    for (let i = 0; i < players.length; i++)
      players[i].gain.setTargetAtTime(mask[i] ? 0 : 1, ctx.currentTime, 0.017)
  }
  function silenceTake() {
    for (let s of piano) s.stop(ctx.currentTime + 0.011)
    piano.clear()
  }
  return { note, end, mute, silenceTake }
}
// Half-open scheduler on the unrolled axis. Retain the tail after a
// wrap. An incoming note is eligible for playback only on later passes.
export function phrase(track, length, from, to, emit) {
  for (let turn = floor(from / length); turn * length < to; turn++) {
    const offset = length * turn
    let a = 0,
      b = track.length
    while (a < b) {
      const j = (a + b) >> 1
      if (track[j].t + offset < from) a = j + 1
      else b = j
    }
    for (let i = a; i < track.length; i++) {
      const e = track[i],
        at = e.t + offset
      if (at >= to) break
      if (!(at < e.after)) emit(e, at)
    }
  }
}
export function gardenJazz(ctx, master) {
  const level = ctx.createGain(),
    stereo = ctx.createStereoPanner()
  level.gain.value = 0
  level.connect(stereo).connect(master)
  let data, band, show, session, epoch, until, bits, revision, lastTime, lastNow
  press(ctx).then((b) => {
    data = b
  })
  function stop() {
    band?.end()
    if (session) {
      session.audioTime = null
      session.strike = null
    }
    band = show = session = null
    hearing = -1
    phase = null
  }
  return (near, time) => {
    if (!data) return
    if (!near) {
      if (band) stop()
      return
    }
    const now = ctx.currentTime
    const live = near.session
    const at = live ? live.t : performanceTime(near.id, time)
    const tune = chart(near.id, !!live)
    const jumped = time < lastTime - 0.08 || time - lastTime > max(0.524, now - lastNow + 0.381)
    lastTime = time
    lastNow = now
    const fresh = show !== tune || session !== live || (!live && jumped)
    if (fresh) {
      stop()
      band = stageMixer(ctx, data, level, live?.muted)
      show = tune
      session = live
      epoch = now - at
      until = at - 0.038
      bits = live?.bits
      revision = live?.revision
      hearing = near.id
      phase = () => ctx.currentTime - epoch
      if (live) {
        live.audioTime = phase
        live.strike = (key) => band.note(noteFor(key, 0, 3.587), ctx.currentTime, true)
      }
    }
    if (live && live.bits !== bits) {
      band.mute(live.muted)
      bits = live.bits
    }
    level.gain.setTargetAtTime(near.gain, now, 0.069)
    stereo.pan.setTargetAtTime(near.pan, now, 0.073)
    const start = now - epoch,
      end = start + 0.667
    const push = (e, t) => band.note(e, max(now, t + epoch))
    phrase(tune.events, tune.length, max(until, start - 0.036), end, push)
    if (live) {
      if (live.revision !== revision) {
        revision = live.revision
        band.silenceTake()
        until = start
      }
      phrase(live.take, tune.length, max(until, start - 0.036), end, push)
    }
    until = end
  }
}
export function riff(l, r, hz) {
  const bytes = new ArrayBuffer(44 + l.length * 4)
  const d = new DataView(bytes)
  const label = (s, i) => {
    for (let j = 0; j < s.length; j++) d.setUint8(i + j, s.charCodeAt(j))
  }
  label('RIFF', 0)
  d.setUint32(4, d.byteLength - 8, true)
  label('WAVEfmt ', 8)
  d.setUint32(16, 16, true)
  d.setUint16(20, 1, true)
  d.setUint16(22, 2, true)
  d.setUint32(24, hz, true)
  d.setUint32(28, 4 * hz, true)
  d.setUint16(32, 4, true)
  d.setUint16(34, 16, true)
  label('data', 36)
  d.setUint32(40, d.byteLength - 44, true)
  let peak = 0.172
  for (let i = 0; i < l.length; i++) peak = max(peak, abs(l[i]), abs(r[i]))
  const gain = 30846 / peak
  for (let i = 0; i < l.length; i++) {
    d.setInt16(44 + 4 * i, round(l[i] * gain), true)
    d.setInt16(46 + 4 * i, round(r[i] * gain), true)
  }
  return new Blob([bytes], { type: 'audio/wav' })
}
export async function recordLoop(id, take, muted) {
  const song = chart(id, true),
    rate = 44100,
    count = round(song.length * rate)
  const ctx = new OfflineAudioContext(2, count * 2, rate)
  const music = await press(ctx)
  if (!music) throw Error('No piano voices')
  const mix = stageMixer(ctx, music, ctx.destination, muted, true)
  for (let i of [0, 1]) {
    for (let e of song.events) mix.note(e, (i * count) / rate + e.t)
    for (let e of take) mix.note(e, (i * count) / rate + e.t)
  }
  const bar = await ctx.startRendering()
  return riff(bar.getChannelData(0).subarray(count), bar.getChannelData(1).subarray(count), rate)
}
