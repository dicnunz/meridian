import { readFileSync } from 'node:fs'
import { Matrix4, Vector3 } from 'three'
import { stride } from '../../../src/borough/footways/gait.js'
import { footsteps } from '../../../src/borough/footways/plant.js'
import { Figure } from '../../../src/figure.js'
import { outfit } from '../../../src/wardrobe.js'
import assert from 'node:assert/strict'

globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
const m = Array.from({ length: 15 }, () => new Matrix4()),
  p = new Vector3(),
  q = new Vector3()
function measure(build, shoe, tier) {
  const body = new Figure(tier)
  outfit(body, shoe, !!build, 1, 2, 3, { style: 0 })
  const {
    begin,
    part: { size },
  } = body.garments[1]
  const { joint, position: point, alternate: alt } = body.finish().attributes
  let sole = [[], []]
  for (let i = begin; i < begin + size; i++) {
    let j = joint.getX(i)
    if (j !== 5 && j !== 8) continue
    let a = new Vector3().fromBufferAttribute(point, i)
    if (a.y > -0.029) continue
    let b = new Vector3().fromBufferAttribute(alt, i)
    let k = alt.getW(i)
    sole[j === 5 ? 0 : 1].push({ a, b, i: j, j: Math.floor(k), mix: k % 1, old: new Vector3(0, 1, 0) })
  }
  if (process.argv.includes('--profile')) {
    const height = (angle) =>
      Math.max(...sole.flat().map(({ a }) => a.z * Math.sin(angle) - a.y * Math.cos(angle)))
    let out = []
    for (let j = -7; j <= 18; j++) out.push(Math.round(height(j * 0.04) * 1e4))
    console.log(build, shoe, tier, out.join(' '))
  }
  return sole
}
const mm = (x) => +(1e3 * x).toFixed(3)
let passes = 0
function path(sole, hz, build, shoe, speed, ratio, slope, curve = 0) {
  let foot = footsteps(),
    time = 81998.91,
    identity = 79112 + shoe
  const height = build ? 0.967 : 1.081,
    width = ratio * height,
    dt = 1 / hz
  let min = 1,
    max = -1,
    slip = 0,
    air = 0,
    longest = 0
  let x = -19947.83,
    z = 15263,
    angle = 3.066
  for (let i = 0; i <= 2 * hz; i++) {
    if (i) {
      x += speed * dt * Math.sin(angle + 0.5 * curve * dt)
      z += speed * dt * Math.cos(angle + 0.5 * curve * dt)
      angle += curve * dt
      if (angle > Math.PI) angle -= Math.PI * 2
    }
    let t = time + i * dt
    const state = foot.at(identity, t, x, z, angle, width)
    stride(m, build, t + 14, speed / height, 0, slope, ratio, identity, state, shoe)
    for (let k = 0; k < 2; k++) {
      let level = 1,
        friction = 1
      const hold = state.feet[k].fixed
      for (let pt of sole[k]) {
        p.copy(pt.a).applyMatrix4(m[pt.i])
        if (pt.mix > 0) p.lerp(q.copy(pt.b).applyMatrix4(m[pt.j]), pt.mix)
        let d = (p.y - (p.x * slope.u + p.z * slope.v) * ratio) * height
        let u = x + width * (p.x * state.c + p.z * state.s)
        let v = z + width * (p.z * state.c - p.x * state.s)
        if (d < level) {
          level = d
          friction = !i || pt.old.y > 0.023 ? 0 : Math.hypot(pt.old.x - u, pt.old.z - v) * hz
        }
        pt.old.set(u, hold ? d : 1, v)
      }
      assert.ok(Number.isFinite(level))
      if (hold) {
        min = Math.min(min, level)
        max = Math.max(max, level)
        slip = Math.max(slip, friction)
      } else if (!speed) air = Math.max(air, Math.abs(level))
      const a = m[3 + 3 * k].elements,
        b = m[4 + 3 * k].elements,
        c = m[5 + 3 * k].elements
      longest = Math.max(
        longest,
        Math.abs(0.437 - Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14])),
        Math.abs(0.378 - Math.hypot(b[12] - c[12], b[13] - c[13], b[14] - c[14])),
      )
      passes++
    }
    foot.finish()
  }
  return { min, max, slip, longest, air }
}
const flat = { u: 0, v: 0 },
  grade = { u: 0.061, v: -0.092 }
const all = {}
for (let tier of [2, 1, 0])
  for (let build of [0, 1])
    for (let shoe of [0, 1, 2, 3]) {
      const sole = measure(build, shoe, tier)
      if (process.argv.includes('--profile')) continue
      for (let [label, hz, speed, ratio, slope, curve] of [
        ['repose', 30, 0, 1.06, flat],
        ['easy', 60, 1.26, 0.984, flat],
        ['brisk', 30, 1.53, 0.91, flat],
        ['rise', 30, 1.07, 1.09, grade],
        ['turn', 24, 1.18, 0.932, flat, 0.29],
      ]) {
        let row = path(sole, hz, build, shoe, speed, ratio, slope, curve),
          name = label + (tier === 2 ? '' : ' far')
        let agg = (all[name] ??= { min: 1, max: -1, slip: 0, air: 0, longest: 0 })
        if (process.argv.includes('--all'))
          console.log(tier, build, shoe, label, ...Object.values(row).map(mm))
        for (let k in agg) agg[k] = (k === 'min' ? Math.min : Math.max)(agg[k], row[k])
      }
    }
for (let label in all) {
  let { min, max, slip, air, longest } = all[label]
  console.log(label, mm(min), mm(max), mm(slip), mm(air), mm(longest))
  const distant = label.includes('far')
  assert.ok(min >= -0.0002 && max < (distant ? 0.009 : 0.0017))
  assert.ok(longest < 1e-9)
  assert.ok(slip < (distant ? 0.048 : 0.03))
  assert.ok(air < (distant ? 0.006 : 0.00037))
}
console.log({ passes })
if (!process.argv.includes('--profile'))
  for (let hz of [24, 60, 120, 240]) for (let turn of [0, 0.33]) transitions(hz, turn)

function transitions(rate, turnRate) {
  const dt = 1 / rate
  let maxHip = 0,
    maxFoot = 0,
    maxSpeed = 0,
    maxSpin = 0,
    maxBend = 0,
    maxDrift = 0
  let worst
  let legs = footsteps()
  const prev = m.map((j) => j.clone()),
    idle = m.map((j) => j.clone())
  for (let k = 0; k < 24; k++) {
    const h = 0.95 + ((k * 7) % 19) / 140
    const w = h * (0.885 + ((k * 5) % 17) / 72)
    let x = 1200,
      z = 44027,
      t = 81716.789,
      angle = 2.97,
      lastSpeed = 1.46
    const sample = rate * 7
    const id = 419701 + k

    for (let i = 0; i <= sample; i++) {
      let clock = i * dt
      let speed = 1.46
      if (clock > 2 && clock <= 5) speed = Math.max(0, 1.46 - 1.68 * (clock - 2))
      if (clock > 5) speed = Math.min(1.42, (clock - 5) * 1.353)
      if (i) {
        let move = (speed + lastSpeed) * 0.5 * dt,
          change = move * turnRate
        x += move * Math.sin(angle + 0.5 * change)
        z += move * Math.cos(angle + 0.5 * change)
        angle += change
        if (angle > Math.PI) angle -= 2 * Math.PI
      }
      lastSpeed = speed
      const e = legs.at(id, t + clock, x, z, angle, w)
      stride(m, k, t + clock + 2, speed / h, 0, null, w / h, id, e)
      for (let j = 0; j <= 14; j++) {
        const a = prev[j].elements,
          b = m[j].elements
        if (i) {
          const d = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) * rate
          const spin =
            Math.acos(
              Math.max(
                -1,
                Math.min(
                  1,
                  0.5 *
                    (a[0] * b[0] +
                      a[1] * b[1] +
                      a[2] * b[2] +
                      a[4] * b[4] +
                      a[5] * b[5] +
                      a[6] * b[6] +
                      a[8] * b[8] +
                      a[9] * b[9] +
                      a[10] * b[10] -
                      1),
                ),
              ),
            ) * rate
          maxSpin = Math.max(maxSpin, spin)
          if (j === 0) maxHip = Math.max(maxHip, d)
          if (j === 5 || j === 8) {
            if (clock >= 3.001 && clock < 5 && i > rate * 3.1) maxDrift = Math.max(maxDrift, d)
            maxFoot = Math.max(maxFoot, d)
          }
          if (j === 4 || j === 7) maxBend = Math.max(maxBend, d)
          if (d > maxSpeed) {
            maxSpeed = d
            worst = [k, clock, j]
          }
        }
        prev[j].copy(m[j])
      }
      // Repeating the same draw on a reflection or during pause must have zero side effects.
      if (i % 23 === 0) {
        const same = legs.at(id, t + clock, x, z, angle, w)
        stride(idle, k, t + clock + 2, speed / h, 0, null, w / h, id, same)
        for (let j = 0; j < 15; j++)
          for (let v = 0; v < 16; v++)
            assert.ok(
              Math.abs(idle[j].elements[v] - m[j].elements[v]) < 1e-7,
              'different pose after zero-time pass',
            )
      }
      legs.finish()
      assert.equal(legs.count, 1)
    }
  }
  legs.finish()
  assert.equal(legs.count, 0)
  assert.ok(
    maxHip < 0.52 &&
      maxFoot < 3.38 &&
      maxSpeed < 3.38 &&
      maxBend < 3.09 &&
      maxSpin < 7.54 &&
      maxDrift < 1e-8,
    JSON.stringify({ rate, turnRate, maxHip, maxFoot, maxSpeed, maxBend, maxSpin, maxDrift, worst }),
  )
  console.log(
    rate,
    'Hz',
    turnRate,
    'rad/m',
    ...[maxHip, maxFoot, maxSpin, maxDrift].map((v) => v.toFixed(3)),
  )
}
