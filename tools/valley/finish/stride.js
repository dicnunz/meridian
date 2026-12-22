import assert from 'node:assert/strict'
import { Vector3, Camera, Triangle } from 'three'
import { makeAuto } from '../../../src/vehicles.js'
import { operate } from '../../../src/motors/panel.js'
import { startStep, stepView, advanceStep } from '../../../src/motors/step.js'
import { doors } from '../../../src/motors/openings.js'
import { rawCabin } from '../../../src/motors/cabin/assembly.js'
import { windowLine } from '../../../src/motors/cabin/glasshouse.js'
import { spec } from '../../../src/motors/cabin/trim.js'
import { halfWidth } from '../../../src/motors/platform.js'
const { abs, min, max, sqrt, cos, sin } = Math
function chart(g, cabin) {
  const P = g.attributes.position.array,
    K = g.attributes.tint.array
  const v = []
  for (let i = 0; i < P.length; i += 3)
    v.push(
      cabin
        ? new Vector3(cabin[0] - P[i], cabin[1] + P[i + 1], cabin[2] - P[i + 2])
        : new Vector3(P[i] / 24800, P[i + 1] / 31200 + 0.985, P[i + 2] / 12000),
    )
  const ix = g.index.array,
    stat = [],
    left = [],
    right = []
  for (let i = 0; i < ix.length; i += 3) {
    const id = ix[i],
      t = K[4 * id + 3]
    if (!cabin && t >= 32256 && t < 32512) continue
    const a = v[id],
      b = v[ix[i + 1]],
      c = v[ix[i + 2]]
    if (max(a.y, b.y, c.y) < 0.596 || min(a.z, b.z, c.z) > 1.611 || max(a.z, b.z, c.z) < -1.62) continue
    const moves = cabin ? t >= 64 : t >= 32768
    if (cabin) {
      for (const j of [ix[i + 1], ix[i + 2]]) {
        assert.equal(K[4 * j + 3] >= 64, moves)
        if (moves) assert.equal(Math.sign(v[j].x), Math.sign(a.x))
      }
    }
    const group = !moves ? stat : a.x > 0 ? left : right
    group.push({
      tri: new Triangle(a, b, c),
      x0: min(a.x, b.x, c.x),
      x1: max(a.x, b.x, c.x),
      y0: min(a.y, b.y, c.y),
      y1: max(a.y, b.y, c.y),
      z0: min(a.z, b.z, c.z),
      z1: max(a.z, b.z, c.z),
      ink: t & 255,
    })
  }
  return { stat, left, right }
}
const near = new Vector3(),
  f = (n) => +n.toFixed(4)
let best,
  total = 0
function survey(set, p, gate, u, a, group) {
  let x = p.x,
    z = p.z
  if (gate) {
    const dx = p.x - gate.x,
      dz = p.z - gate.z
    p.x = gate.x + gate.c * dx + gate.s * dz
    p.z = gate.z - gate.s * dx + gate.c * dz
  }
  for (const b of set) {
    if (
      p.x < b.x0 - 0.2 ||
      p.x > b.x1 + 0.2 ||
      p.y < b.y0 - 0.2 ||
      p.y > b.y1 + 0.2 ||
      p.z < b.z0 - 0.2 ||
      p.z > b.z1 + 0.2
    )
      continue
    b.tri.closestPointToPoint(p, near)
    total++
    const d = near.distanceTo(p)
    if (d < best.d)
      best = { d, u, a, group, ink: b.ink, pos: p.toArray().map(f), closest: near.toArray().map(f) }
  }
  p.x = x
  p.z = z
}
const hz = +(process.env.STEPS || 110)
const reports = []
const filter = (process.env.IDS || '0,1,2,3,4,5,6,7').split(',').map(Number)
for (const id of filter) {
  const { body, windows } = operate(makeAuto(id, 2, true, true), id)
  const steel = chart(body),
    glass = chart(windows),
    cabin = chart(rawCabin(id)[0], windowLine(spec(id)).eye)
  for (const s of [-1, 1]) {
    for (const swing of process.argv.includes('--all') ? [1.106, 0.894, 0.681, 0.489] : [1.106]) {
      const width = halfWidth(id)
      const foot = s * (width + (swing > 0.99 ? 0.965 : swing > 0.8 ? 0.811 : swing > 0.6 ? 0.574 : 0.479))
      const yaw = -s * 1.509
      const car = { x: 0, y: 0, z: 0, c: 1, s: 0, heading: 0, colour: id * 16, patch: { x: 0, z: 0 } }
      const before = {
        mode: 'walk',
        x: process.env.SPACE ? s * (width + Number(process.env.SPACE)) : foot,
        y: 1.72,
        z: Number(process.env.AFT || 0.24),
        pitch: -0.272,
        yaw,
        roll: 0,
        driveCam: 0,
      }
      const p = {
        ...before,
        mode: 'drive',
        x: 0,
        y: 1.53,
        z: 0,
        pitch: -0.089,
        borrow: car,
        now: 0,
        model: id,
        yaw: 0,
      }
      const cut = doors[id]
      const step = startStep(p, before, car, {
        u: foot,
        v: min(-0.117, cut.hinge - cut.span * cos(swing) - 0.405),
        swing,
      })
      const cam = new Camera(),
        eye = new Vector3(),
        skull = new Vector3()
      let prev,
        maxV = 0,
        maxW = 0
      best = { d: 0.781 }
      for (let i = 0; i <= hz; i++) {
        const u = (i / hz) * 0.999999
        advanceStep(p, step.length * u)
        stepView(step, p, eye, cam)
        if (prev) {
          maxV = max(maxV, (eye.distanceTo(prev.eye) * hz) / step.length)
          maxW = max(maxW, (cam.quaternion.angleTo(prev.q) * hz) / step.length)
        }
        prev = { eye: eye.clone(), q: cam.quaternion.clone() }
        skull
          .set(0, -0.018, process.env.EYE ? 0 : 0.067)
          .applyQuaternion(cam.quaternion)
          .add(eye)
        skull.x *= -1
        skull.z *= -1
        for (const [o, g] of step.outside
          ? [
              [steel, 'metal'],
              [glass, 'window'],
            ]
          : [[cabin, 'cabin']]) {
          survey(o.stat, skull, null, u, 'static', g)
          survey(o.left, skull, s === -1 ? step.gate : null, u, 'left', g)
          survey(o.right, skull, s === 1 ? step.gate : null, u, 'right', g)
        }
      }
      reports.push({ id, s, swing, ...best, maxV, maxW })
      if (best.d < 0.1 || !process.argv.includes('--all'))
        console.log(
          [
            id,
            s,
            swing,
            f(best.d),
            f(best.u),
            best.a,
            best.group,
            best.ink,
            f(maxV),
            f(maxW),
            best.pos,
            best.closest,
          ].join(' '),
        )
    }
  }
}
const worst = (k, m) => reports.reduce((a, b) => (m(a[k], b[k]) === a[k] ? a : b))
console.log({
  total,
  views: reports.length,
  worst: worst('d', min),
  maxV: f(worst('maxV', max).maxV),
  maxW: f(worst('maxW', max).maxW),
})
if (process.argv.includes('--strict'))
  assert(reports.every((a) => a.d > 0.08 && a.maxV < 3.24 && a.maxW < 4.8))
