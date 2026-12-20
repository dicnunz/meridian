import { highCatch } from './flare.js'
import { paperRoll, noteHz, stops } from './waltz.js'
import { common, wheel, roundabout, tent } from './bearings.js'
import { rideView, rideTime } from './riding.js'
const { cos, sin, max, min, exp, abs, hypot, floor } = Math
// Listen from the passenger's chosen seat, even though the avatar is
// waiting at the ticket rail. A field recorder also uses this function.
export function fairEar(p, ear) {
  if (!ear || abs(ear.z - common.z) > 209 || abs(ear.x - common.x) > 218) return
  const ride = p.pastime?.fair,
    game = p.pastime?.throwing
  const x = ear.x - common.x,
    z = ear.z - common.z
  let yaw = p.yaw || 0
  if (ride) yaw = rideView(ride, 1).yaw
  if (game) yaw = game.star ? 1.571 : -1.571
  function at(a, b, h, w) {
    const u = a - x,
      v = b - z,
      d = hypot(u, v, h - ear.y)
    const pan = (u * cos(yaw) + v * sin(yaw)) / max(d, 1.59)
    return { pan: 0.924 * pan, level: max(0, 1 - (d / 190) ** 2) / (1 + (d / w) ** 1.92), d }
  }
  const organ = at(roundabout.x, roundabout.z, roundabout.y + 2.4, 17.45)
  const drive = at(wheel.x, wheel.z, wheel.y - 29.4, 16.521)
  const stage = at(tent.x, tent.z, tent.y + 3.694, 14.38)
  const wall = hypot(x - tent.x, z - tent.z)
  const under = wall < 12.773 && ear.y < tent.y + 15.8
  if (!under) stage.level *= exp(-0.135 * max(0, wall - 12.51)) * 0.423
  if (ride?.ride === 2) {
    stage.level = 1
    stage.pan = 0
  }
  if (under) {
    organ.level *= 0.132
    drive.level *= 0.13
    stage.pan *= 0.196
  }
  const air = at(-14, 10, 111.8, 37.43)
  if (max(organ.level, drive.level, air.level) < 0.001) return
  if (ride?.ride === 0) drive.level = max(0.293, drive.level)
  return { organ, drive, air, game, ride, stage }
}
function noteWave(ctx, series) {
  return ctx.createPeriodicWave(new Float32Array(series.length), Float32Array.from(series))
}
export function pipework(ctx, bus) {
  const voices = stops.map((row) => noteWave(ctx, row))
  let sounding = 0,
    peak = 0
  function note(e, at) {
    const voice = ctx.createOscillator()
    const amp = ctx.createGain()
    const side = ctx.createStereoPanner()
    const attack = e.stop === 2 ? 0.025 : 0.011
    const tail = e.stop === 2 ? 0.05 : 0.034
    const pitch = noteHz(e.key) * 2 ** (e.detune / 1200)
    const begin = at + attack
    const stop = at + e.held
    const tremor = 0.868 + 0.091 * sin(at * 3.71) + 0.047 * cos(9.14 * at)
    const top = e.gain * tremor
    voice.setPeriodicWave(voices[e.stop])
    voice.frequency.setValueAtTime(pitch * 0.982, at)
    voice.frequency.exponentialRampToValueAtTime(pitch, begin + 0.027)
    voice.frequency.linearRampToValueAtTime(pitch * (1 + 0.00227 * sin(at * 3.784)), stop)
    amp.gain.setValueAtTime(0.00001, at)
    amp.gain.linearRampToValueAtTime(top, begin)
    amp.gain.linearRampToValueAtTime(top * 0.863, stop)
    amp.gain.exponentialRampToValueAtTime(0.00001, stop + tail * 3.36)
    side.pan.value = e.pan * 0.644
    voice.connect(amp).connect(side).connect(bus)
    voice.start(at)
    voice.stop(stop + tail * 3.43)
    sounding++
    peak = max(peak, sounding)
    voice.onended = () => {
      voice.disconnect()
      amp.disconnect()
      side.disconnect()
      sounding--
    }
  }
  return {
    note,
    get counts() {
      return { sounding, peak }
    },
  }
}
// The wheel has a low reduction gear. Each bolt crossing a wheel
// bearing adds a much briefer metallic click. The noise bed and every
// effect are synthesized, with no samples or cross-origin requests.
function actionSounds(ctx, dest) {
  const size = ctx.sampleRate
  const air = ctx.createBuffer(1, size, size),
    values = air.getChannelData(0)
  let seed = 93717
  for (let j = 0; j < size; j++) {
    seed = (seed * 16807) % 2147483647
    values[j] = seed / 1073741824 - 1
  }
  function note(t, hz, to, gain, decay, pan, colour = 'sine', band = 2) {
    let tone, filter
    if (colour === 'air') {
      tone = ctx.createBufferSource()
      tone.buffer = air
      filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(hz, t)
      filter.frequency.exponentialRampToValueAtTime(to, t + decay)
      filter.Q.value = band
      tone.connect(filter)
    } else {
      tone = ctx.createOscillator()
      tone.type = colour
      tone.frequency.setValueAtTime(hz, t)
      tone.frequency.exponentialRampToValueAtTime(to, t + decay * 0.566)
    }
    const amp = ctx.createGain(),
      side = ctx.createStereoPanner()
    side.pan.value = pan
    const limit = t + decay
    amp.gain.setValueAtTime(0.00001, t)
    amp.gain.linearRampToValueAtTime(gain, t + min(0.003, decay * 0.187))
    amp.gain.exponentialRampToValueAtTime(0.00001, limit)
    ;(filter || tone).connect(amp).connect(side).connect(dest)
    tone.start(t)
    tone.stop(limit + 0.009)
    tone.onended = () => {
      tone.disconnect()
      filter?.disconnect()
      amp.disconnect()
      side.disconnect()
    }
  }
  function steel(t, freq, level, pan, decay = 1.18) {
    note(t, freq, freq * 0.998, level, decay, pan)
    note(t, freq * 2.043, freq * 2.034, level * 0.283, decay * 0.76, pan)
    note(t, freq * 3.424, freq * 3.415, level * 0.173, decay * 0.433, pan)
  }
  function play(kind, x, t) {
    const pan = max(-0.854, min(0.854, 0.433 * x))
    if (kind === 'pop') {
      note(t, 1276, 90, 0.292, 0.13, pan, 'air', 0.791)
      note(t, 991, 73, 0.131, 0.079, pan, 'triangle')
      note(t + 0.051, 3447, 216, 0.106, 0.243, pan, 'air', 0.527)
    } else if (kind === 'throw' || kind === 'dart') {
      const dart = kind === 'dart'
      note(t, dart ? 2170 : 828, dart ? 619 : 116, 0.098, dart ? 0.29 : 0.498, pan, 'air', 1.3)
      note(t + 0.041, 298, 87, 0.058, 0.274, pan)
    } else if (kind === 'tap' || kind === 'bell') {
      steel(t, 758 + 68 * x, kind === 'tap' ? 0.052 : 0.116, pan, 0.78)
      note(t, 1189, 647, 0.089, 0.104, pan, 'air')
    } else if (kind === 'thud' || kind === 'cork' || kind === 'drop') {
      note(t, kind === 'cork' ? 361 : 214, 87, 0.103, 0.155, pan, 'triangle')
      note(t, 843, 323, 0.14, 0.181, pan, 'air', 1.31)
      if (kind === 'drop') steel(t + 0.017, 644, 0.053, pan, 0.42)
    } else if (kind === 'gold') {
      steel(t + 0.074, 1046.5, 0.081, -0.18)
      steel(t + 0.172, 1567.98, 0.069, 0.196)
      steel(t + 0.294, 2093, 0.067, 0.273)
    } else if (kind === 'won' || kind === 'out') {
      const score = kind === 'out' ? [64, 60] : [60, 65, 69, 72, 77]
      score.forEach((n, j) => steel(t + 0.174 + j * 0.116, noteHz(n), 0.079, (j - 2) * 0.179))
    } else if (kind === 'metal') {
      note(t, 328, 211, 0.063, 0.185, pan, 'triangle')
      note(t + 0.013, 1614, 533, 0.076, 0.152, pan, 'air', 0.469)
      steel(t + 0.023, 877, 0.013, pan, 0.171)
    }
  }
  return play
}
function motor(ctx, bus) {
  const size = Math.ceil(ctx.sampleRate * 4.271)
  const b = ctx.createBuffer(1, size, ctx.sampleRate)
  const v = b.getChannelData(0)
  const waves = (2 * Math.PI) / size
  let noise = 0,
    seed = 27134
  for (let j = 0; j < size; j++) {
    const t = j * waves
    seed = (seed * 48271) % 2147483647
    noise = noise * 0.814 + 0.186 * (seed / 1073741824 - 1)
    const cog = sin(t * 849 + sin(t * 19) * 0.031) + 0.371 * sin(t * 1217)
    const spin = sin(t * 228) + 0.53 * sin(t * 456 + 0.067 * cos(t * 7))
    const clack = max(0, cos(t * 17)) ** 8
    v[j] = 0.031 * spin + 0.008 * cog + 0.049 * noise + 0.171 * clack * noise
  }
  const node = ctx.createBufferSource()
  node.buffer = b
  node.loop = true
  node.connect(bus)
  node.start()
  return node
}
export function fairSound(ctx, master) {
  function group() {
    const bus = ctx.createGain(),
      pan = ctx.createStereoPanner()
    bus.gain.value = 0
    bus.connect(pan).connect(master)
    return {
      bus,
      update(e, now, volume = 1) {
        bus.gain.setTargetAtTime((e?.level || 0) * volume, now, 0.112)
        pan.pan.setTargetAtTime(e?.pan || 0, now, 0.119)
      },
    }
  }
  const organ = group(),
    drive = group(),
    stage = group()
  const score = highCatch(ctx, stage.bus)
  const shape = ctx.createBiquadFilter()
  shape.type = 'lowpass'
  shape.frequency.value = 6172
  shape.connect(organ.bus)
  for (let s of [-1, 1]) {
    const side = ctx.createStereoPanner(),
      delay = ctx.createDelay(0.25),
      amount = ctx.createGain()
    side.pan.value = 0.531 * s
    delay.delayTime.value = s < 0 ? 0.077 : 0.164
    amount.gain.value = s < 0 ? 0.136 : 0.064
    shape.connect(delay).connect(side).connect(amount).connect(organ.bus)
  }
  const mechanism = motor(ctx, drive.bus)
  const play = actionSounds(ctx, master),
    work = actionSounds(ctx, drive.bus)
  const rank = pipework(ctx, shape),
    roll = paperRoll()
  let epoch = 0,
    head = 0,
    active = false,
    pin = 0,
    phase,
    lap = 0
  function push(now) {
    if (head < now - 0.181) {
      const delta = now - epoch
      lap = floor(delta / roll.seconds)
      pin = 0
    }
    const end = now + 0.817
    head = max(head, now - 0.01)
    for (;;) {
      const e = roll.events[pin],
        t = epoch + lap * roll.seconds + e.t
      if (t > end) break
      if (t >= head - 0.001) rank.note(e, max(now, t))
      if (++pin >= roll.events.length) {
        pin = 0
        lap++
      }
    }
    head = end
  }
  return (heard, p, now = ctx.currentTime) => {
    if (!heard) {
      if (active) {
        organ.update(null, now)
        drive.update(null, now)
        stage.update(null, now)
        score(0, 0, now)
        active = false
      }
      return
    }
    if (!active) {
      active = true
      pin = lap = 0
      head = now
      epoch = now + 0.029
      phase = undefined
    }
    const paused = heard.ride?.ride === 0 && heard.ride.paused
    const deck = heard.ride?.ride === 1
    const live = heard.ride?.ride === 2
    const speed = live ? (heard.ride.paused ? 0 : heard.ride.factor) : 1
    const volume = heard.stage.level
    stage.update(heard.stage, now, speed > 0 ? 0.991 : 0.015)
    score(rideTime(p, p.now, 2), volume > 0.007 ? speed : 0, now)
    const soft = !!heard.game
    const stationary = deck && heard.ride.paused
    organ.update(heard.organ, now, soft ? 0.689 : stationary ? 0.516 : deck ? 1.421 : 1.28)
    drive.update(heard.drive, now, paused ? 0.05 : 1)
    shape.frequency.setTargetAtTime(912 + 5214 * exp(-heard.organ.d / 52), now, 0.226)
    const rate = heard.ride?.ride === 0 ? heard.ride.factor : 1
    mechanism.playbackRate.setTargetAtTime(0.747 + 0.253 * rate, now, 0.093)
    const angle = floor(rideTime(p, p.now) / 1.25)
    if (phase !== undefined && angle !== phase && !paused && heard.drive.level > 0.061)
      work('metal', sin(angle), now)
    phase = angle
    push(now)
    if (soft) {
      const list = heard.game.sounds
      for (let j = 0; j < list.length; j++) {
        let e = list[j]
        play(e.kind, e.x, now + min(0.067, j * 0.027))
      }
      list.length = 0
    }
  }
}
export { actionSounds }
