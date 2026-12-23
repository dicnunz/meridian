import * as T from 'three'
import { solve } from '../../joints.js'
import { clamp, smooth, hash, mix } from '../../land.js'
const rot = new T.Euler(),
  roll = new T.Matrix4()
const bodyPoint = new T.Vector3(),
  lapPoint = new T.Vector3(),
  reachDirection = new T.Vector3()
// In a chair the hips and feet stay planted. Tilt from the waist and
// solve the hand positions from shoulder, elbow and wrist rotations.
export function hospitality(
  m,
  id,
  t,
  glance,
  role,
  scale,
  passenger = false,
  counter = null,
  exchange = null,
  atTable = 0,
) {
  const serving = role === 'service' || role === 'maker' || role === 'vendor',
    talk = role === 'chat'
  const wave = Math.sin(0.689 * t + id)
  const nod = Math.sin(1.752 * t + id * 0.35)
  const breath = Math.sin(2.14 * t + id * 1.7)
  const task = role === 'maker' ? 1 : 0.0
  const focus = (1 + Math.cos(1.12 * t + id)) * 0.5
  const hip = serving
    ? 0.904 + 0.004 * breath
    : (passenger === 'bench' ? 0.498 : passenger === 'tram' ? 0.564 : passenger ? 0.604 : 0.464) / scale +
      0.087
  const read = counter ? smooth(0.021, 0.769, Math.sin(0.341 * t + id)) * counter.quiet : 0
  const lean =
    (exchange?.lean || 0) +
    (counter
      ? 0.094 + 0.092 * read
      : serving
        ? 0.068 + 0.077 * focus * task
        : 0.116 + 0.036 * wave + 0.014 * nod)
  const turn = serving ? 0.082 * wave + 0.231 * task * nod : 0.074 * wave + (exchange?.turn || 0)
  const set = (i, x, y, z, rx = 0, ry = 0, rz = 0) =>
    m[i].makeRotationFromEuler(rot.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
  set(1, 0, hip, 0)
  set(0, 0.013 * wave, hip, 0.012, lean, turn, 0.01 * nod)
  const neck = bodyPoint.set(0, 0.561, 0.021).applyMatrix4(m[0])
  const pitch = serving
    ? (task ? 0.417 : counter ? 0.029 + 0.517 * read : 0.083) + 0.071 * nod
    : role === 'rest'
      ? 0.387 + 0.086 * wave
      : 0.063 + (talk ? 0.046 : 0.119) * nod
  if (exchange) {
    set(
      2,
      neck.x,
      neck.y,
      neck.z,
      0.048 + 0.026 * nod + exchange.nod - 0.257 * exchange.down,
      exchange.glance + 0.047 * wave + glance,
      -0.024 * wave + exchange.tilt,
    )
  } else set(2, neck.x, neck.y, neck.z, pitch, turn + 0.156 * wave + glance, -0.043 * wave)
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? -1 : 1
    const j = 3 + k * 3,
      arm = 9 + k * 3
    const x = side * 0.097
    const down = serving ? 0.039 * side : passenger === 'bench' ? 1.386 : passenger ? 1.335 : 1.478
    const kneeY = hip - 0.437 * Math.cos(down),
      kneeZ = 0.437 * Math.sin(down)
    set(j, x, hip, 0, -down, side * 0.056)
    const shin = serving ? 0.071 : 0.157 + side * 0.093
    set(j + 1, x, kneeY, kneeZ, shin, 0, -0.012 * side)
    set(
      j + 2,
      x,
      passenger ? kneeY - 0.421 * Math.cos(shin) : 0.089,
      kneeZ - 0.427 * Math.sin(shin),
      0,
      side * 0.139,
    )
    const shoulder = bodyPoint.set(0.191 * side, 0.43, 0.006).applyMatrix4(m[0])
    if (counter) {
      // Brace the weight against the counter with one hand and tend the
      // open book with the other. Targets follow the actual desk height.
      const active = counter.side * side < 0
      const motion = active ? read * (0.5 + 0.5 * Math.sin(1.21 * t + id)) : 0
      const indicate = active ? smooth(0.55, 0.97, Math.sin(t * 0.853 + id)) * (1 - counter.quiet) : 0
      const cross = active ? 0.123 - 0.052 * motion : 0.208 + 0.017 * wave
      const x = side * (cross - 0.043 * indicate)
      const y = counter.top / scale + 0.044 + 0.029 * motion + 0.184 * indicate + 0.003 * breath
      const z = 0.429 + 0.049 * motion - 0.095 * indicate
      lapPoint.set(x, y, z)
      reachDirection.set(0.631 * side, -0.717, -1)
      const hand = solve(m, arm, 0.307, 0.26, shoulder, lapPoint, reachDirection)
      const bend = active ? -1.459 - 0.211 * motion - 0.462 * indicate : -1.417
      set(
        arm + 2,
        hand.x,
        hand.y,
        hand.z,
        bend,
        -side * (active ? 0.507 : 0.241),
        side * (0.115 + indicate * 0.268),
      )
      continue
    }
    if (atTable || exchange) {
      const lead = (id & 1) === k
      const lift = exchange?.hand || 0
      const spread = exchange?.open || 0
      const offer = lead ? exchange?.offer || 0 : 0
      const sweep = 4 * offer * (1 - offer)
      const manner = hash(id, 417, k)
      // Rest alongside a bent knee at the height of the actual seat.
      // Roll around the hand's own axis to keep the palm facing down.
      const lap = manner < 0.68 || !atTable
      const across = lap ? 0.249 + 0.004 * wave : 0.256 + 0.007 * breath
      const restY = hip + (lap ? (passenger ? 0.081 : 0.119) : 0.038) + 0.002 * nod
      const restZ = (lap ? 0.19 : 0.157) + 0.009 * wave
      const lower = (lap ? -1.297 : -0.971) + 0.019 * breath
      const yaw = -side * ((lap ? 0.045 : -0.017) - 0.148 * manner + 0.073 * wave)
      const twist = -side * (lap ? 0.857 : 0.306)
      lapPoint.set(side * across, restY, restZ)
      reachDirection.set(side * 0.747, -1, -0.801).normalize()
      if (offer) {
        // Place the hinge first. Lifting a prescribed wrist towards the
        // shoulder would let the inverse solver pass over centre and pop
        // the elbow through the table. Sweep around its lip on the way up.
        const y = atTable ? atTable / scale : 0.722
        // The lower bentwood chairs leave more room in front of
        // the ribs and the thumb can clear an open jacket.
        const elbowZ = (atTable ? (passenger ? -0.032 : -0.012) : 0.047) + 0.011 * wave + 0.041 * lift
        const dz = elbowZ - shoulder.z
        const dx = side * ((passenger ? 0.111 : 0.123) + 0.048 * lift + 0.014 * wave)
        const dy = -Math.sqrt(Math.max(0.001, 0.307 ** 2 - dx * dx - dz * dz))
        const y0 = shoulder.y + dy
        const pitch = Math.min(1.38, Math.asin(clamp((y + 0.098 - y0) / 0.26, 0.026, 0.835)) + 0.47 * lift)
        const az = -side * (0.169 + 0.054 * spread - 0.173 * lift) + 0.041 * wave
        const reach = 0.26 * Math.cos(pitch)
        lapPoint.set(
          mix(lapPoint.x, shoulder.x + dx + Math.sin(az) * reach, offer) + side * 0.069 * sweep,
          mix(restY, y0 + 0.26 * Math.sin(pitch), offer),
          mix(restZ, elbowZ + Math.cos(az) * reach, offer) - 0.061 * sweep,
        )
        reachDirection.set(
          mix(reachDirection.x, dx / 0.307, offer),
          mix(reachDirection.y, dy / 0.307, offer),
          mix(reachDirection.z, dz / 0.307, offer),
        )
      }
      const hand = solve(m, arm, 0.307, 0.26, shoulder, lapPoint, reachDirection)
      set(
        arm + 2,
        hand.x,
        hand.y,
        hand.z,
        mix(lower, -1.487 - 0.768 * lift - 0.042 * spread + 0.038 * breath, offer),
        mix(yaw, -side * (0.273 + 0.189 * manner + 0.176 * spread), offer) + side * 0.137 * sweep,
      ).multiply(
        roll.makeRotationY(mix(twist, side * (-1.317 + manner * 0.77 + 1.83 * lift + 0.109 * wave), offer)),
      )
      m.grasp = 3.231 - 0.139 * spread + 0.018 * wave
      continue
    }
    if (passenger) {
      // Between gestures, drop the forearms across the lap. One hand
      // lifts in conversation, the opposite elbow stays beside the body.
      const lead = (id & 1) === k
      const animated = role === 'chat' && lead
      const rise = animated
        ? smooth(-0.28, 0.91, Math.sin(t * 1.532 + id))
        : role === 'listen' && lead
          ? 0.103
          : 0
      const a = side * (0.12 + 0.025 * wave + rise * 0.035)
      const b = 0.778 + 0.179 * rise + 0.033 * nod * rise + 0.009 * wave + 0.024 * k
      const d = 0.222 + 0.059 * k + 0.186 * rise
      lapPoint.set(a, b, d)
      reachDirection.set(side * 0.731, -1, -0.632)
      const hand = solve(m, arm, 0.307, 0.26, shoulder, lapPoint, reachDirection)
      set(
        arm + 2,
        hand.x,
        hand.y,
        hand.z,
        -1.259 - 0.539 * rise,
        -side * 0.384,
        side * (0.613 - 0.264 * rise),
      )
      continue
    }
    const activity = role === 'maker' ? Math.sin(t * 3.24 + 0.87 * k) : Math.sin(t * 1.46 + side)
    const gesture = serving
      ? 0.34 + 0.284 * task + 0.201 * activity
      : talk
        ? 0.41 + 0.334 * activity
        : 0.089 + 0.05 * activity
    const lifting = smooth(0.74, 1, Math.sin(t * 0.71 + id + side * 2.41))
    const reach = serving
      ? task
        ? -0.733 - 0.213 * gesture
        : -0.762 - 0.026 * activity
      : -0.742 - 0.136 * gesture
    set(arm, shoulder.x, shoulder.y, shoulder.z, reach, turn + 0.066 * side, 0.083 * side)
    const elbow = bodyPoint.set(0, -0.307, 0).applyMatrix4(m[arm])
    const rotate = serving
      ? task
        ? -1.872 - 0.22 * gesture
        : -1.768 - 0.394 * lifting
      : -1.793 - 0.569 * gesture * lifting
    const across = turn - side * (0.338 - 0.12 * activity)
    set(arm + 1, elbow.x, elbow.y, elbow.z, rotate, across, 0)
    const wrist = bodyPoint.set(0, -0.26, 0).applyMatrix4(m[arm + 1])
    set(
      arm + 2,
      wrist.x,
      wrist.y,
      wrist.z,
      rotate + (serving && !task ? 0.468 : 0.316),
      across,
      side * 0.414,
    )
  }
}
