import { vertex, fragment } from './valley/fauna/calico.js'
import * as T from 'three'
import { bovine } from './cattle.js'
import { poseBovine } from './gait.js'
import { jointObject } from './residents.js'
import { pastureOrigin, range, grazers, sampleGrazer, livestock } from './range.js'
import { X, Z, ground, shift } from './land.js'
import { U, uni, shader } from './render.js'
function material() {
  uni('hideInfo', new T.Vector2())
  return shader(vertex, fragment, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
}
export function stock() {
  uni('enclosure', new T.Vector2(1e6, 1e6))
  uni(
    'beasts',
    Array.from({ length: 4 }, () => new T.Vector4(1e6, 1e6, 0, 0)),
  )
  const mat = material()
  const geometries = [0, 1, 2].map(bovine)
  const herd = grazers.map(() => {
    const o = jointObject(geometries[0], mat, 'cattle')
    for (let k = 0; k < 4; k++) o.userData.joints.push(new T.Matrix4())
    const rig = o.onBeforeRender
    const paint = new T.Vector2()
    o.onBeforeRender = (...args) => {
      rig(...args)
      U.hideInfo.value = paint
    }
    o.visible = false
    return { o, paint }
  })
  return (p, t, fast) => {
    livestock.length = 0
    p.stock = null
    U.enclosure.value.set(1e6, 1e6)
    for (let { o } of herd) o.visible = false
    const i = Math.round((p.x - shift(p.z)) / X),
      j = Math.round((p.z + 180) / Z)
    const far = fast ? 81 : 246
    const dz = p.z - Z * j + 180
    if (Math.abs(dz) > far + 54 || p.y > far + 263 || Math.abs(i * X - p.x) > far + 462 || !range(i, j))
      return
    U.enclosure.value.set(pastureOrigin(i, j), j * Z - 180)
    for (const v of U.beasts.value) v.set(1e6, 1e6, 0, 0)
    let nearest = 71,
      shadow = 0
    for (let k = 0; k < herd.length; k++) {
      const a = sampleGrazer(i, j, k, t)
      const { o, paint } = herd[k]
      a.y = ground(a.x, a.z)
      const distance = Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z)
      if (distance > far) continue
      if (distance < nearest) {
        nearest = distance
        p.stock = { x: a.x - p.x, z: a.z - p.z, distance, seed: a.seed }
      }
      if (distance < 14) livestock.push(a)
      if (distance < 19 && shadow < 4)
        U.beasts.value[shadow++].set(a.x, a.z, Math.sin(a.yaw) / a.size, Math.cos(a.yaw) / a.size)
      const level = fast ? (distance < 10 ? 1 : 0) : distance < 13 ? 2 : distance < 48 ? 1 : 0
      o.visible = true
      o.geometry = geometries[level]
      o.position.set(a.x, a.y, a.z)
      o.rotation.y = a.yaw
      o.scale.setScalar(a.size)
      paint.set(a.seed, a.coat)
      poseBovine(o.userData.joints, p, a, t)
    }
  }
}
