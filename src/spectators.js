import * as T from 'three'
import { park, tiers, rowRise, bank, rowDepth, localSeat, sectionAt } from './ballpark.js'
import { articulated, jointObject } from './residents.js'
import { citizen } from './figure.js'
import { U, camera } from './render.js'
import { hash, clamp, smooth, mix } from './land.js'
const spin = new T.Euler(),
  where = new T.Vector3()
function sit(r, id, t, face, cheer) {
  const f = id * 3.673 + t
  const sway = 0.014 * Math.sin(f * 0.721)
  const hip = 0.497 + 0.002 * Math.sin(t * 1.971)
  const leaning = 0.156 + 0.092 * Math.sin(f * 0.528) - 0.178 * cheer
  const set = (i, x, y, z, pitch = 0, yaw = 0, roll = 0) => {
    r[i].makeRotationFromEuler(spin.set(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z)
  }
  set(0, 0, hip, 0.014, leaning, 0, sway)
  set(1, 0, hip, 0.021, 0.166)
  where.set(0, 0.559, 0.019).applyMatrix4(r[0])
  set(2, where.x, where.y, where.z, -leaning * 0.47 - 0.21 * cheer + 0.078 * Math.sin(f * 0.91), face, sway)
  for (let k = 0; k < 2; k++) {
    const s = k ? 1 : -1
    const leg = 3 + 3 * k
    set(leg, 0.098 * s, hip, 0.037, -1.55, 0.081 * s, 0)
    where.set(0, -0.437, 0).applyMatrix4(r[leg])
    set(leg + 1, where.x, where.y, where.z, -0.129 + 0.118 * s, 0.02 * s)
    where.set(0, -0.412, 0).applyMatrix4(r[leg + 1])
    set(leg + 2, where.x, 0.087, where.z, 0, s * 0.18)
    const arm = 9 + 3 * k
    where.set(0.198 * s, 0.433, 0.008).applyMatrix4(r[0])
    const lift = cheer * (0.971 + 0.029 * Math.cos(t * 8 + s))
    set(arm, where.x, where.y, where.z, -0.345 - 1.714 * lift, 0, s * (0.139 + 0.192 * lift))
    where.set(0, -0.303, 0).applyMatrix4(r[arm])
    const angle = -1.256 - 1.471 * lift + 0.181 * Math.sin(f * 0.609 + s)
    const turn = -s * (0.256 + 0.361 * lift)
    set(arm + 1, where.x, where.y, where.z, angle, turn, s * lift * 0.205)
    where.set(0, -0.259, 0).applyMatrix4(r[arm + 1])
    set(arm + 2, where.x, where.y, where.z, angle - 0.13, turn, s * 0.072)
  }
}
function occupied() {
  const result = []
  for (let [k, s] of tiers.entries()) {
    let width = s.width,
      count = Math.ceil(width / 8.2),
      w = width / count
    for (let j = 0; j < count; j++) {
      const bunches = k < 3 ? 2 : 1
      for (let group = 0; group < bunches; group++) {
        const row = Math.floor(s.rows * ((group + 0.14 + 0.724 * hash(j, k, 1080 + group)) / bunches))
        const friends = 2 + Math.floor(3 * hash(k, j + group, 566))
        const centre = -width * 0.5 + w * (j + 0.5) + (hash(k + j, group, 798) - 0.5) * (w * 0.5 - 0.36)
        for (let i = 0; i < friends; i++) {
          let q = centre + 0.642 * (i - (friends - 1) * 0.5)
          // Reserve the centre aisle above home plate for the player.
          if (k === 0 && Math.abs(q) < 1.811 && row >= 5) continue
          const [u, v] = localSeat(s, q, rowDepth * row + 0.706)
          const seed = result.length + 1
          result.push({
            x: park.x + u,
            y: park.y + bank + row * rowRise,
            z: park.z + v,
            id: Math.floor(24 * hash(k, i + 57 * seed, 453)),
            angle: s.angle,
            seed,
          })
        }
      }
    }
  }
  return result
}
export function audience() {
  const people = occupied(),
    pool = [],
    models = new Map(),
    m = articulated()
  let index = 0
  return (p, t) => {
    while (index > 0) pool[--index].visible = false
    if (Math.hypot(p.x - park.x, p.y - park.y, p.z - park.z) > 164) return
    const fast = U.fast.value
    const ball = p.derby?.hit && p.derby.ball
    const finished = p.derby?.stage === 'result'
    const applause =
      finished && p.derby.hit?.fair
        ? smooth(0.019, 0.31, p.derby.last) * (1 - smooth(1.526, 1.88, p.derby.last))
        : 0
    for (let a of people) {
      let dx = p.x - a.x,
        dz = p.z - a.z
      let d = Math.hypot(dx, dz, p.y - a.y - 1)
      if (d < 0.394 || d > (fast ? 56 : 137)) continue
      if (d > 5) {
        const dir = where.set(-dx, a.y + 1.1 - p.y, -dz).project(camera)
        if (dir.z > 1 || Math.abs(dir.x) > 1 + 2.02 / d || Math.abs(dir.y) > 1 + 3.28 / d) continue
      }
      const level = d < (fast ? 3.7 : 9) ? 2 : d < (fast ? 8 : 20) ? 1 : 0
      const key = level * 100 + a.id
      if (!models.has(key)) models.set(key, citizen(a.id, level))
      let g = models.get(key)
      const o = pool[index] || (pool[index] = jointObject(g, m, 'spectator'))
      index++
      o.visible = true
      o.geometry = g
      o.position.set(a.x, a.y, a.z)
      o.rotation.y = a.angle
      const size = 0.927 + 0.11 * hash(a.id, 38)
      o.scale.set(0.921 * size, size, size)
      const toward = ball
        ? Math.atan2(park.x + ball.x - a.x, park.z + ball.z - a.z)
        : Math.atan2(park.x - a.x, park.z + 11 - a.z)
      let yaw = clamp(toward - a.angle, -0.83, 0.83) + 0.168 * Math.sin(t * 0.693 + a.seed)
      if (d < 3.8)
        yaw = mix(yaw, clamp(Math.atan2(dx, dz) - a.angle, -0.833, 0.833), 1 - smooth(0.8, 3.8, d))
      const cheer = hash(a.seed, 139) > 0.26 ? applause : 0
      sit(o.userData.joints, a.seed, t, yaw, cheer)
    }
  }
}
