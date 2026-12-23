// Run the same front panes, packed coordinates and linkage uniforms
// used by each moving car. Lift the pressure strips through a full turn.
import assert from 'node:assert/strict'
import { Vector3, Vector4 } from 'three'
import { archive, rawPacket } from '../encode.js'
import { makeAuto } from '../../src/vehicles.js'
import { fitRack, readRake } from '../../src/motors/rainRack.js'
import { stroke } from '../../src/motors/cabin/sweep.js'
globalThis.coachLight = rawPacket('coach.bin')
globalThis.headData = archive('heads')
const { min, max, round, cos, sin, hypot, abs, PI } = Math
const table = []
let measured = 0,
  samples = 0,
  tests = 0
const uni = (v) => ({ value: v })
const U = {
  coachArm: uni(new Vector4()),
  coatGauge: uni(new Vector4()),
  rainLevel: uni(0.86),
  snowfall: uni(0),
  clock: uni(0),
  coachRail: uni(null),
  coachPath: uni(new Vector4()),
  coachPhase: uni(new Vector4()),
}
for (let id = 0; id < 8; id++) {
  const shell = makeAuto(id, 2, false, true)
  const glass = shell.windows
  assert(shell.body.userData.measured)
  const bed = readRake(glass)
  const { position: p, tint, uv } = shell.body.attributes
  let links = [],
    wires = 0
  for (let k = 0; k < tint.count; k++) {
    const ink = tint.getW(k) & 255
    if (ink < 162 || ink > 165) continue
    const ratio = uv.getX(k) / 10500,
      s = ink % 2
    const slot = round(20 * ratio)
    assert(abs(slot - 20 * ratio) < 1e-6 && slot >= 0 && slot <= 20)
    const along = 3 * (s * 21 + slot)
    links.push({
      along,
      s,
      ratio,
      a: (uv.getY(k) / 10500) * 0.02,
      x: p.getX(k) / 24800,
      y: p.getY(k) / 31200 + 0.985,
      z: p.getZ(k) / 12000,
    })
    wires++
  }
  assert(wires > 600)
  const state = {
    wiperModel: id,
    glass: { geometry: glass },
    wiperPhase: 0,
    wiperRate: 4.79,
    wheels: new Vector3(1, 0, 0),
    serial: 46,
  }
  let worst = 0,
    nearest = 1,
    lip = 0,
    under = 0,
    lift = 0
  const A = bed.up
  for (let t = 0; t <= 600; t++) {
    state.wiperPhase = (t * 2 * PI) / 600
    const theta = stroke(state.wiperPhase),
      c = cos(theta),
      b = sin(theta)
    fitRack(U, state)
    const move = U.coachRail.value
    const arm = U.coachArm.value
    assert(abs(U.coachPhase.value.w - theta + 0.029) < 1e-6)
    for (let s = 0; s < 2; s++) {
      for (let j = 0; j <= 100; j++) {
        const pos = bed.at(s, j / 100, theta)
        assert(pos.every(Number.isFinite))
        samples++
      }
      for (let j = 0; j <= 20; j++) {
        const ref = bed.point(s, j / 20, theta),
          at = bed.point(s, j / 20)
        const k = (s * 21 + j) * 3
        const distance = hypot(
          ref[0] - at[0] - move[k],
          ref[1] - at[1] - move[k + 1],
          ref[2] - at[2] - move[k + 2],
        )
        worst = max(distance, worst)
        measured++
      }
    }
    for (const { along, s, ratio, a, x, y, z } of links) {
      const px = x + move[along] + a * arm.z
      const py = y - bed.base[1] + move[along + 1] + a * A[1] * arm.w
      const pz = z - bed.base[2] + move[along + 2] + a * A[2] * arm.w
      const h = py * A[1] + pz * A[2]
      const plane = bed.lift(px, h)
      const q = pz * A[1] - py * A[2] - plane
      assert(Number.isFinite(q))
      // The 0.72 mm edge bears on the pane. The nearby 0.70 mm
      // line is the top of the carrier, 13 mm above the glass.
      if (abs(abs(a) - 0.00072) < 0.000002) {
        lip = max(lip, q)
        under = min(under, q)
      }
      lift = max(lift, q)
      nearest = min(nearest, q)
      tests++
    }
  }
  assert(worst < 1e-6)
  assert(lip >= 0.0004 && lip < 0.00063 && under === 0)
  assert(nearest > 0.00015 && lift < 0.032)
  table.push({
    id,
    wires,
    lipMicrons: round(lip * 1e6),
    nearestMicrons: round(nearest * 1e6),
    maxHeight: round(lift * 1e3),
  })
  state.wheels.z = -1
  fitRack(U, state)
  assert.equal(U.coachPath.value.w, 0)
  state.wheels.z = 0
  delete state.wiperPhase
  U.clock.value = 91.6
  fitRack(U, state)
  assert(U.coachPhase.value.z > 0)
  assert(U.coachRail.value.every(Number.isFinite))
}
console.table(table)
console.log({ samples, measured, tests })
