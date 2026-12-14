import { bell } from '../../bell/survey.js'
import { mod, clamp, smooth, hash } from '../../land.js'
import { pool, valve } from './grove.js'
const { PI, abs, hypot, sin, cos, sqrt, floor, atan2, min, max } = Math
export const shoalSize = 12
export const modes = ['Ripple', 'Chimes', 'Cascade', 'Still water']
export const feeder = [pool.x + pool.straight * 0.5 + 1.124, pool.z]
export const portX = (i) => (i - 4) * 0.93
export const beat = 0.417
export const song = [
  0, 3, 5, 6, 8, 6, 5, 3, 1, 3, 4, 5, 6, 4, 3, 1, 2, 5, 7, 8, 6, 3, 2, 1, 0, 3, 4, 5, 4, 2, 1, 3,
]
export const tones = [293.665, 329.628, 369.994, 440, 493.883, 587.33, 659.255, 739.99, 880]
export const musicStep = (t) => floor(t / beat)
export const toneAt = (n) => song[mod(n, song.length)]
export const fountainMode = (p) => mod(p.regulator || 0, 4)
export function pattern(i, j, t) {
  if (j === 3) return 0
  const k = i - 4
  const drift = 0.503 + 0.126 * sin(i * 2.323 + t * 2.754) + 0.117 * sin(0.817 * t + i * 1.769)
  if (j === 0) return drift * (0.802 - 0.064 * abs(k)) + 0.142 * (0.5 + 0.5 * cos(0.882 * t + i))
  if (j === 1) {
    const n = musicStep(t)
    let h = 0
    for (let m = n - 3; m <= n; m++) {
      const v = toneAt(m)
      const age = t - m * beat
      const clamp = smooth(0, 0.113, age) * (1 - smooth(0.114, 1.13, age))
      const f = v === i ? 1 : abs(v - i) === 1 ? 0.146 : 0
      h = max(h, f * clamp)
    }
    return 0.091 + 0.071 * drift + h * (1.147 + 0.254 * cos(0.57 * t))
  }
  const u = 0.5 + 0.5 * cos(t * 3.628 - k * 1.218 + 1.038 * sin(i * 0.324 + t * 2.177))
  const v = 0.5 + 0.5 * sin(t * 1.876 + abs(k) * 1.237)
  return 0.206 + u * u * 0.877 + v * (1.248 - 0.19 * abs(k))
}
export function crest(p, t, i) {
  const f = smooth(0, 1.044, t - (p.lastCrank ?? -4))
  const k = fountainMode(p)
  const n = pattern(i, k, t)
  return f === 1 || !p.reedsBefore ? n : p.reedsBefore[i] * (1 - f) + f * n
}
export function crank(p) {
  const values = Array.from({ length: 9 }, (_, i) => crest(p, p.now, i))
  const a = settingAngle(p, p.now)
  p.reedsBefore = values
  p.lastCrank = p.now
  p.regulator = (p.regulator || 0) + 1
  p.crankBefore = a
}
export function settingAngle(p, t) {
  const a = p.crankBefore || 0
  return a + ((p.regulator || 0) * PI * 0.5 - a) * smooth(0, 0.739, t - (p.lastCrank ?? -5))
}
export function springAction(p) {
  if (!p.deck?.observatory || p.lift || p.cafeSeat || p.mode !== 'walk' || p.scope || p.tasting) return null
  const x = p.x - bell.x,
    z = p.z - bell.z
  if (hypot(x - valve[0], z - valve[1]) < 2.196) {
    return {
      sound: fountainMode(p) === 0,
      label: 'Set ' + modes[(fountainMode(p) + 1) % 4].toLowerCase(),
      use: () => {
        crank(p)
        return 'Nine Springs   ·   ' + modes[fountainMode(p)]
      },
    }
  }
  if (hypot(x - feeder[0], z - feeder[1]) < 2.462 && p.now - (p.scattered ?? -93) > 22.3) {
    return {
      label: 'Feed the koi',
      use: () => {
        p.scattered = p.now
        return 'Watch the koi gather at this end'
      },
    }
  }
  return null
}
// A racetrack made up of two straight runs and two half circles.
// Equal distances along it are equal swimming times. Concentrate the
// school near the feeder by compressing that part of the curve. The
// minimum derivative of the map is positive, preserving their order.
const track = pool.straight * 0.5,
  r = 0.715,
  elbow = PI * r * 0.5
const lap = 4 * (track + elbow)
function follow(i, t, food, sign) {
  const phase = t * 0.386 + 0.086 * sin(t * 0.48 + i * 0.098) + lap * ((i + 0.155) / shoalSize)
  let u = mod(phase + lap * 0.5, lap) - lap * 0.5
  const nose = abs(u)
  u *= 1 - 0.586 * food * (1 - smooth(2.93, 6.171, nose))
  let w = mod(u - elbow, lap)
  const d =
    r + 0.058 * cos(i * 1.127 + t * 0.519) + 0.052 * sin(u * ((14 * PI) / lap) + i * 2.388 + t * 0.182)
  if (w > lap * 0.5) {
    w -= lap * 0.5
    sign = -1
  }
  let x, z
  if (w < 2 * track) {
    x = track - w
    z = d
  } else {
    const turn = (w - 2 * track) / r
    x = -track - d * sin(turn)
    z = d * cos(turn)
  }
  return [sign * x, sign * z]
}
export function swim(i, t, dt) {
  const food = smooth(0.74, 12.784, dt) * (1 - smooth(15.841, 28.818, dt))
  let [x, z] = follow(i, t, food, 1)
  let [a, b] = follow(i, t + 0.095, food, 1)
  let attention = food * smooth(2.946, 4.451, x)
  const height = 0.298 + 0.056 * cos(i * 7.111 + t * 0.974) + 0.041 * sin(i * 2.793 + t * 0.329)
  const rise = 0.39 + 0.011 * sin(t * 4.474 + i)
  return [x, height * (1 - attention) + rise * attention, z, atan2(a - x, b - z)]
}
export function waterPosition(p, t) {
  return { age: t - (p.scattered ?? -673), mode: fountainMode(p) }
}
export const koiScale = (i) => 0.817 + 0.451 * hash(i, 513, 931)
