import {
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  DynamicDrawUsage,
  Quaternion,
  Euler,
} from 'three'
import { bell } from './survey.js'
import { handwork } from './handwork.js'

const limit = 38
const banks = new Map()
export function registerProp(key, source) {
  const geometry = new InstancedBufferGeometry()
  for (const [name, a] of Object.entries(source.attributes)) geometry.setAttribute(name, a)
  geometry.setIndex(source.index)
  const channel = () =>
    new InstancedBufferAttribute(new Float32Array(limit * 4), 4).setUsage(DynamicDrawUsage)
  const at = channel(),
    turn = channel()
  const measure = key === 'satchel' ? channel() : null
  if (measure) geometry.setAttribute('packFit', measure)
  geometry.setAttribute('fit', at)
  geometry.setAttribute('orientation', turn)
  geometry.instanceCount = 0
  banks.set(key, { geometry, at, turn, measure, n: 0 })
  return geometry
}
const angles = new Euler(),
  rot = new Quaternion(),
  prop = {}
export function equip(person, key, t, pace, wait, seat, staff, eye, fast) {
  if (!person || !key || person.userData.weatherGear) return
  let { x, y, z } = person.position
  const d = (x - eye.x) ** 2 + (z - eye.z) ** 2 + (y + 1.37 - eye.y) ** 2
  if (d > (fast ? 18 * 18 : 38 * 38)) return
  const bank = banks.get(key)
  if (!bank || bank.n >= limit) return
  let { at, turn } = bank
  const j = person.userData.joints
  handwork(prop, key, j, person.scale.x, person.scale.y, t, pace, wait, seat, staff)
  const a = person.rotation.y,
    c = Math.cos(a),
    s = Math.sin(a)
  const n = bank.n++
  if (bank.measure) {
    const [height, front, back] = person.userData.shoulders || [0.49, 0.116, 0.093]
    bank.measure.setXYZW(
      n,
      person.scale.x,
      (person.scale.y * (height - 0.005)) / 0.51,
      front - 0.132,
      0.108 - back,
    )
  }
  at.setXYZW(
    n,
    x - bell.x + prop.x * c + prop.z * s,
    y - bell.top + prop.y,
    z - bell.z - prop.x * s + prop.z * c,
    a,
  )
  rot.setFromEuler(angles.set(prop.pitch, prop.yaw, prop.roll, 'YXZ'))
  turn.setXYZW(n, rot.x, rot.y, rot.z, rot.w)
}
export function packBags() {
  for (const bank of banks.values()) {
    bank.geometry.instanceCount = bank.n
    if (bank.n) bank.at.needsUpdate = bank.turn.needsUpdate = true
    if (bank.n && bank.measure) bank.measure.needsUpdate = true
    bank.n = 0
  }
}
export function passengerItem(route, id) {
  const k = (id * 7 + route * 41) % 13
  if (route === 4 || route === 6)
    return k < 6 ? (route === 4 ? 'provisions' : 'drink') : k === 12 ? 'device' : null
  if (route === 5 || route === 12) return k < 3 ? 'provisions' : k < 7 ? 'device' : null
  if (route === 3 || route === 2 || route === 8)
    return k < 4 ? 'luggage' : k < 6 ? 'satchel' : k === 7 ? 'device' : null
  return k === 2
    ? 'drink'
    : k === 5 || k === 6
      ? 'satchel'
      : k === 9
        ? 'luggage'
        : k === 10
          ? 'device'
          : null
}
