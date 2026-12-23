// A camera attached to each reflector. The torch uses one square
// projection. A dipped pair share an atlas, with the brighter lobe
// stepped up on the verge side for right-hand traffic.
import * as T from 'three'
import { optics } from '../motors/platform.js'
import { powered } from '../motors/dent.js'
import { chassis } from '../powertrain.js'
const { sin, cos, max, min } = Math
const clipStart = 0.183,
  lampStart = .041,
  clipEnd = 107
const worldRadius = 15000
const up = new T.Vector3(0, 1, 0)
const right = new T.Vector3()
const vertical = new T.Vector3()
const forward = new T.Vector3()
const origin = new T.Vector3()

function setFrame(frame, roll) {
  right.crossVectors(forward, up).normalize()
  if (roll) right.applyAxisAngle(forward, -roll)
  vertical.crossVectors(right, forward)
  frame.set(
    right.x,
    right.y,
    right.z,
    -right.dot(origin),
    vertical.x,
    vertical.y,
    vertical.z,
    -vertical.dot(origin),
    forward.x,
    forward.y,
    forward.z,
    -forward.dot(origin),
    0,
    0,
    0,
    1,
  )
}
export function projectLights(U, p, grade) {
  const out = U.lampPower.value
  const shape = U.lampShape.value
  const frame = U.lampFrame.value
  out.set(0, 0, 0, 0)
  shape.set(0, 0, 0, 0)
  U.lampTail.value.set(0, 0, 0)
  const tractor = p.mode === 'tractor'
  if (p.mode === 'walk' && U.torch.value.w > 0) {
    forward.copy(U.torchRay.value).normalize()
    origin.copy(U.torch.value)
    setFrame(frame, 0)
    out.set(U.torch.value.w, 0, 0, 1)
    shape.set(1.363, 1.363, 0, 0)
    return
  }
  if (!tractor && (p.mode !== 'drive' || p.cruise?.passenger)) return
  const light = min(1, max(0, (0.806 - U.day.value + 0.118 * U.storm.value) / 0.647))
  const gain = light * light * (3 - 2 * light)
  if (gain < 0.002) return
  const [width, height, length] = tractor ? [0.527, 1.61, 1.102] : optics[p.model]
  const left = tractor || powered(p.dents, width, length)
  const rightOn = tractor || powered(p.dents, -width, length)
  let l = 0,
    r = 0
  if (!tractor) {
    const [, , , track, lampH, lampZ] = optics[p.model]
    U.lampTail.value.set(track, lampH - height, lampZ - length)
    const level = gain * (p.braking ? 1 : 0.297)
    if (powered(p.dents, track, lampZ)) l = level
    if (powered(p.dents, -track, lampZ)) r = level
  }
  if (!left && !rightOn && !l && !r) return
  const pose = tractor ? null : p.dynamics
  const pitch = grade + 0.757 * (pose?.bodyPitch || 0)
  const roll = pose?.bodyLean || 0
  const eye = U.eye.value
  const fromX = p.x + sin(p.heading) * length * cos(pitch)
  const fromY =
    p.y -
    (tractor ? 2.28 : 1.51 + chassis[p.model][5]) +
    height +
    length * sin(pitch) +
    (pose?.heaveLoad || 0)
  const fromZ = p.z - cos(p.heading) * length * cos(pitch)
  const rad = worldRadius - fromY
  const a = (fromX - eye.x) / worldRadius
  origin.set(rad * sin(a), fromY - eye.y + 2 * rad * sin(a * 0.5) ** 2, fromZ - eye.z)
  forward.set(sin(p.heading) * cos(pitch), sin(pitch), -cos(p.heading) * cos(pitch))
  setFrame(frame, roll)
  out.set(left ? gain : 0, rightOn ? gain : 0, width, 0)
  shape.set(1.127, 2.171, l, r)
}
export function matrixForLight(frame, shape, shift, target, near=clipStart, depth=null) {
  const q = (clipEnd + near) / (clipEnd - near)
  const b = (-2 * near * clipEnd) / (clipEnd - near)
  depth?.set(q,b)
  return target
    .set(shape.x, 0, 0, -shift * shape.x, 0, shape.y, 0, 0, 0, 0, q, b, 0, 0, 1, 0)
    .multiply(frame)
}
export function lampUniforms() {
  return {
    lampTail: { value: new T.Vector3() },
    lampFrame: { value: new T.Matrix4() },
    lampView: { value: new T.Matrix4() },
    lampPower: { value: new T.Vector4(0, 0, 0, 0) },
    lampShape: { value: new T.Vector4(0, 0, 0, 0) },
    lampCast: { value: false },
    lampDepth: {
      value: new T.Vector2(
        (clipEnd + clipStart) / (clipEnd - clipStart),
        (-2 * clipStart * clipEnd) / (clipEnd - clipStart),
      ),
    },
    lampMap: { value: new T.Vector4(0, 0, 0, 0) },
    pierce: { value: true },
  }
}
function target(w, h) {
  const depth = new T.DepthTexture(w, h, T.UnsignedIntType)
  depth.name = 'Reflector occlusion'
  return new T.WebGLRenderTarget(w, h, { format: T.RedFormat, depthTexture: depth, stencilBuffer: false })
}
const rasterLayer = 6
export function reflectors(renderer, scene, camera, U, instanced) {
  const volume = new T.Frustum()
  const sphere = new T.Sphere()
  const saved = [],
    originals = [],
    ranges = []
  const stats = { frames: 0, lights: 0, receivers: 0, batches: 0, triangles: 0, roll: 0 }
  let full, compact, spot
  function supports(ob, eye) {
    const data = ob.userData
    if (data.cabin || data.noCast || data.load || data.lampCaster === false) return false
    if (!data.lampCaster && (!ob.visible || !ob.layers.isEnabled(0))) return false
    const base = data.complete
    if (!base?.caster && !base?.userData.lightClip) return false
    if (base.transparent || base.depthWrite === false) return false
    if (data.lampCaster) {
      const { start, count } = ob.geometry.drawRange
      if (!data.lampCaster(eye, volume)) {
        ob.geometry.setDrawRange(start, count)
        return false
      }
      ranges.push(ob, start, count, ob.visible)
      ob.visible = true
      return true
    }
    if (
      data.rigidRadius ||
      data.cast ||
      data.fixedShade ||
      ob.layers.isEnabled(1) ||
      (ob.geometry?.isInstancedBufferGeometry && base.caster)
    ) {
      const bound = ob.geometry.boundingSphere
      const r = data.rigidRadius
      if (!r && (!bound || ob.geometry.isInstancedBufferGeometry)) return true
      const source = r ? ob.position : bound.center
      const a = (source.x - eye.x) / worldRadius
      sphere.center.set(
        (worldRadius - source.y) * sin(a),
        source.y - eye.y + 2 * (worldRadius - source.y) * sin(a * 0.5) ** 2,
        source.z - eye.z,
      )
      sphere.radius = (r || bound.radius) + 0.4
      return volume.intersectsSphere(sphere)
    }
    return false
  }
  // Use the existing silhouette shaders and the existing close-shadow
  // sampler. Never sample a target while drawing into it. The headlight
  // pass gets its own frustum and restores every layer and instance list.
  function draw(fast) {
    const out = U.lampPower.value,
      shape = U.lampShape.value
    const map = U.lampMap.value
    map.set(0, 0, 0, 0)
    if (out.x + out.y <= 0 || !U.pierce.value) return null
    const hand = out.w > 0.5
    const double = !hand && !fast
    const count = double ? 2 : 1
    const rt = hand
      ? (spot ??= target(928, 928))
      : double
        ? (full ??= target(2048, 576))
        : (compact ??= target(768, 384))
    const ww = rt.width / count
    const hh = rt.height
    const prior = renderer.getRenderTarget()
    const keep = camera.layers.mask
    const previous = { cast: U.casting.value, shade: U.shade.value, detail: U.detailShade.value }
    U.shade.value = U.detailShade.value = null
    U.lampCast.value = U.casting.value = true
    camera.layers.set(rasterLayer)
    stats.batches = stats.triangles = 0
    stats.frames++
    stats.receivers = 0
    const centre = out.x > 0 && out.y > 0 ? 0 : out.x > 0 ? -out.z : out.z
    try {
      for (let i = 0; i < count; i++) {
        if (double && !(i === 0 ? out.x : out.y)) continue
        const offset = double ? (2 * i - 1) * out.z : centre
        matrixForLight(U.lampFrame.value, shape, offset, U.lampView.value, hand?lampStart:clipStart, U.lampDepth.value)
        volume.setFromProjectionMatrix(U.lampView.value)
        const eye = U.eye.value
        for (const ob of scene.children) {
          if (!supports(ob, eye)) continue
          saved.push(ob)
          originals.push(ob.material)
          ob.layers.enable(rasterLayer)
          const base = ob.userData.complete
          ob.material = base.caster || base
        }
        stats.receivers += saved.length
        stats.lights++
        rt.viewport.set(ww * i, 0, ww, hh)
        rt.scissor.set(ww * i, 0, ww, hh)
        rt.scissorTest = true
        renderer.setRenderTarget(rt)
        if (U.instanceCull.value) instanced.select(volume, eye, rasterLayer)
        const calls = renderer.info.autoReset ? 0 : renderer.info.render.calls
        const tris = renderer.info.autoReset ? 0 : renderer.info.render.triangles
        renderer.render(scene, camera)
        stats.batches += renderer.info.render.calls - calls
        stats.triangles += renderer.info.render.triangles - tris
        restore()
      }
    } finally {
      restore()
      camera.layers.mask = keep
      U.casting.value = previous.cast
      U.lampCast.value = false
      U.shade.value = previous.shade
      U.detailShade.value = previous.detail
      renderer.setRenderTarget(prior)
    }
    map.set(ww, hh, count, centre)
    return rt.depthTexture
  }
  function restore() {
    if (!saved.length) return
    instanced.restore()
    for (let i = 0; i < saved.length; i++) {
      const ob = saved[i]
      ob.material = originals[i]
      ob.layers.disable(rasterLayer)
    }
    for (let i = 0; i < ranges.length; i += 4) {
      const o = ranges[i]
      o.geometry.setDrawRange(ranges[i + 1], ranges[i + 2])
      o.visible = ranges[i + 3]
    }
    ranges.length = saved.length = originals.length = 0
  }
  return { volume, stats, draw }
}
