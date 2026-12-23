// Isolated material inspector. Uses the compiled game material, real
// movement controller/camera and the decoded height field. No sky pass or
// colour grading here, so atlas and mesh errors are easy to see.
import * as T from 'three'
import { scene, renderer, camera, U, uni, mesh, shader } from '../../../src/render.js'
import { harbour } from '../../../src/harbour.js'
import { anticipate } from '../../../src/render.js'
import { cockpit } from '../../../src/cockpit.js'
import { shoreline } from '../../../src/works/bounds.js'
import { closeCars } from '../../../src/carshare.js'
import { setHeightMap, piers } from '../../../src/land.js'
import { scanArray } from '../../../src/works/scans.js'
import { otherSide } from '../../../src/valley/keel/lookout.js'
import { hullTouch } from '../../../src/valley/keel/waterline.js'
import { waterSurface } from '../../../src/swell.js'
import { launch, sail } from '../../../src/sailing.js'
import { p, move, keys, landAt } from '../../../src/motion.js'
let ships, tank, preview
const errors = []
export async function start(w, h, level = 1, warm = false) {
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
    ['complexion', 'locks', 'printer', 'wardrobe', 'creases', 'spindrift'].map(async (name) => {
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
  if (warm) preview = anticipate()
  ships = harbour(preview?.offer)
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
  drive = null,
  pull = null,
  reduced = false,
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
  if (power || slip || drive) {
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
  if (tank) tank.visible = false
  U.fast.value = reduced
  if (drive) {
    const { seconds = 7, rate = 60, turn = 1.787, gas = 1, brake = 0 } = drive
    p.now = t - seconds
    for (let n = 1; n <= Math.round(seconds * rate); n++) {
      p.now += 1 / rate
      sail(p, 1 / rate, gas, n / rate > seconds - turn ? steer : 0, boost, n / rate > seconds - brake)
    }
    p.yaw += p.heading
    U.eye.value.set(p.x + x, y, p.z + z)
    if (!tank) {
      const g = new T.PlaneGeometry(165, 165, 212, 212)
      tank = mesh(
        g,
        shader(
          waterSurface +
            `
        varying vec2 incline;
        void main(){
          vec2 q=modelMatrix[3].xz+position.xy;
          vec3 v=lakeAt(q,-4.);
          incline=v.xy;
          project(vec3(q.x,v.z,q.y));
        }`,
          `
        varying vec2 incline;
        void main(){
          vec3 n=normalize(vec3(-incline.x,1.,-incline.y));
          float edge=1.-abs(dot(n,normalize(vPos)));
          vec3 c=mix(vec3(.048,.197,.232),vec3(.681,.778,.794),pow(edge,2.96));
          float d=length(vPos),ripple=.23*noise(vPos.xz*2.176)-.11;
          vec3 swell=vec3(incline,0.);
          ${hullTouch}
          finish(lit(c),1.);
        }`,
        ),
      )
      tank.userData.kind = 'tank'
    }
    tank.position.set(p.x, 0, p.z)
    tank.visible = true
  }
  if (pull != null) {
    p.now = t
    p.boat.view = false
    otherSide(p)
    const r = p.boat.outlook
    r.start -= pull * r.span
    r.end -= pull * r.span
  }
  const keep = U.eye.value.clone(),
    rot = camera.quaternion.clone()
  ships(p, t)
  if (outside) {
    U.eye.value.copy(keep)
    camera.quaternion.copy(rot)
  }
  if (drive && outside) {
    const ob = scene.children.find((m) => m.userData.kind === 'skiff')
    U.skiff.value.set(ob.position.x - keep.x, ob.position.z - keep.z, ob.position.y, 1)
  }
  const hidden = []
  for (const thing of scene.children) {
    const label = thing.userData.kind
    if (reduced && thing.userData.reduced) thing.material = thing.userData.reduced
    else if (thing.userData.complete) thing.material = thing.userData.complete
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
    phase: drive && [p.heading, p.x, p.z, p.v, p.boat.spray],
    count: renderer.info.render.triangles,
    draw: renderer.info.render.calls,
    img: renderer.domElement.toDataURL('image/png'),
  }
}
export { draw }
// Force an accurate render-target configuration for the linking test.
// Nothing from the offscreen texture is used by a normal image capture.
export async function approach(fast, warm) {
  const gl = renderer.getContext()
  const setup = new T.Scene()
  setup.add(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial()))
  renderer.render(setup, camera)
  preview?.prepare()
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  let links = 0,
    submitted = 0,
    worst = 0
  const link = gl.linkProgram
  gl.linkProgram = function (...args) {
    links++
    return link.apply(this, args)
  }
  const target = new T.WebGLRenderTarget(128, 72)
  const car = cockpit(preview?.offer)
  const o = shoreline
  const c = closeCars(o.x, o.z + 30).find((item) => item.id === 'intake-visitor')
  const seen = new Set(),
    times = []
  async function handoff() {
    if (!preview) return
    for (let k = 0; k < 32; k++) {
      const a = performance.now(),
        before = links
      const m = preview.submit(fast, true)
      if (renderer.getRenderTarget() !== null) throw Error('Lost target after prelink')
      if (!m) break
      if (seen.has(m) || links - before > 1) throw Error('Repeated program')
      times.push(+(performance.now() - a).toFixed(2))
      worst = Math.max(worst, times.at(-1))
      seen.add(m)
      submitted++
      await new Promise(requestAnimationFrame)
    }
  }
  car({ mode: 'walk', x: c.x + 40, z: c.z, y: c.y + 1.7 })
  await handoff()
  if (submitted) throw Error('Unneeded distant compilation')
  car({ mode: 'walk', x: c.x + 8, z: c.z, y: c.y + 1.7 })
  await handoff()
  const auto = submitted
  p.now = 10
  landAt(98.52, -25837.88, -1.53, -0.22)
  p.now = 10
  U.eye.value.set(98.52, 2.5, -25837.88)
  ships(p, 10)
  await handoff()
  const berth = submitted - auto
  // Check completed programs and their uniform layouts independently
  // before the first wake. This readback belongs only to this test.
  for (const m of seen) {
    const a = renderer.properties.get(m).currentProgram
    if (!gl.getProgramParameter(a.program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(a.program))
    a.getUniforms()
  }
  const early = links
  renderer.setRenderTarget(target)
  // Use the real pedal format for prelink, then the full body, glass and
  // independent glove rig for the traffic pass. Include the driver's sun.
  const hidden = scene.children.filter((m) => m.visible && !m.userData.cabin)
  for (const thing of hidden) thing.visible = false
  const timber = await new T.TextureLoader().loadAsync('/oak_wood_planks.jpg')
  timber.wrapT = timber.wrapS = T.RepeatWrapping
  uni('oak_wood_planks', timber)
  const motorist = {
    mode: 'drive',
    driveCam: 0,
    x: c.x,
    y: c.y + 1.73,
    z: c.z,
    v: 0,
    trip: 32541,
    roll: 0,
    model: 5,
    paint: 13,
    rpm: 740,
    now: 17,
    heading: 3.164,
    yaw: 0,
    pitch: -0.089,
    steer: 0,
  }
  U.eye.value.set(c.x, c.y + 1.73, c.z)
  camera.rotation.set(motorist.pitch, -motorist.heading, 0, 'YXZ')
  U.day.value = 1
  U.sun.value.set(0.3, 0.72, -0.48).normalize()
  U.fast.value = fast
  U.clock.value = 17
  car(motorist, 12, 17, 0, 0, { x: 0, y: 0, z: 0 })
  for (const ob of scene.children)
    if (ob.userData.cabin && ob.visible) ob.material = fast ? ob.userData.reduced : ob.userData.complete
  renderer.render(scene, camera)
  const dash = links - early
  const driver = new Uint8Array(128 * 72 * 4)
  renderer.readRenderTargetPixels(target, 0, 0, 128, 72, driver)
  const view = [...new Uint8Array(await crypto.subtle.digest('SHA-256', driver))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
  for (const thing of hidden) thing.visible = true
  car({ mode: 'walk', x: c.x + 40, z: c.z, y: c.y + 1.7 })
  draw({ angle: [98.52, 2.5, -25837.88], linked: true, reduced: fast })
  const from = links
  draw({ power: 3, linked: true, drive: { seconds: 4 }, t: 12, view: 1, reduced: fast })
  const late = links - from
  const bytes = new Uint8Array(128 * 72 * 4)
  renderer.readRenderTargetPixels(target, 0, 0, 128, 72, bytes)
  renderer.setRenderTarget(null)
  target.dispose()
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
  const err = gl.getError()
  gl.linkProgram = link
  return {
    warm,
    fast,
    err,
    errors,
    early,
    late,
    berth,
    auto,
    links,
    dash,
    view,
    worst,
    times,
    sha,
    pixels: bytes.filter((x) => x > 3).length,
    parallel: renderer.extensions.has('KHR_parallel_shader_compile'),
  }
}
