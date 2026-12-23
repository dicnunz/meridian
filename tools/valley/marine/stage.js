// Isolated material inspector. Uses the compiled game material, real
// movement controller/camera and the decoded height field. No sky pass or
// colour grading here, so atlas and mesh errors are easy to see.
import * as T from 'three'
import { scene, renderer, camera, U, uni } from '../../../src/render.js'
import { harbour } from '../../../src/harbour.js'
import { setHeightMap, piers } from '../../../src/land.js'
import { scanArray } from '../../../src/works/scans.js'
import { launch } from '../../../src/sailing.js'
import { p, move, keys, landAt } from '../../../src/motion.js'
let ships
const errors = []
export async function start(w, h, level = 1) {
  renderer.setSize(w, h)
  renderer.setClearColor(0x406070)
  const body = async (name) => await (await fetch('/' + name)).arrayBuffer()
  const [survey, scan, data] = await Promise.all([
    body('map'),
    scanArray((s) => '/' + s, level),
    body('marine.bin'),
  ])
  setHeightMap(new Uint8Array(survey))
  uni('height', new T.DataTexture(new Uint8Array(survey), 2048, 2048))
  uni('marineScan', scan)
  window.marineData = new Uint8Array(data)
  const loader = new T.TextureLoader()
  await Promise.all(
    ['complexion', 'locks', 'printer', 'wardrobe', 'creases'].map(async (name) => {
      const tx = await loader.loadAsync('/' + name + '.webp')
      tx.wrapS = tx.wrapT = T.RepeatWrapping
      tx.anisotropy = 3
      uni(name, tx)
    }),
  )
  uni('shopLight', new T.Data3DTexture(new Uint8Array(4), 1, 1, 1))
  uni('hallField', new T.Data3DTexture(new Uint8Array(4), 1, 1, 1))
  for (let name of ['bystanders', 'publicLight']) uni(name, new T.DataTexture(new Uint8Array(4), 1, 1))
  uni('shopOrigin', new T.Vector4(0, 0, 0, 0))
  uni('shopSpace', new T.Vector4(1, 1, 1, 0))
  uni('shopAz', new T.Vector4(0, 1, 0, 0))
  ships = harbour()
  renderer.debug.onShaderError = (gl, prog, v, f) => {
    for (const s of [v, f]) {
      const text = gl.getShaderInfoLog(s)
      if (text) {
        const row = Number(text.match(/ERROR: 0:(\d+)/)?.[1] || 0)
        errors.push([
          text,
          gl
            .getShaderSource(s)
            .split('\n')
            .slice(row - 3, row + 3),
        ])
      }
    }
  }
  camera.aspect = w / h
  U.pixels.value.set(w, h)
  U.fast.value = false
  U.closeShadows.value = false
  U.sunProjection ??= { value: new T.Matrix4() }
  U.sunProjection.value.makeTranslation(120, 120, 0)
  U.hasDetail.value = false
}
function draw({
  angle = [95.7, 2.737, -25850],
  target = [95.7, 0.873, -25843],
  fov = 64,
  t = 2.17,
  power = 0,
  view = 0,
  pitch = -0.389,
  yaw = 0,
  emission = 1,
  day = 1,
  sun = [0.5, 0.56, -0.4],
  storm = 0,
  outside = false,
  slip = 0,
  boost = false,
  steer = 0,
  linked = false,
} = {}) {
  const [x, y, z] = angle
  U.sun.value.set(...sun).normalize()
  U.day.value = day
  U.storm.value = storm
  U.stormPulse.value.set(0, 1, 0, 0)
  U.clock.value = t
  U.eye.value.set(x, y, z)
  camera.fov = fov
  camera.updateProjectionMatrix()
  camera.position.set(0, 0, 0)
  camera.lookAt(target[0] - x, target[1] - y, target[2] - z)
  landAt(98.71, -25841.97, -Math.PI / 2, -0.44)
  Object.assign(p, { now: t, x, y, z, storm, rainLevel: storm, v: 0, wet: false, weatherCode: storm * 4 })
  if (power || slip) {
    landAt(98.534, -25841.926, -Math.PI / 2, -0.48)
    p.now = t
    launch(p)
    if (!slip) p.slip = null
    p.boat.view = !!view
    p.pitch = pitch
    p.yaw = yaw
    p.bob = 0
    p.v = power
    p.boat.steer = steer
    p.boat.throttle = power > 1 ? 0.869 : 0
    if (slip) {
      p.slip.time = t - p.slip.span * slip
    }
  }
  const keep = U.eye.value.clone(),
    rot = camera.quaternion.clone()
  ships(p, t)
  if (outside) {
    U.eye.value.copy(keep)
    camera.quaternion.copy(rot)
  }
  const hidden = []
  for (const thing of scene.children) {
    const label = thing.userData.kind
    if (!thing.visible) continue
    if (
      (!outside && thing.userData.shadowOnly) ||
      !label ||
      label === 'sailing' ||
      label === 'waterline' ||
      (!linked &&
        !label.startsWith('marine-') &&
        label !== 'skiff' &&
        label !== 'slip-lines' &&
        label !== 'harbour')
    ) {
      hidden.push(thing)
      thing.visible = false
    }
  }
  renderer.render(scene, camera)
  for (let thing of hidden) thing.visible = true
  const gl = renderer.getContext()
  const err = gl.getError()
  let diagnostics
  if (err)
    diagnostics = renderer.info.programs.map(({ program }) => {
      const inputs = []
      for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
        const { name, type } = gl.getActiveUniform(program, i)
        if ([35678, 35679, 35680, 36289].includes(type))
          inputs.push([name, type, gl.getUniform(program, gl.getUniformLocation(program, name)), !!U[name]])
      }
      return inputs
    })
  return {
    err,
    diagnostics,
    errors,
    eye: U.eye.value.toArray(),
    count: renderer.info.render.triangles,
    draw: renderer.info.render.calls,
    img: renderer.domElement.toDataURL('image/png'),
  }
}
export { draw }
