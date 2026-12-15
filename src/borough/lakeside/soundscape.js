import { runningTime } from './intervals.js'
// Contact and air paths are distinct. Standing on a platform you hear
// the forward bogie, desk and leading door pass in order. On board, the
// wood transmits the bass and the closed doors keep out the high end.
import { bell } from '../../bell/survey.js'
import { smooth } from '../../land.js'
import { schedule } from '../line.js'
import { clamp } from '../axis.js'
import { worldFromCar, porch, truck, leafTravel } from './carriage.js'
import { lineTime, streetcarNear } from './conductor.js'
import { carriageVoices } from './resonance.js'
import { crossed, inStep, stairBeat, wiperStrike } from './strikes.js'

const { sin, cos, abs, hypot, max, min, PI, exp, sqrt } = Math
const positions = [
  ['front', 0, 0.54, truck, 'iron'],
  ['rear', 0, 0.54, -truck, 'iron'],
  ['door', -1.086, 1.374, porch, 'wood'],
  ['tail', -1.086, 1.374, -porch, 'wood'],
  ['nose', 0.097, 2.417, 5.956, 'air'],
  ['body', 0.041, 0.964, 0.28, 'base'],
  ['roof', 0, 3.216, 0.671, 'roof'],
]
export function inEarshot(ear) {
  const x = ear.x - bell.x,
    z = abs(ear.z - bell.z)
  return x < 102 && x > -1286 && z < 382 && ear.y < 153 && ear.y > -65 && (z > 109 || x > -161 || x < -999)
}
export function direction(place, ear, yaw) {
  const x = place.x - ear.x,
    y = place.y - ear.y,
    z = place.z - ear.z
  const r = hypot(x, y, z)
  return { r, side: (x * cos(yaw) + z * sin(yaw)) / hypot(x, y, z, 0.742) }
}
function region(e, pose, p) {
  const span = max(0, abs(pose.p[1]) - 26.3)
  const roof = 1 - smooth(0, 24, span + max(0, abs(pose.p[0] - bell.rail) - 5.86))
  const saloon = p.streetcar
  const inside =
    saloon && saloon.id === e.id && saloon.view !== 2
      ? saloon.view === 1
        ? 1
        : smooth(-1.637, -0.719, saloon.x)
      : 0
  return { inside, roof }
}
export function nearCar(ear, p) {
  if (!inEarshot(ear)) return
  const car = streetcarNear(ear.x, ear.z, lineTime(p), 109, p.streetcar)
  if (!car || abs(car.pose.y - ear.y) > 96) return
  return car
}
const set = (param, x, t, span = 0.064) => param.setTargetAtTime(x, t, span)

function turning(ctx, master, noise, oscillator, library, trace) {
  const root = ctx.createGain(),
    walls = ctx.createGain()
  root.connect(master)
  root.gain.value = 0
  walls.gain.value = 0
  // A double reflection against the two sides of the roof. The
  // distances are unequal even with the listener beside the track.
  const roofMode = ctx.createBiquadFilter()
  roofMode.type = 'lowpass'
  roofMode.frequency.value = 3286
  roofMode.Q.value = -0.7
  root.connect(walls).connect(roofMode)
  for (let [delay, pan, level] of [
    [0.0543, -0.671, 0.307],
    [0.0846, 0.781, 0.241],
    [0.1362, 0.146, 0.182],
    [0.2569, -0.16, 0.072],
  ]) {
    const echo = ctx.createDelay(0.31)
    const side = ctx.createStereoPanner()
    const volume = ctx.createGain()
    echo.delayTime.value = delay
    side.pan.value = pan
    volume.gain.value = level
    roofMode.connect(echo).connect(side).connect(volume).connect(master)
  }
  const zones = {}
  for (let [tag, x, y, z, path] of positions) {
    const bus = ctx.createGain(),
      pan = ctx.createStereoPanner(),
      filter = ctx.createBiquadFilter()
    bus.gain.value = 0
    filter.type = 'lowpass'
    filter.Q.value = -3.31
    bus.connect(filter).connect(pan).connect(root)
    zones[tag] = { bus, pan, filter, x, y, z, path, r: 0, ratio: 1 }
  }
  const voices = []
  function layer(place, pitch, Q, type = 'bandpass') {
    const source =
      Q == null ? oscillator(pitch, 0, type, zones[place].bus) : noise(pitch, Q, type, zones[place].bus)
    voices.push(source.n || source.o)
    return (t, gain, hz, span = 0.067) => {
      const radio = zones[place].ratio
      const f = hz * radio
      set(source.g.gain, gain, t, span)
      set((source.b || source.o).frequency, f, t, min(0.056, span))
    }
  }
  const low = layer('body', 154, 0.91, 'lowpass')
  const body = layer('body', 381, 1.117)
  const leading = layer('front', 296, 2.176)
  const trailing = layer('rear', 571, 1.356)
  const grind = layer('rear', 1846, 2.7)
  const grit = layer('front', 3511, 3.72)
  const field = layer('front', 181, null, 'sine')
  const gear = layer('body', 347, null, 'triangle')
  const motor = layer('rear', 87, null, 'sine')
  const high = layer('rear', 1397, 26)
  const flange = layer('front', 1076, 79)
  const squeal = layer('front', 1126, null, 'sine')
  const brakes = layer('rear', 1893, 28.7)
  const brush = layer('nose', 1263, 6.03)
  const downpour = layer('roof', 2326, 1.369)
  const drip = layer('roof', 4987, 2.626)
  const idle = layer('body', 83, null, 'sine')
  const old = layer('nose', 51.73, null, 'sine')
  const slats = layer('tail', 746, 4.8)
  const under = layer('front', 79.3, null, 'sine')

  const play = (t, place, name, amount, rate = 1) => {
    const zone = zones[place]
    if (amount < 0.001) return
    const sample = library.voice(name)
    const source = ctx.createBufferSource()
    const voice = ctx.createGain()
    source.buffer = sample
    source.playbackRate.value = clamp(rate * zone.ratio, 0.37, 2.421)
    voice.gain.value = amount
    source.connect(voice).connect(zone.bus)
    source.start(t)
    if (trace) trace({ t, place, name, amount, rate: source.playbackRate.value })
  }
  let car = -1,
    last = -1,
    beat = -1,
    lastStep = -1,
    wasSeat = 0,
    handle = null
  let lastClock
  let active = false,
    vanish = 0
  function tick(p, ear, time, weather, item) {
    if (!item) {
      if (active) {
        set(root.gain, 0, time, 0.091)
        vanish = time + 0.52
        active = false
        last = -1
      }
      if (vanish > 0 && time >= vanish) {
        for (let source of voices) source.stop(time)
        return false
      }
      return true
    }
    const { pose: f, e } = item,
      q = p.streetcar
    const { roof, inside } = region(e, f, p)
    const now = runningTime(lineTime(p), e.id)
    const strokeTime = p.now ?? e.t
    const wallDt = last < 0 || car !== e.id ? 0 : strokeTime - lastClock
    lastClock = strokeTime
    const dt = last < 0 || car !== e.id ? 0 : now - last
    const jump = dt < 0 || dt > 0.536
    last = now
    car = e.id
    active = true
    const opening = leafTravel(e.door)
    const quietRoom = p.sheltered && !inside && !q && (!roof || p.deck || p.entry)
    const volume = (quietRoom ? 0.22 : 1) * (p.dive ? 0.081 : 1)
    set(root.gain, volume, time, 0.068)
    set(walls.gain, roof * (1 - inside * 0.611), time, 0.151)
    for (let [id] of positions) {
      const q = zones[id]
      const pos = worldFromCar(f, q.x, q.y, q.z)
      const { r, side } = direction(pos, ear, p.yaw)
      const iron = q.path === 'iron'
      const floor = q.path === 'base'
      const cab = q.path === 'air' || q.path === 'wood'
      const dry = q.path === 'roof'
      const ratio = dt > 0.002 && !jump && q.r > 0 ? clamp((q.r - r) / dt, -44, 44) : 0
      q.ratio = 1 / (1 - ratio / 343)
      q.r = r
      const shut = inside * (1 - 0.439 * opening)
      const normal = 1 / (1 + (r / 7.63) ** 1.443)
      const outdoors = (1 - smooth(74, 105, r)) * normal
      const connection = iron ? 0.877 : floor ? 1.18 : dry ? 0.981 : 1
      const steps = 0.771 + 0.229 / (1 + (r / 6.5) ** 2)
      const strength =
        outdoors * (1 - inside) + inside * connection * steps * (cab ? 0.616 + 0.426 * normal : 1)
      const air = exp(-r * 0.0087)
      const distance = clamp((r - 1.432) / 12.41)
      set(q.pan.pan, side * (0.934 - 0.373 * inside - 0.147 * distance), time, 0.033)
      set(q.bus.gain, strength, time, 0.048)
      const filtered = iron ? 3220 : floor ? 2474 : cab ? 7924 : 3936
      const low = quietRoom ? 2210 : 10976 * air
      set(q.filter.frequency, min(10985, low * (1 - shut) + shut * filtered), time, 0.068)
    }
    const v = e.velocity
    const pace = clamp(v / 13.78)
    const tempo = sqrt(pace)
    const power = clamp(-f.braking / 1.16)
    const slipping = clamp(f.braking / 1.406)
    const running = smooth(0.04, 1.14, v)
    const sway = sin(2 * PI * (e.s / 18.29) + 1.429)
    const chatter = sin(2 * PI * (e.s / 4.031) + 0.62)
    const axle = v / (0.62 * PI)
    const load = (0.416 + 0.597 * power + 0.126 * slipping) * running
    const dry = clamp(1 - (p.rainLevel || 0))
    const corner = smooth(0.26, 1.02, abs(f.bend)) * running
    const stopping = slipping * smooth(0.14, 1.32, v) * (1 - smooth(3.24, 7.6, v))
    // High-gain filtered noise is kept below the tonal contribution.
    // Counter-phased harmonics breathe at a multiple of shaft speed.
    low(time, 0.397 * tempo * (1 + 0.096 * sway + 0.084 * chatter), 127 + 79 * pace)
    under(time, 0.031 * tempo * (1 + 0.22 * chatter), 46.19 + axle * 6.63)
    body(time, 0.097 * pace * (1 + 0.241 * chatter), 269 + 88 * pace)
    leading(time, 0.116 * tempo * (1 + 0.156 * chatter), 248 + 147 * pace)
    trailing(time, 0.095 * tempo * (1 - 0.143 * chatter), 481 + 186 * pace)
    grind(time, 0.078 * pace * (1 + 0.131 * sway), 1123 + 391 * pace)
    grit(time, 0.035 * pace, 2216 + 1109 * pace)
    const tone = 83 + axle * 40.17
    field(time, 0.018 * load * (1 + sway * 0.134), tone, 0.053)
    gear(time, 0.021 * load * (1 + chatter * 0.108), tone * 2.007, 0.051)
    motor(time, 0.019 * load, 63 + axle * 19.94, 0.071)
    high(time, 0.091 * load, 513 + axle * 123.56, 0.053)
    const slip = 0.624 + 0.163 * chatter + 0.197 * sin(time * 18.376)
    flange(time, 0.243 * corner * (0.672 + 0.328 * dry), 934 + velocityPitch(v, time), 0.037)
    squeal(time, 0.018 * corner * slip, 935 + velocityPitch(v, time), 0.046)
    brakes(time, 0.197 * stopping * slip, 1994 - 103 * pace + 54 * sway, 0.037)
    idle(time, 0.0061 + 0.0041 * load, 83 + 0.087 * sin(time * 1.711))
    old(time, 0.0089 * (1 - 0.613 * tempo), 52.343)
    slats(time, 0.046 * openSlide(e.door), 671 + 432 * opening, 0.043)
    const wet = weather === 3 || weather === 5 ? 1 : 0
    const wipe = clamp(2 * ((p.storm ?? wet) - 0.16))
    const blade = (strokeTime * 2 * PI * (322 + 6 * e.id)) / schedule.period
    brush(time, 0.041 * wipe * abs(sin(blade)), 1119 + 1963 * (0.5 - 0.5 * cos(blade)))
    const rain = inside * wet * (1 - roof) * (0.26 + 0.74 * clamp(p.rainLevel ?? 1))
    downpour(time, 0.056 * rain, 1962 + 251 * sin(time * 0.983), 0.172)
    drip(time, 0.029 * rain * (1 + 0.123 * sin(time * 14.62)), 4396, 0.192)
    if (dt > 0 && !jump) {
      crossed(e.t, dt, (note, age) => {
        const { place, kind, level, rate } = note
        const t = time + max(0.0, 0.038 - age)
        if (kind === 'join') {
          play(t, place, kind, level * tempo, rate * (0.777 + pace * 0.317))
          play(t + 0.012, place, kind, level * 0.422 * tempo, rate * 1.263)
        } else {
          const tuning = kind === 'bar' || kind === 'sole' ? 1 : 0.987 + 0.0051 * e.id
          play(t, place, kind, level, rate * tuning)
        }
      })
    }
    if (!jump && wipe > 0.4 && wiperStrike(e, wallDt, strokeTime))
      play(time, 'nose', 'wipe', 0.067 * wipe, 0.966 + 0.093 * cos(blade))
    const gong = p.lineChime
    if (gong && gong !== handle) {
      handle = gong
      if (gong.id === e.id && p.now - gong.at < 0.49 && p.now >= gong.at) {
        if (gong.kind === 'pull') {
          play(time, 'body', 'click', 0.113, 1.731)
          play(time + 0.041, 'nose', 'call', 0.237)
          play(time + 0.134, 'nose', 'call', 0.086, 0.963)
        } else if (gong.kind === 'door') play(time, 'door', 'click', 0.086, 1.16)
        else if (gong.kind === 'ring') play(time, 'nose', 'gong', 0.218)
      }
    }
    if (q) {
      const seat = q.seat >= 0 || (!!q.sit && !q.sit.stand)
      if (seat !== wasSeat && wasSeat !== 0 && !jump)
        play(time, q.z > 0 ? 'door' : 'tail', 'knock', 0.089, seat ? 0.649 : 0.841)
      wasSeat = seat
      const foot = stairBeat(q.transfer)
      if (foot !== beat && foot >= 0) {
        const point = q.transfer.side > 0 ? 'door' : 'tail'
        play(time, point, 'sole', 0.171 - 0.018 * (foot % 2), 0.862 + 0.259 * (foot % 2))
        if (foot === 2) play(time + 0.043, point, 'click', 0.048, 0.912)
      }
      beat = foot
      const toe = inStep(q.stride)
      if (lastStep !== toe && q.pace > 0.153 && lastStep >= 0) {
        play(time, 'body', 'sole', 0.143 * q.pace, 0.886 + 0.136 * (toe % 2))
      }
      lastStep = toe
    } else {
      lastStep = beat = -1
      wasSeat = 0
    }
    return true
  }
  return tick
}
const openSlide = (t) => t * (1 - t) * 4
const velocityPitch = (v, t) => v * 7.661 + 11.426 * sin(t * 6.767) + 3.41 * sin(t * 17.27)
export function lakesideAudio(ctx, master, noise, oscillator, trace) {
  const library = carriageVoices(ctx)
  let live
  return (p, time, weather, ear = p, car = nearCar(ear, p)) => {
    if (!live && !car) return
    if (!live) live = turning(ctx, master, noise, oscillator, library, trace)
    if (!live(p, ear, time, weather, car)) live = null
  }
}
