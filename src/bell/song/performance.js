import { DynamicDrawUsage, Vector3 } from 'three'
import { poseJoint } from '../../hiking.js'
import { solve } from '../../joints.js'
import { bell } from '../survey.js'
import { smooth } from '../../land.js'
import { leads } from '../market/library.js'
import { bench } from './venue.js'
import { concert, wrist, touchKeys } from './score.js'

export function mechanisms(g, marks) {
  const attr = g.attributes.position
  attr.setUsage(DynamicDrawUsage)
  const rest = attr.array.slice(),
    levels = new Float32Array(96),
    old = levels.slice()
  return (p, t) => {
    if (Math.abs(p.x - bell.x + 8) > 52 || Math.abs(p.z - bell.z + 3) > 52 || p.y > bell.top + 52) return
    touchKeys(t, levels)
    let moving = false
    for (let [i, a, b] of marks) {
      const d = levels[i]
      if (d === old[i]) continue
      old[i] = d
      moving = true
      const offset = i < 88 ? -0.0103 * d : d * (0.009 - 0.012 * d)
      for (let k = a * 3 + 1; k < b * 3; k += 3) attr.array[k] = rest[k] + offset
    }
    if (moving) attr.needsUpdate = true
  }
}
const tip = new Vector3(),
  pole = new Vector3(),
  target = new Vector3()
export function perform(m, w, h, t, toward = 0) {
  // The piano opens south. Map the advancing finger back along the
  // bench, then solve to the player in the local frame of the torso.
  const { song, position } = concert(t)
  const active = 1 - smooth(song.end, song.end + 1.128, position)
  const left = wrist(song, position, 0),
    right = wrist(song, position, 1)
  const shift = -(left.x + right.x) * 0.186
  const hip = 0.499 / h + 0.091,
    beat = Math.sin((position * song.tempo * Math.PI) / 30)
  poseJoint(m, 0, shift, hip, 0.011, 0.187 + 0.044 * beat, 0.151 * shift, -0.143 * shift)
  poseJoint(m, 1, 0, hip, 0)
  tip.set(0, 0.552, 0.024).applyMatrix4(m[0])
  poseJoint(
    m,
    2,
    tip.x,
    tip.y,
    tip.z,
    0.317 + 0.041 * beat - 0.212 * (1 - active),
    -0.221 * (right.x + left.x) + 0.054 * Math.sin(t * 0.831) + toward,
    0.047 * Math.cos(t * 0.773),
  )
  for (let side of [0, 1]) {
    const k = 1 - 2 * side,
      j = side ? 9 : 12,
      note = side ? right : left
    const shoulder = tip.set(k * 0.184, 0.434, 0.006).applyMatrix4(m[0])
    const x = -note.x / w
    // Right and left hands do not cross even on the two inner voices.
    const bend = x - k * 0.49 * Math.max(0, 0.127 + left.x - right.x)
    const lift = note.lift
    target.set(
      bend + 0.021 * k,
      (0.786 + lift + note.black * 0.028 + 0.063 * (1 - active)) / h,
      (0.376 + 0.033 * note.black + 0.011 * Math.cos(position * 3.851 + side)) / w,
    )
    const reach = solve(m, j, 0.303, 0.259, shoulder, target, pole.set(k * 0.37, -1, -0.13))
    // Fingers run along local negative Y towards the keys.
    poseJoint(m, j + 2, reach.x, reach.y, reach.z, 0, -k * Math.PI * 0.5 - 0.126 * k, k * 1.318)
  }
}
export function pianoPlayer(p, t, people) {
  const [x, y, z, theta] = bench
  const u = bell.x + x,
    v = bell.z + z
  if (Math.abs(p.x - u) > 98 || Math.abs(p.z - v) > 98 || Math.abs(p.y - bell.top) > 66) return
  const person = people.place(p, u, v, t, 17, theta, 0, {
    base: bell.top + y,
    shop: 413099,
    role: 'pianist',
    alias: 'Inés',
    local: [leads.book, 'I keep a copy of Etta’s songs on my piano. Mara has another at Mariner Books.'],
    aboard: 'bench',
    indoors: true,
  })
  if (person) perform(person.userData.joints, person.scale.x, person.scale.y, t)
}
