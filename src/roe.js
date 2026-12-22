import { vertex, fragment } from './valley/fauna/hart.js'
import * as T from 'three'
import { deerManager } from './deerLife.js'
import { poseDeer } from './deerGait.js'
import { deerModel } from './doe.js'
import { articular, deerType } from './deerBones.js'
import { jointObject } from './residents.js'
import { U, uni, shader } from './render.js'

function coat() {
  return shader(vertex, fragment, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
}

export function woodlandDeer() {
  const manage = deerManager(),
    mat = coat(),
    pool = []
  const geometry = [[], [], []]
  const pads = Array.from({ length: 4 }, () => new T.Vector4())
  uni('fawns', pads)
  uni('deerCount', 0)
  let count = 0
  const footprints = []
  const nearby = {}
  function draw(a, d, h, p, t, fast) {
    const level = fast ? (d < 14 ? 1 : 0) : d < 22 ? 2 : d < 68 ? 1 : 0
    const g = (geometry[a.type][level] ??= deerModel(a.type, level))
    let obj = pool[count]
    if (!obj) {
      obj = pool[count] = jointObject(g, mat, 'deer')
      obj.userData.joints = Array.from({ length: articular }, () => new T.Matrix4())
      obj.userData.rigidRadius = 2.64
    }
    obj.geometry = g
    obj.visible = true
    obj.position.set(a.x, a.y, a.z)
    obj.rotation.y = a.yaw
    obj.scale.setScalar(a.size)
    const data = obj.userData
    data.variation.set(a.seed, a.type, a.alarm, a.speed)
    data.animal = deerType(a.type)
    data.glade = h.q.i
    data.feed = poseDeer(data.joints, a, t)
    count++
    if (d < nearby.distance) {
      nearby.distance = d
      nearby.x = a.x - p.x
      nearby.z = a.z - p.z
      nearby.type = a.type
      nearby.phase = a.phase
      nearby.speed = a.speed
      nearby.size = a.size
      nearby.seed = a.seed
      nearby.alarm = a.alarm
      nearby.signal = h.signal
      nearby.number = h.q.i
      nearby.last = h.previous
    }
    if (d < 26 && footprints.length < pads.length) {
      pads[footprints.length].set(a.x, a.z, Math.sin(a.yaw) / a.size, Math.cos(a.yaw) / a.size)
      footprints.push(a)
    }
  }
  return (p, t, fast) => {
    count = 0
    footprints.length = 0
    nearby.distance = 43
    manage(p, t, fast ? 87 : 162, (a, d, h) => draw(a, d, h, p, t, fast))
    U.deerCount.value = footprints.length
    for (let i = count; i < pool.length; i++) pool[i].visible = false
    p.deer = nearby.distance < 43 ? nearby : null
  }
}
