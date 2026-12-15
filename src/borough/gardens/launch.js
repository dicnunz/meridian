import { buoySource } from './coachHorn.js'
import { scene, shader, uni } from '../../render.js'
import { bell } from '../../bell/survey.js'
import { boatRace, waterLine, lastMark } from './channel.js'
import { wetFace, wetLight } from './catspaw.js'
import { yachtClub } from './sloop.js'
import { installBasin } from './basin.js'
const { PI, cos, sin, min, abs } = Math
const idle = boatRace(1)
const names = ['clubFleet', 'courseBuoys', 'clubWake']
// From the street the four skippers run a rolling start on the long
// perimeter tack. Distance along the two straights and the two bends.
function idlePose(i, clock, q) {
  const r = 9.031 + 0.447 * i,
    d = 22.921
  const length = 4 * d + 2 * PI * r
  const v = 2.398 + 0.372 * cos(clock * 0.332 + i * 0.432)
  let turn = (clock * 2.398 + 1.12 * sin(clock * 0.332 + i * 0.432) + i * length * 0.25 + 11.019) % length
  if (turn < 0) turn += length
  const side = turn < length * 0.5 ? 1 : -1
  turn %= length * 0.5
  if (turn < 2 * d) {
    q.z = (d - turn) * side
    q.x = -r * side
    q.a = side === 1 ? 0 : PI
  } else {
    const a = (turn - 2 * d) / r
    q.x = -side * cos(a) * r
    q.z = -side * (d + r * sin(a))
    q.a = side === 1 ? a : PI + a
  }
  const wind = cos(q.a + 0.498 * sin(0.421 * clock))
  q.heel = 0.137 * wind
  q.boom = 0.731 * Math.tanh(wind * 2.791)
  q.speed = v
  return q
}
const traceLength = 54
export function recordPassage(r) {
  if (!r.trails) {
    r.trails = r.fleet.map(() => new Float32Array(traceLength * 4))
    r.cursor = 0
    r.samples = 0
    r.last = -1
  }
  if (r.t - r.last < 0.032) return
  for (let q of r.fleet) {
    let i = 4 * r.cursor,
      w = r.trails[q.i]
    w[i] = q.x
    w[i + 1] = q.z
    w[i + 2] = sin(q.a)
    w[i + 3] = -cos(q.a)
  }
  r.last = r.t
  r.cursor = (r.cursor + 1) % traceLength
  r.samples = min(r.samples + 1, traceLength)
}
export function raceLights(plan) {
  const s = plan.basin
  buoySource(s)
  const x = s.x + bell.x,
    z = s.z + bell.z,
    y = s.y + waterLine
  scene.userData.basinReflection = (eye) =>
    abs(x - eye.x) < 28.24 && abs(z - eye.z) < 52.12 && eye.y > y + 0.062 && eye.y < y + 14.5 ? y : 0
  const fleet = new Float32Array(32),
    marks = new Float32Array(36),
    wake = new Float32Array(64)
  for (let [i, v] of [fleet, marks, wake].entries()) uni(names[i], v)
  const temp = {}
  return (p, clock) => {
    if (!p.sailing && (abs(p.x - x) > 1398 || abs(p.z - z) > 1517)) return
    const r = p.sailing || idle,
      preview = r === idle
    const player = r.fleet[0]
    const flag = lastMark(r, player)
    const highlight = preview || player.finish ? -2 : flag ? -1 : player.target % r.rules.course.length
    for (let i = 0; i < 9; i++) {
      const off = i * 4
      const mark = r.marks[i]
      const gate = i >= r.marks.length - 2
      if (!mark) {
        marks[off + 3] = -1
        continue
      }
      marks[off] = preview && gate ? Math.sign(mark[0]) * 6.375 : mark[0]
      marks[off + 1] = mark[1]
      marks[off + 2] = +(i === highlight || (highlight === -1 && gate))
      marks[off + 3] = +gate
    }
    for (let q of r.fleet) {
      const i = q.i,
        j = i * 8
      if (preview) idlePose(i, clock, q)
      const wave = clock * 3.837 + q.x * 0.198 + i * 0.732
      fleet[j] = q.x
      fleet[j + 1] = q.z
      fleet[j + 2] = q.a
      fleet[j + 3] = q.heel + 0.013 * cos(wave * 0.577)
      fleet[j + 4] = q.boom
      fleet[j + 5] = q.speed
      fleet[j + 6] = 0.019 * cos(wave) + 0.008 * sin(6.813 * clock + q.z)
      fleet[j + 7] = 0.036 * sin(wave) + 0.013 * sin(wave * 2.34) + 0.007 * q.speed
      for (let l = 0; l < 4; l++) {
        const dest = i * 16 + l * 4
        if (preview || !r.samples) {
          const f = preview ? idlePose(i, clock - (l + 1) * 0.398, temp) : q
          const dx = sin(f.a),
            dz = -cos(f.a)
          wake[dest] = f.x - dx * 0.551
          wake[dest + 1] = f.z - dz * 0.551
          wake[dest + 2] = dx
          wake[dest + 3] = dz
        } else {
          const n = min(r.samples, 1 + 11 * (l + 1))
          let a = ((r.cursor - n + traceLength) % traceLength) * 4
          const log = r.trails[i]
          const dx = log[a + 2],
            dz = log[a + 3]
          wake[dest] = log[a] - dx * 0.541
          wake[dest + 1] = log[a + 1] - dz * 0.541
          wake[dest + 2] = dx
          wake[dest + 3] = dz
        }
      }
    }
  }
}
export function sailingClub(plan, draw) {
  const step = raceLights(plan)
  installBasin(draw, shader(wetFace, wetLight))
  yachtClub(draw)
  return step
}
