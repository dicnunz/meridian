import { Vector3, Vector4, Sphere } from 'three'
import { U, uni, shader } from '../../render.js'
import { piece } from '../piece.js'
import { dawn } from './design.js'
import { pool, valve } from './grove.js'
import { poolParts, sheen } from './aquatic.js'
import { liquid, poolPigment, sheetLight } from './waterlight.js'
import { crest, feeder, settingAngle, swim, shoalSize } from './reeds.js'
import { poolEdge, regulator, hopper, wheel, lilies } from './porcelain.js'
import { bell } from '../../bell/survey.js'
export function springs(install) {
  const h = dawn.top
  const place = [pool.x, h, pool.z]
  install(poolEdge, place, 'basin', 112, 58)
  install(lilies, place, 'lilies', 26, 11)
  install(regulator, [valve[0], h, valve[1], -Math.PI * 0.5], 'valve', 64, 29)
  install(hopper, [feeder[0], h, feeder[1], Math.PI * 0.5], 'hopper', 56, 23)
  const actuate = install(wheel, [valve[0], h + 0.986, valve[1]], 'crank', 49, 21, true)
  const fish = Array.from({ length: shoalSize }, () => new Vector4())
  const heights = new Float32Array(9)
  uni('shoal', fish)
  uni('springTune', heights)
  uni('feedTime', 100)
  const material = shader(liquid, poolPigment)
  const glaze = shader(liquid, sheetLight, { transparent: true, depthWrite: false, forceSinglePass: true })
  const flags = { live: true, cast: false, full: 66, quick: 34 }
  const build = (near) => {
    const g = poolParts(near).build()
    g.boundingSphere = new Sphere(new Vector3(0, 1.302, 0), 5.655)
    return piece(g, material, place, { ...flags, name: near ? 'dawn-koi' : 'dawn-pool' })
  }
  const close = build(true),
    far = build(false)
  piece(sheen(), glaze, place, { ...flags, name: 'dawn-sheen', order: 5 })
  return function pressure(p, t) {
    const dx = U.eye.value.x - bell.x - pool.x,
      dz = U.eye.value.z - bell.z - pool.z
    const dy = U.eye.value.y - h
    const d2 = dx * dx + dz * dz + dy * dy
    if (d2 > 85 * 85) return
    const near = d2 < (U.fast.value ? 11 * 11 : 23 * 23)
    if (near !== close.visible || far.visible === near) {
      close.visible = near
      far.visible = !near
    }
    for (let i = 0; i < 9; i++) heights[i] = crest(p, t, i)
    actuate(valve[0], h + 0.986, valve[1], settingAngle(p, t))
    const age = t - (p.scattered ?? -970)
    U.feedTime.value = age
    if (near) for (let i = 0; i < shoalSize; i++) fish[i].set(...swim(i, t, age))
  }
}
