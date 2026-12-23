import { stepSound } from './motors/latch.js'
import { chartSound, harbourSound } from './cays/estuary.js'
let bySea
import { fairEar, fairSound } from './peach/music.js'
let atFair
import { performanceAudio } from './nocturne/voices.js'
let concertSound
import { pitBells } from './parkway/club/bell.js'
let timingBell
import { infrastructure } from './parkway/rightOfWay.js'
import { movingSound } from './parkway/pavementSound.js'
let freeway
import { rollerSounds } from './borough/signshop/rollerSound.js'
import { nearStage, gardenJazz } from './borough/gardens/swing.js'
import { boxwood } from './borough/gardens/boxwood.js'
import { matchDay, pitchCalls } from './borough/gardens/matchday.js'
import { opticalSounds } from './borough/gardens/focalBell.js'
let chessSound
let spotSounds
let objectiveNotes
import { closeToClub, regattaSound } from './borough/gardens/coachHorn.js'
let rigSound
import { induction, trolleyTone } from './borough/gardens/armature.js'
let machinery
import { answer as doveCall } from './borough/gardens/coo.js'
import { gardenWater, mistAudio } from './borough/gardens/springs.js'
import { streetVoices, voicesNear } from './borough/footways/ears.js'
import { inEarshot, lakesideAudio } from './borough/lakeside/soundscape.js'
import { footCall } from './borough/walkCall.js'
import { exchangeAcoustics } from './bell/acoustics.js'
import { inGarden } from './bell/survey.js'
import {acoustics,mixable} from './works/acoustics.js'
let footBus, arcade, hollis, passers, intake, soundstage
import { balloonAudio } from './capstan.js'
import { launchSound } from './launchSound.js'
import { hoofbeats } from './deerSound.js'
import { rainy } from './tempest.js'
import { soundStorm } from './thunder.js'
import { rainEar, patter } from './valley/eaves.js'
let showerAudio
import { shoeSound } from './shoeSound.js'
import { airMotor } from './airSound.js'
import { makeTramAudio } from './tramAudio.js'
import { spaces } from './exhibitionAudio.js'
import { connectReceiver } from './television.js'
import { addressAt } from './residence.js'
import { breathing } from './respiration.js'
import { blink } from './directions.js'
import { roomTone } from './borough/suites/roomTone.js'
let apartment, spouts
import { labAudio } from './radioSound.js'
import { windmill } from './pump.js'
import { revs } from './powertrain.js'
import { earshot } from './motors/earshot.js'
import { onboard } from './motors/onboard.js'
let drivetrain
import { falls, sourceLevel, brook } from './ravine.js'
import { houseMusic } from './cafeAudio.js'
import { p } from './motion.js'
import { clamp } from './land.js'
import { headAt } from './transit.js'
export const audio = { on: false }
let tick = 0
let winchNoise,
  hangar,
  deerAudio,
  thunder,
  radial,
  skyRide,
  halls,
  scuba,
  signals,
  stereo,
  wings,
  ctx,
  rush,
  roar,
  wetAir,
  ripple,
  rapids,
  mill,
  master,
  speakers,
  wind,
  engine,
  rain,
  hum,
  road,
  surf,
  city,
  train,
  traction,
  pan,
  passing,
  wheels,
  contact,
  bursts,
  footsteps,
  foot = 0,
  impact = 0,
  bellow = 0,
  chirp = 0
function oscillator(freq, volume, type = 'sine', dest = master) {
  let o = ctx.createOscillator(),
    g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.value = volume
  o.connect(g)
  g.connect(dest)
  o.start()
  return { o, g }
}
function noise(f, q, type, dest = master) {
  let n = ctx.createBufferSource(),
    b = ctx.createBiquadFilter(),
    g = ctx.createGain()
  n.buffer = bursts
  n.loop = true
  b.frequency.value = f
  b.type = type
  b.Q.value = q
  n.connect(b)
  b.connect(g)
  g.gain.value = 0
  g.connect(dest)
  n.start(0, Math.random() * 3)
  return { n, b, g }
}
export function holdAudio(hold) {
  if (!ctx || !audio.on) return
  if (hold) ctx.suspend().catch(() => {})
  else ctx.resume().catch(() => {})
}
export function toggle(unlocked) {
  if (!ctx) {
    ctx = unlocked || new AudioContext()
    master = ctx.createGain()
    speakers = ctx.createGain()
    speakers.gain.value = 0
    master.connect(speakers).connect(ctx.destination)
    connectReceiver(ctx, master)
    bursts = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate)
    for (let i = 0; i < 2; i++) {
      let ch = bursts.getChannelData(i)
      for (let j = 0; j < ch.length; j++) ch[j] = Math.random() * 2 - 1
    }
    stereo = houseMusic(ctx, master, bursts)
    footBus = ctx.createGain()
    footBus.connect(master)
    footsteps = shoeSound(ctx, footBus)
    signals = labAudio(ctx, master)
    wind = noise(580, 0.48, 'lowpass')
    rain = noise(3300, 0.6, 'bandpass')
    engine = oscillator(55, 0, 'triangle')
    traction = oscillator(111, 0)
    road = noise(1660, 0.62, 'lowpass')
    train = noise(245, 0.85, 'lowpass')
    surf = noise(784, 0.7, 'bandpass')
    city = noise(310, 0.84, 'bandpass')
    wings = noise(1187, 0.71, 'bandpass')
    rush = ctx.createStereoPanner()
    rush.connect(master)
    roar = noise(262, 0.51, 'lowpass', rush)
    wetAir = noise(1350, 0.62, 'bandpass', rush)
    ripple = noise(5334, 0.64, 'bandpass', rush)
    rapids = noise(3163, 0.46, 'bandpass')
    pan = ctx.createStereoPanner()
    pan.connect(master)
    passing = oscillator(110, 0, 'triangle', pan)
    wheels = noise(1250, 0.86, 'bandpass', pan)
    contact = noise(190, 0.89, 'lowpass')
    hum = oscillator(83, 0.025, 'sine')
    oscillator(124.5, 0.009)
    oscillator(83.15, 0.014)
  }
  ctx.resume()
  audio.on = !audio.on
  if (!audio.on) {
    drivetrain?.(null, 0, false, true)
    showerAudio?.(null)
    thunder?.(p,ctx.currentTime,false)
  }
  speakers.gain.setTargetAtTime(audio.on ? 0.56 : 0, ctx.currentTime, 0.14)
}
// A pitched glottal pulse through three moving vocal resonances. Pan toward
// the nearest animal and leave room between calls for the grass and birds.
function well(t, p, fade) {
  const dx = windmill.x + 1.962 - p.x,
    dz = windmill.z - p.z
  const distance = Math.hypot(dx, dz, 132.24 - p.y)
  if (distance > 30 || p.millPhase == null) {
    if (mill?.audible) {
      mill.bus.gain.setTargetAtTime(0, t, 0.279)
      mill.audible = false
    }
    return
  }
  if (!mill) {
    const bus = ctx.createGain(),
      pan = ctx.createStereoPanner()
    bus.gain.value = 0
    bus.connect(pan).connect(master)
    mill = {
      bus,
      pan,
      trickle: noise(3467, 1.193, 'bandpass', bus),
      slosh: noise(722, 1.812, 'bandpass', bus),
      fleck: noise(2448, 4.833, 'bandpass', bus),
      bearing: noise(362, 7.263, 'bandpass', bus),
      tick: oscillator(313, 0, 'triangle', bus),
    }
  }
  mill.audible = true
  mill.bus.gain.setTargetAtTime(fade / (1 + (distance / 5.421) ** 2), t, 0.135)
  mill.pan.pan.setTargetAtTime(
    (0.911 * (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw))) / Math.max(1.451, distance),
    t,
    0.087,
  )
  const { trickle, slosh, fleck, bearing, tick } = mill
  const u = p.millPhase
  const discharge = 0.841 - 0.159 * Math.sin(u * 0.5)
  const gear = Math.max(0, Math.cos(u))
  const press = Math.max(0, Math.sin(u * 0.5))
  trickle.g.gain.setTargetAtTime(0.099 * discharge * (0.92 + 0.241 * Math.sin(t * 12.37)), t, 0.025)
  slosh.g.gain.setTargetAtTime(0.169 * discharge, t, 0.089)
  slosh.b.frequency.setTargetAtTime(913 + 97 * Math.cos(t * 13.189) + 84 * Math.cos(t * 6.174), t, 0.071)
  fleck.g.gain.setTargetAtTime(0.126 * Math.max(0, Math.cos(t * 22.31) * Math.sin(t * 12.763)), t, 0.019)
  fleck.b.frequency.setTargetAtTime(1832 + 588 * Math.cos(t * 13.721), t, 0.017)
  bearing.b.frequency.setTargetAtTime(299 + 37 * gear + 27 * Math.cos(2.41 * u), t, 0.137)
  bearing.g.gain.setTargetAtTime(0.081 + 0.231 * gear ** 8, t, 0.047)
  tick.o.frequency.setTargetAtTime(467 + 46 * Math.sin(2.38 * u) + 6 * Math.sin(34 * t), t, 0.052)
  tick.g.gain.setTargetAtTime(0.016 * press ** 26, t, 0.064)
}
function lowing(t, stock, day) {
  const { seed, distance, x, z } = stock
  const pan = ctx.createStereoPanner(),
    out = ctx.createGain()
  pan.pan.value = clamp((x * Math.cos(p.yaw) + z * Math.sin(p.yaw)) / Math.max(1, distance), -0.9, 0.9)
  out.connect(pan).connect(master)
  const peak = 0.148 / (1 + (distance / 16) ** 2)
  const span = 1.761 + seed * 0.863
  const tone = 83 + seed * 24 + Math.random() * 4
  const source = ctx.createOscillator(),
    vibrato = ctx.createOscillator(),
    depth = ctx.createGain()
  source.type = 'sawtooth'
  vibrato.frequency.value = 7.31
  depth.gain.value = 1.89
  vibrato.connect(depth).connect(source.frequency)
  for (let [f, end, q, v] of [
    [259, 281, 3.64, 0.61],
    [623, 479, 3.71, 0.38],
    [1272, 1128, 5.1, 0.25],
  ]) {
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = q
    band.frequency.value = f
    band.frequency.setTargetAtTime(end, t + 0.116, 0.277)
    const gain = ctx.createGain()
    gain.gain.value = v
    source.connect(band).connect(gain).connect(out)
  }
  for (let [u, f, g] of [
    [0, 0.764, 0],
    [0.095, 0.916, 0.37],
    [0.25, 1.172, 0.95],
    [0.42, 1.239, 1],
    [0.54, 1.124, 0.79],
    [0.7, 1.083, 0.69],
    [0.84, 0.917, 0.412],
    [0.98, 0.687, 0],
  ]) {
    out.gain.linearRampToValueAtTime(peak * g, t + u * span)
    source.frequency.linearRampToValueAtTime(tone * f, t + u * span)
  }
  source.start(t)
  vibrato.start(t)
  source.stop(t + span)
  vibrato.stop(t + span)
  source.onended = () => pan.disconnect()
  bellow = t + 9.891 + Math.random() * 17.126 + (1 - day) * 13
}
function derbySound(t, e) {
  const punch = (pitch, volume, drop, d = 0.131, kind = 'sine') => {
    const { o, g } = oscillator(pitch, 0, kind)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(volume, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.00012, t + d)
    o.frequency.exponentialRampToValueAtTime(drop, t + d)
    o.stop(t + d + 0.022)
    o.onended = () => g.disconnect()
  }
  const clap = (at, pitch, volume, length) => {
    const v = noise(pitch, 0.89, 'bandpass')
    v.g.gain.setValueAtTime(0.0, at)
    v.g.gain.linearRampToValueAtTime(volume, at + 0.007)
    v.g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    v.n.stop(at + length + 0.017)
    v.n.onended = () => v.g.disconnect()
  }
  if (e === 'hit') {
    punch(286, 0.252, 197, 0.138)
    punch(458, 0.119, 388, 0.172, 'triangle')
    punch(1276, 0.086, 1082, 0.079)
    clap(t, 1706, 0.521, 0.102)
    clap(t + 0.138, 820, 0.079, 0.137)
  } else if (e === 'bounce') {
    punch(203, 0.138, 100, 0.126)
    clap(t, 623, 0.18, 0.13)
  } else if (e === 'won' || e === 'lost') {
    const count = e === 'won' ? 34 : 18
    for (let i = 0; i < count; i++) {
      clap(
        t + 0.107 + i * 0.022 + Math.random() * 0.076,
        1176 + Math.random() * 1276,
        0.026 + 0.061 * Math.random(),
        0.137,
      )
    }
  } else if (e === 'fire') {
    clap(t, 1710, 0.421, 0.191)
    punch(210, 0.216, 66, 0.297, 'triangle')
  } else if (e === 'miss') {
    clap(t, 691, 0.36, 0.365)
    punch(162, 0.152, 63, 0.245)
  } else if (e === 'contact') {
    punch(669, 0.268, 451, 0.134, 'triangle')
    punch(1841, 0.221, 1734, 0.188)
    punch(731, 0.131, 613, 0.289)
    clap(t, 2380, 0.861, 0.14)
    clap(t + 0.149, 1580, 0.162, 0.18)
  } else if (e === 'cheer') {
    for (let i of [0, 1, 2, 3]) clap(t + 0.089 * i, 329 + 100 * i, 0.249, 1.626)
    for (let i = 0; i < 56; i++)
      clap(
        t + 0.062 + i * 0.029 + Math.random() * 0.037,
        920 + Math.random() * 1108,
        0.026 + 0.093 * Math.random(),
        0.167,
      )
    for (let i = 0; i < 5; i++) {
      const pitch = 342 + Math.random() * 262
      const { o, g } = oscillator(pitch, 0, 'triangle')
      const at = t + 0.09 + 0.209 * i
      g.gain.setValueAtTime(0, at)
      g.gain.linearRampToValueAtTime(0.023, at + 0.144)
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.613)
      o.frequency.linearRampToValueAtTime(pitch * 1.46, at + 0.262)
      o.frequency.linearRampToValueAtTime(pitch, at + 0.462)
      o.stop(at + 0.629)
      o.onended = () => g.disconnect()
    }
  }
}
import { playfield } from './hounds/foley.js'
let jazzPlayer, canines, canineBus
export function lightOrgan(session) {
  if (session && audio.on && !concertSound) concertSound = performanceAudio(ctx, master)
  concertSound?.(audio.on ? session : null)
}
export function ambience(time, weather, day, ear = p) {
  if (concertSound || p.pastime?.concert) lightOrgan(p.pastime?.concert)
  if (!audio.on) {
    if (p.pastime?.throwing) p.pastime.sounds.length = 0
    intake?.(ctx?.currentTime ?? 0, time, null, 0)
    atFair?.(null, p)
    bySea?.(null, p)
    spouts?.(p, ctx?.currentTime ?? 0, null)
    p.resultBell = null
    jazzPlayer?.(null, time)
    if (p.pastime?.fetch && p.pastime.sounds) p.pastime.sounds.length = 0
    if (p.sailing) p.sailing.noises.length = 0
    if (p.pastime?.football || p.pastime?.chess || p.pastime?.mural) p.pastime.sounds.length = 0
    pitchCalls.length = 0
    if (p.pastime?.optical || p.pastime?.naturalist) p.pastime.sounds.length = 0
    if (p.match) p.match.event.length = 0
    if (p.derby) p.derby.events.length = 0
    return
  }
  if (p.pastime?.fetch || (p.canine && !p.pod && !p.dive && p.mode === 'walk')) {
    if (!canines || canineBus !== master) {
      canines = playfield(ctx, master)
      canineBus = master
    }
    canines(p, ctx.currentTime, ear)
  }
  if ((p.pastime?.football && p.pastime.sounds.length) || pitchCalls.length) {
    if (!spotSounds) spotSounds = matchDay(ctx, master, noise, oscillator)
    if (p.pastime?.football) spotSounds(p.pastime.sounds, ctx.currentTime)
    if (pitchCalls.length) spotSounds(pitchCalls, ctx.currentTime)
  }
  if (p.pastime?.mural && p.pastime.sounds.length) rollerSounds(ctx, noise, oscillator, p.pastime.sounds)
  if (p.pastime?.chess && p.pastime.sounds.length) {
    if (!chessSound) chessSound = boxwood(ctx, master, noise, oscillator)
    chessSound(p.pastime.sounds, ctx.currentTime)
  }
  if ((p.pastime?.optical || p.pastime?.naturalist) && p.pastime.sounds.length) {
    if (!objectiveNotes) objectiveNotes = opticalSounds(ctx, master, noise, oscillator)
    objectiveNotes(p.pastime.sounds, ctx.currentTime)
  }
  if (p.match) while (p.match.event.length) derbySound(ctx.currentTime, p.match.event.shift())
  if (p.derby) while (p.derby.events.length) derbySound(ctx.currentTime, p.derby.events.shift())
  let t = ctx.currentTime,
    s = Math.abs(p.v)
  if (!soundstage && mixable(ear,48)) {
    soundstage = acoustics(ctx, master, footBus)
    soundstage.then(render=>{ intake=render }).catch(error=>{console.warn('Pump audio',error)})
  }
  intake?.(t,time,ear,p.yaw,p.mode==='drive')
  const above = earshot(p, infrastructure()?.audible)
  if (above?.length && !freeway) freeway = movingSound(ctx, master, noise, oscillator)
  freeway?.(p, t, above, undefined, p.mode === 'drive' && drivetrain?.connected())
  if (!timingBell && (p.trial || p.resultBell)) timingBell = pitBells(ctx, master, oscillator)
  timingBell?.(p, t)
  if (!winchNoise && p.aerostat) winchNoise = balloonAudio(ctx, master, noise, oscillator)
  if (winchNoise) winchNoise(p, t)
  const heard = fairEar(p, ear)
  if (!atFair && heard) atFair = fairSound(ctx, master)
  atFair?.(heard, p, t)
  const concert = !p.pastime?.concert && nearStage(p, ear)
  if (concert && !jazzPlayer) jazzPlayer = gardenJazz(ctx, master)
  jazzPlayer?.(concert, time)
  const club = closeToClub(p, ear)
  if (!rigSound && club) rigSound = regattaSound(ctx, master, noise, oscillator)
  rigSound?.(club, t)
  const motorSignal = trolleyTone(p, time, ear)
  if (motorSignal && !machinery) machinery = induction(ctx, master, noise, oscillator)
  machinery?.(motorSignal, t)
  const port = chartSound(p, ear, weather, day)
  if (port && !bySea) bySea = harbourSound(ctx, master)
  bySea?.(port, p, t)
  const spring = port?.spring || gardenWater(ear, p.yaw)
  if (!spouts && spring) spouts = mistAudio(ctx, master, noise)
  if (spouts) spouts(p, t, spring)
  if (!passers && voicesNear(ear)) passers = streetVoices(ctx, master)
  if (passers) passers(p, t, weather, ear)
  if (!hollis && inEarshot(ear)) hollis = lakesideAudio(ctx, master, noise, oscillator)
  if (hollis) hollis(p, t, weather, ear)
  if (!skyRide && p.tram) skyRide = makeTramAudio(ctx, master, noise, oscillator)
  if (skyRide) skyRide(p, t)
  if (!hangar && (p.pod?.gate || p.deck?.id === 'south'))
    hangar = launchSound(ctx, master, noise, oscillator)
  if (hangar) hangar(p, t)
  if (!radial && p.plane) radial = airMotor(ctx, master, oscillator, noise)
  if (radial) radial(p, t)
  if (!arcade && (p.tasting || inGarden(p.x, p.z, 57)))
    arcade = exchangeAcoustics(ctx, master, footBus, noise, oscillator)
  if (arcade) arcade(p, t, weather, day)
  if (!apartment && p.suiteLife) apartment = roomTone(ctx, master, noise, oscillator, snapSwitch)
  if (apartment) {
    apartment(p, t)
  }
  if (p.atSignal) footCall(ctx, master, p)
  stereo(p, t)
  signals(p, t)
  doorSound(p, t)
  stepSound(p, t, ctx, master, noise, oscillator)
  if (p.shopBell) {
    if (p.now - p.shopBell.time < 0.411) doorChime(p, t, p.shopBell)
    p.shopBell = null
  }
  porchSound(p, t)
  if (!halls && (p.lift || p.deck?.observatory || (p.sheltered && p.mode === 'walk')))
    halls = spaces(ctx, master, noise, oscillator)
  if (halls) halls(p, t)
  const tractor = p.mode === 'tractor'
  const skiff = p.mode === 'boat',
    driving = p.mode === 'drive',
    inRail = p.mode === 'rail',
    inFlight = p.mode === 'fly'
  if (!drivetrain && driving && !p.cruise?.passenger) drivetrain = onboard(ctx, master)
  const exhaust = drivetrain?.(p, time, rainy(weather))
  const orbital = p.deck?.id === 'helios' || p.deck?.id === 'cassini' || p.deck?.id === 'south'
  const indoors = p.sheltered || orbital
  const gain = (voice, v, smooth = 0.14) => voice.g.gain.setTargetAtTime(v, t, smooth)
  const impulse = p.pod?.thrust || 0
  if (!scuba && p.dive) scuba = breathing(ctx, master, oscillator, noise)
  if (scuba) scuba(p, t)
  const fade = p.dive ? 0.012 : indoors ? 0.13 : driving ? 0.37 : 1
  well(t, p, fade)
  const indicator = driving ? blink(p.cruise?.guide, time) : 0
  if (indicator !== tick && p.cruise?.guide) {
    for (const [hz, vol] of [
      [818, 0.017],
      [1375, 0.011],
      [175, 0.032],
    ]) {
      const { o, g } = oscillator(hz * (indicator ? 1 : 0.78), 0, 'triangle')
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(vol, t + 0.0018)
      g.gain.exponentialRampToValueAtTime(0.00001, t + 0.048)
      o.stop(t + 0.058)
    }
  }
  tick = indicator
  const dx = falls.x - p.x,
    dz = falls.z - 13.52 - p.z
  const distance = Math.hypot(dx, dz, p.y - 3.2)
  const proximity = 1 - clamp((distance - 128) / 162)
  const power = (fade * proximity) / (1 + (distance / 54) ** 1.61)
  if (proximity > 0) {
    const side = (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw)) / Math.max(19, distance)
    rush.pan.setTargetAtTime(0.79 * side, t, 0.087)
    roar.b.frequency.setTargetAtTime(344 + 29 * Math.sin(time * 0.553) - 0.52 * distance, t, 0.327)
    wetAir.b.frequency.setTargetAtTime(1988 - Math.min(distance * 8.14, 1112), t, 0.311)
  }
  const splash = p.splash == null ? 0 : Math.exp(-5.2 * Math.max(0, p.now - p.splash))
  gain(roar, 0.53 * splash + power * (0.767 + 0.051 * Math.sin(0.617 * time)), 0.17)
  gain(wetAir, power * (0.232 + 0.019 * Math.cos(1.441 * time)), 0.18)
  gain(ripple, 0.423 * splash + (power * 0.139) / (1 + (distance / 26) ** 1.82), 0.12)
  const v = clamp(p.z - falls.z, 3, 62)
  const tributary = Math.hypot(dx + brook(v), p.z - falls.z - v, p.y - sourceLevel(v))
  gain(rapids, (0.108 * fade) / (1 + (tributary / 13) ** 2.57), 0.236)
  if (p.deer && !indoors && !driving && !inFlight) {
    if (!deerAudio) deerAudio = hoofbeats(ctx, master)
    deerAudio(t, p)
  }
  if (p.stock?.distance < 28 && t > bellow && !indoors && !driving && !inFlight) lowing(t, p.stock, day)
  wind.b.frequency.setTargetAtTime(430 + 110 * Math.cos(time * 0.85) + Math.min(1200, s * 6), t, 0.4)
  wind.g.gain.setTargetAtTime(
    p.pod
      ? 0.021 + 0.01 * impulse
      : fade *
          (0.14 +
            0.035 * Math.sin(time) +
            clamp(s * 0.001, 0, 0.17) +
            (p.storm || 0) * (0.061 + 0.012 * Math.sin(0.967 * time + 0.516 * ear.z + 0.172 * ear.y))),
    t,
    0.22,
  )
  const outside = !p.dive && !p.pod && !orbital
  if (p.thunder && !thunder) thunder = soundStorm(ctx, master, bursts)
  if (thunder) thunder(p, t, outside, indoors || driving || inRail)
  const showers = outside && (p.rainLevel > 0.00008 || p.roadWater > 0.014) ? rainEar(p, ear, time) : null
  if (!showerAudio && showers?.live) showerAudio = patter(ctx, master)
  showerAudio?.(showers)
  const snow = outside ? (p.snowfall ?? (p.snow ? 1 : 0)) * (p.rainLevel || 0) : 0
  const wash = showers?.air || 0
  const shut = showers?.closed ?? (indoors ? 1 : driving ? 0.517 : 0)
  const water = outside && p.wet ? 0.059 : 0
  gain(rain, Math.max(water, 0.104 * wash + 0.017 * snow), 0.204)
  rain.b.frequency.setTargetAtTime(3467 - 2121 * shut - 794 * snow + 479 * wash, t, 0.231)
  gain(
    road,
    p.mode === 'bike'
      ? 0.061 * clamp(s / 8) * (1 + 0.197 * Math.cos(p.bike.spin * 2))
      : tractor
        ? 0.079 * clamp(s / 7.9)
        : driving
          ? exhaust ? 0 : 0.11 * clamp(s / 21)
          : 0,
    0.24,
  )
  gain(wings, (p.flutter || 0) * (0.077 + 0.174 * Math.max(0, Math.sin(time * 26.489))) * fade, 0.031)
  gain(city, orbital ? 0.038 : p.street && p.y < 350 ? 0.083 * fade : 0, 0.49)
  gain(
    surf,
    !p.dive && p.y < 6.5 && !inFlight && !inRail
      ? (0.042 + 0.027 * Math.sin(time * 1.51) + (skiff ? 0.27 * clamp(s / 19) : 0)) *
          (1 - clamp((p.y - 2) / 4.5))
      : 0,
    0.29,
  )
  const freq = p.pod
    ? 45.2 + impulse * 27.1
    : tractor
      ? 36.1 + clamp(s / 8.6) * 29.7 + 1.25 * Math.sin(time * 10.14)
      : skiff
        ? 43 + s * 3.1
        : driving
          ? p.cruise?.passenger
            ? 34.3 + 1.617 * s + 6.67 * clamp(p.cruise.accel * 0.51)
            : 25.31 + revs(p) * 0.0213
          : inRail
            ? 69.8
            : 93 + Math.min(80, s * 0.11)
  gain(
    engine,
    p.pod
      ? 0.019 + 0.047 * impulse
      : tractor
        ? 0.108 + 0.021 * Math.cos(time * 21.2)
        : driving
          ? exhaust ? 0 : (p.cruise?.passenger && p.driveCam !== 3 ? 0.036 : 0.067) + clamp(s / 890, 0, 0.038)
          : skiff
            ? 0.054
            : inFlight
              ? 0.032
              : inRail
                ? 0.024
                : 0,
    exhaust ? 0.026 : 0.19,
  )
  engine.o.frequency.setTargetAtTime(freq, t, 0.136)
  gain(
    traction,
    p.pod
      ? 0.005 + 0.008 * impulse
      : tractor
        ? 0.039
        : orbital
          ? 0.018
          : inRail
            ? 0.012
            : driving
              ? exhaust ? 0 : 0.026
              : inFlight
                ? 0.016
                : 0,
    exhaust ? 0.016 : 0.32,
  )
  traction.o.frequency.setTargetAtTime(inRail ? 209.1 : freq * 1.994, t, 0.145)
  gain(
    train,
    p.pod
      ? 0.052 + 0.229 * impulse
      : orbital
        ? 0.146 + 0.038 * Math.sin(time * 0.43)
        : inRail
          ? 0.34 + 0.08 * Math.cos(1.76 * time)
          : 0,
    0.24,
  )
  const railPulse = Math.pow(Math.max(0, Math.cos(time * 5.735)), 8)
  gain(contact, inRail ? 0.15 + railPulse * 0.27 : 0, 0.045)
  let volume = 0,
    pos = 0,
    doppler = 0
  if (inRail) {
    const u = headAt(p.x, -p.rail.dir, time) - p.x
    const offset = u + p.rail.dir * 156
    const dx = Math.max(0, Math.abs(offset) - 192.37) * Math.sign(offset)
    const dz = -p.rail.dir * 46
    const dist = Math.hypot(dx, dz)
    pos = (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw)) / dist
    doppler = ((p.rail.dir * dx) / dist) * 35
    volume = 0.54 / (1 + (dist / 74) ** 2)
  } else if (p.deck?.railside && !p.lift) {
    for (let k of [-1, 1]) {
      const mid = headAt(p.x, k, time) - p.x - k * 156
      const dx = Math.max(0, Math.abs(mid) - 192.37) * Math.sign(mid)
      const dz = p.deck.z + 110 + k * 23 - p.z
      const dist = Math.hypot(dx, dz)
      const amp = 0.93 / (1 + (dist / 93) ** 2)
      if (amp <= volume) continue
      pos = (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw)) / dist
      doppler = ((-k * dx) / dist) * 24
      volume = amp * (indoors ? 0.61 : 1)
    }
  } else if (!above.length && p.pass && !p.pass.express && p.pass.d < 82 && !inFlight) {
    const { x, z, d, angle } = p.pass
    pos = (x * Math.cos(p.yaw) + z * Math.sin(p.yaw)) / Math.max(0.01, d)
    doppler = (-9.7 * (x * Math.sin(angle) + z * Math.cos(angle))) / Math.max(0.01, d)
    volume = (indoors ? 0.2 : driving ? 0.42 : 1) / (1 + (d / 12) ** 2)
  }
  pan.pan.setTargetAtTime(clamp(pos, -0.96, 0.96), t, 0.067)
  gain(passing, 0.082 * volume, 0.074)
  passing.o.frequency.setTargetAtTime(96 + doppler, t, 0.086)
  gain(wheels, volume * 0.29, 0.09)
  wheels.b.frequency.setTargetAtTime(980 + 13 * doppler, t, 0.106)
  if (p.mode === 'walk' && !p.belt && (s > 0.37 || p.contactStep?.landing) && Math.abs(p.vy) < 0.5) {
    const next = p.contactStep
    if (p.hiker) {
      if (next && next.serial === p.impact && next.serial !== impact) {
        impact = next.serial
        foot = p.dist
        if (p.now - next.time >= 0 && p.now - next.time < 0.26) {
          const timber = indoors && !!addressAt(p)
          footsteps(t, timber ? { ...next, groundType: 'wood' } : next, indoors)
        }
      }
    } else if (p.dist - foot > 0.91) {
      foot = p.dist
      footsteps(
        t,
        {
          groundType: p.wet
            ? 'water'
            : p.deck?.railside || p.deck?.observatory || orbital || inGarden(p.x, p.z, 10)
              ? 'tile'
              : 'wood',
          wet: 0,
          speed: s,
          impulse: clamp(0.41 + s / 11),
          side: Math.floor(foot / 0.91) & 1 ? 1 : -1,
        },
        indoors,
      )
    }
  }
  if (t > chirp && day < 0.25 && !rainy(weather) && !p.street && !p.wet && !indoors && p.mode === 'walk') {
    chirp = t + 1.7 + Math.random() * 2.9
    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.random() * 1.8 - 0.9
    pan.connect(master)
    const pitch = 3650 + Math.random() * 580
    for (let i = 0; i < 4; i++) {
      const a = t + i * 0.192
      const { o, g } = oscillator(pitch, 0, 'sine', pan)
      for (let j = 0; j < 3; j++) {
        let v = a + j * 0.034
        g.gain.setValueAtTime(0, v)
        g.gain.linearRampToValueAtTime(0.009, v + 0.012)
        g.gain.linearRampToValueAtTime(0, v + 0.029)
      }
      o.stop(a + 0.12)
      if (i === 3) o.onended = () => pan.disconnect()
    }
  }
  if (t > chirp && day > 0.3 && !rainy(weather) && p.mode === 'walk' && !indoors && !p.wet) {
    chirp = t + 3 + Math.random() * 9
    if (p.dove) return doveCall(ctx, master, ear, p.yaw, p.dove, t)
    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.random() * 2 - 1
    pan.connect(master)
    for (let j = 0; j < 3; j++) {
      let { o, g } = oscillator(2130 + Math.random() * 620, 0, 'sine', pan),
        a = t + j * 0.23
      g.gain.setValueAtTime(0, a)
      g.gain.linearRampToValueAtTime(0.026, a + 0.045)
      g.gain.linearRampToValueAtTime(0, a + 0.16)
      o.frequency.setValueAtTime(2640, a)
      o.frequency.linearRampToValueAtTime(3150 + j * 200, a + 0.06)
      o.frequency.linearRampToValueAtTime(2170, a + 0.16)
      o.stop(a + 0.2)
      if (j === 2) o.onended = () => pan.disconnect()
    }
  }
}

export function bell() {
  if (!ctx || !audio.on) return false
  const t = ctx.currentTime
  for (const [hz, amp, life] of [
    [1248, 0.082, 0.92],
    [1261, 0.057, 0.72],
    [2139, 0.034, 0.493],
    [3131, 0.043, 0.294],
    [3986, 0.023, 0.184],
  ]) {
    const { o, g } = oscillator(hz, 0)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(amp, t + 0.0029)
    g.gain.exponentialRampToValueAtTime(amp * 0.44, t + 0.065)
    g.gain.exponentialRampToValueAtTime(0.0001, t + life)
    o.stop(t + life + 0.021)
    o.onended = () => g.disconnect()
  }
  return true
}

export function snapSwitch(on) {
  if (!ctx || !audio.on) return
  const t = ctx.currentTime
  for (const [hz, amp, span, delay] of [
    [276, 0.065, 0.068, 0],
    [2187, 0.051, 0.029, 0],
    [925, 0.049, 0.037, 0.021],
  ]) {
    const { o, g } = oscillator(hz * (on ? 1 : 0.764), 0, 'triangle')
    g.gain.setValueAtTime(0.0001, t + delay)
    g.gain.exponentialRampToValueAtTime(amp, t + delay + 0.0019)
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay + span)
    o.stop(t + delay + span + 0.013)
    o.onended = () => g.disconnect()
  }
}

let lastSwing = null,
  lastKnock = 0
function porchSound(p, t) {
  const ride = p.porchMotion
  if (ride !== lastSwing) {
    lastSwing = ride
    lastKnock = ride?.knock || 0
    return
  }
  if (!ride || lastKnock === ride.knock) return
  lastKnock = ride.knock
  const distance = Math.hypot(ride.x - p.x, ride.z - p.z)
  const force = clamp(Math.abs(ride.angular) * 3.92) / (1 + 0.116 * distance * distance)
  if (force < 0.021) return
  // Two small bearings, with a lower resonance in the seat frame.
  for (const [frequency, level, duration, late] of [
    [236, 0.018, 0.221, 0],
    [713, 0.012, 0.124, 0.021],
    [1123, 0.007, 0.081, 0.073],
  ]) {
    const { o, g } = oscillator(frequency, 0, 'triangle')
    const time = t + late
    o.frequency.setValueAtTime(frequency * (ride.angular > 0 ? 0.89 : 1.13), time)
    o.frequency.exponentialRampToValueAtTime(frequency * 0.798, time + duration)
    g.gain.setValueAtTime(0.00001, time)
    g.gain.exponentialRampToValueAtTime(level * force, time + 0.016)
    g.gain.exponentialRampToValueAtTime(0.00001, time + duration)
    o.stop(time + duration + 0.044)
    o.onended = () => g.disconnect()
  }
}
// A sprung bell right above each entrance. Two light impacts excite
// several modes. The second is quieter and slightly delayed.
function doorChime(p, t, hit) {
  const dx = hit.x - p.x,
    dz = hit.z - p.z
  const pan = ctx.createStereoPanner()
  pan.pan.value = clamp(0.19 * (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw)), -0.91, 0.91)
  pan.connect(master)
  const level = 1 / (1 + 0.064 * (dx * dx + dz * dz))
  const root = (hit.counter ? 1309 : 851) * (1 + (hit.id % 17) * 0.0099)
  for (let [ratio, power, tail, wait] of [
    [0.188, 0.021, 0.073, 0.0],
    [1, 0.051, 0.881, 0.002],
    [1.0061, 0.016, 0.743, 0.002],
    [2.343, 0.016, 0.604, 0.0038],
    [3.631, 0.018, 0.213, 0.002],
    [4.49, 0.009, 0.161, 0.008],
    [1, 0.021, 0.728, 0.111],
    [2.348, 0.01, 0.528, 0.109],
  ]) {
    let at = t + wait
    const { o, g } = oscillator(root * ratio, 0, 'sine', pan)
    g.gain.setValueAtTime(0.00001, at)
    g.gain.exponentialRampToValueAtTime(power * level, at + 0.00267)
    g.gain.exponentialRampToValueAtTime(0.00001, at + tail)
    o.stop(at + tail + 0.021)
    o.onended = () => {
      g.disconnect()
      if (tail === 0.881) pan.disconnect()
    }
  }
}
let door
function doorSound(p, t) {
  const open = p.mode === 'walk' && p.entry ? p.entry.open : 0
  if (!door) {
    if (!open) return
    door = {
      last: 0,
      id: p.entry.id,
      time: t - 0.041,
      rollers: noise(827, 0.941, 'bandpass'),
      track: noise(370, 2.51, 'bandpass'),
      motor: oscillator(147, 0, 'sine'),
    }
  }
  if (t <= door.time) return
  const { rollers, track, motor, last, id } = door
  const rate = open && id !== p.entry.id ? 0 : (open - last) / (t - door.time)
  const speed = clamp(Math.abs(rate) * 0.48)
  if (speed || last || open || door.active) {
    track.g.gain.setTargetAtTime(speed * 0.218, t, 0.047)
    rollers.g.gain.setTargetAtTime(speed * 0.063, t, 0.039)
    rollers.b.frequency.setTargetAtTime(670 + speed * 636, t, 0.057)
    motor.g.gain.setTargetAtTime(speed * 0.026, t, 0.069)
    motor.o.frequency.setTargetAtTime(99 + 59 * speed + 32 * open, t, 0.054)
    if (
      ((last < 1 && open === 1) || (last > 0 && !open)) &&
      Math.abs(rate) < 23 &&
      Math.abs(open - last) < 0.45
    ) {
      for (const freq of [119, 214, 483]) {
        const { o, g } = oscillator(freq, 0, 'triangle')
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(freq > 450 ? 0.018 : 0.041, t + 0.0056)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.079)
        o.stop(t + 0.097)
        o.onended = () => g.disconnect()
      }
    }
  }
  door.active = !!speed
  door.last = open
  door.time = t
  if (open) door.id = p.entry.id
}

// A short rustle as the parcel passes from one hand to another and a
// pair of darker resonances as the full basket meets the counter.
export function handleParcel(done) {
  if (!ctx || !audio.on) return
  const t = ctx.currentTime
  const pan = ctx.createStereoPanner()
  pan.pan.value = -0.255
  pan.connect(master)
  const taps = done
    ? [
        [112, 0.076, 0.29, 0],
        [192, 0.055, 0.192, 0.047],
        [367, 0.027, 0.167, 0.014],
      ]
    : [
        [143, 0.048, 0.166, 0.218],
        [272, 0.029, 0.102, 0.248],
      ]
  for (const [hz, amp, length, delay] of taps) {
    const { o, g } = oscillator(hz, 0, 'triangle', pan)
    const at = t + delay
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(amp, at + 0.013)
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    o.stop(at + length + 0.017)
    o.onended = () => g.disconnect()
  }
  for (let j = 0; j < 5; j++) {
    const at = t + j * 0.048
    const { n, g } = noise(1704 + 1371 * Math.sin(j * 0.95), 0.493 + j * 0.225, 'bandpass', pan)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(done ? 0.047 : 0.083, at + 0.021)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.148 + j * 0.021)
    n.stop(at + 0.297)
    n.onended = () => {
      g.disconnect()
      if (j === 4) pan.disconnect()
    }
  }
}

// Soft stem cutters, a breath of tissue and three short, inharmonic
// porcelain partials. The pitches follow the flower tray, low to high.
let lastStem = -1
export function placeStem(k = 0) {
  if (!ctx || !audio.on || ctx.currentTime - lastStem < 0.064) return
  const t = (lastStem = ctx.currentTime)
  const pan = ctx.createStereoPanner()
  pan.pan.value = (k - 5.5) * 0.079
  pan.connect(master)
  const note = 31 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][k]
  const root = 440 * 2 ** ((note - 45) / 12)
  for (let [ratio, peak, span] of [
    [1, 0.049, 0.531],
    [2.31, 0.016, 0.219],
    [4.168, 0.008, 0.116],
  ]) {
    const { o, g } = oscillator(root * ratio, 0, 'sine', pan)
    const at = t + 0.057
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + 0.0054)
    g.gain.exponentialRampToValueAtTime(0.0001, at + span)
    o.stop(at + span + 0.014)
    o.onended = () => {
      g.disconnect()
      if (ratio === 1) pan.disconnect()
    }
  }
  for (let [freq, at, len, amp] of [
    [6367, t, 0.041, 0.046],
    [3426, t + 0.016, 0.022, 0.079],
    [1226, t + 0.042, 0.218, 0.048],
  ]) {
    const { n, g } = noise(freq, 0.88, 'bandpass', pan)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(amp, at + 0.0051)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    n.stop(at + len + 0.032)
    n.onended = () => g.disconnect()
  }
}
