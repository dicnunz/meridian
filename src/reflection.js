import * as T from 'three'
import { R } from './land.js'

// Only visible paint can use a local six-face reflection. All shaded objects
// are camera relative on the cylinder. Match the main view's rigid bounds,
// including the arc across the wrap and a small lead as a car enters frame.
export function reflectionTarget() {
  const planes = new T.Frustum(),
    vp = new T.Matrix4(),
    shape = new T.Sphere()
  return (eye, cam, objects) => {
    let found = null,
      best = 18 ** 2,
      prepared = false
    for (const ob of objects) {
      const meta = ob.userData
      if (!ob.visible || meta.kind !== 'motor' || !meta.wheels) continue
      const pos = ob.position
      const distance = pos.distanceToSquared(eye)
      if (distance >= best) continue
      if (!prepared) {
        cam.updateMatrixWorld()
        planes.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
        prepared = true
      }
      const a = (pos.x - eye.x) / R,
        arc = R - pos.y
      shape.center.set(arc * Math.sin(a), pos.y - eye.y + arc * (1 - Math.cos(a)), pos.z - eye.z)
      shape.radius = (meta.rigidRadius || 3.3) + 0.39
      if (!planes.intersectsSphere(shape)) continue
      found = ob
      best = distance
    }
    return found
  }
}

// Face convention for textureCube in WebGL. The camera projection stays
// right-handed. Each camera looks out from the height of the windscreen.
const directions = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]
const up = [
  [0, -1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
  [0, -1, 0],
  [0, -1, 0],
]
export function streetReflections(U, cam, world, renderer, visibility) {
  const around = (U.around = { value: new T.Vector4(0, 0, 0, 0) })
  const cube = (U.streetCube = { value: null })
  // Keep the finished texture until all six faces at a single point have
  // been replaced. Rendering only one per frame limits spikes at a stop.
  function allocate() {
    return new T.WebGLCubeRenderTarget(192, {
      minFilter: T.LinearMipmapLinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: true,
    })
  }
  const origin = new T.Vector3(),
    writing = new T.Vector3(),
    target = new T.Vector3()
  const eyeSave = new T.Vector3(),
    upSave = new T.Vector3(),
    qSave = new T.Quaternion()
  const hidden = []
  const select = reflectionTarget()
  let incoming = null,
    ready = null,
    face = 0,
    stamp = -1e7,
    since = -1e7
  let hour = 0,
    wet = 0,
    sun = 0
  function snapshot() {
    const eye = U.eye.value
    const object = world.children
    const oldAspect = cam.aspect,
      oldFov = cam.fov,
      oldZoom = cam.zoom
    eyeSave.copy(eye)
    qSave.copy(cam.quaternion)
    upSave.copy(cam.up)
    eye.copy(writing)
    cam.aspect = 1
    cam.fov = 90
    cam.zoom = 1
    cam.up.fromArray(up[face])
    cam.lookAt(...directions[face])
    cam.updateProjectionMatrix()
    U.fast.value = true
    visibility(true)
    for (const ob of object) {
      if (!ob.visible) continue
      const u = ob.userData
      if (
        u.cabin ||
        u.kind === 'weather' ||
        (u.kind === 'motor' && ob.position.distanceToSquared(writing) < 10)
      ) {
        ob.visible = false
        hidden.push(ob)
      }
    }
    if (!incoming) incoming = allocate()
    incoming.texture.mipmapsAutoUpdate = face === 5
    renderer.setRenderTarget(incoming, face)
    renderer.render(world, cam)
    renderer.setRenderTarget(null)
    for (const ob of hidden) ob.visible = true
    hidden.length = 0
    U.fast.value = false
    cam.up.copy(upSave)
    cam.quaternion.copy(qSave)
    cam.fov = oldFov
    cam.aspect = oldAspect
    cam.zoom = oldZoom
    cam.updateProjectionMatrix()
    eye.copy(eyeSave)
  }
  return (enabled) => {
    cube.value = null
    around.value.w = 0
    if (!enabled) {
      face = 0
      return
    }
    const eye = U.eye.value
    const found = select(eye, cam, world.children)
    if (!found) {
      face = 0
      return
    }
    target.copy(found.position)
    target.y += 1.27
    const time = U.clock.value
    const lightingChanged =
      Math.abs(hour - U.day.value) > 0.112 || Math.abs(sun - U.sun.value.x) > 0.141 || Math.abs(wet - U.storm.value) > 0.074
    if (lightingChanged) {
      face = 0
      stamp = -1e7
      hour = U.day.value
      wet = U.storm.value
      sun = U.sun.value.x
    }
    if (face && target.distanceToSquared(writing) > 15) face = 0
    if (time < stamp) stamp = -1e7
    const gap = target.distanceTo(origin)
    if (face || time - stamp > 0.78 || gap > 0.483) {
      if (!face) writing.copy(target)
      snapshot()
      if (++face === 6) {
        const old = ready
        ready = incoming
        incoming = old
        if (time - stamp > 4 || gap > 6) since = time
        stamp = time
        origin.copy(writing)
        face = 0
      }
    }
    if (!ready || time - stamp > 4) return
    const transfer = 1 - T.MathUtils.smoothstep(target.distanceTo(origin), 1.33, 5.72)
    const fade = T.MathUtils.smoothstep(time - since, 0, 0.243)
    around.value.set(origin.x - eye.x, origin.y - eye.y, origin.z - eye.z, fade * transfer)
    cube.value = ready.texture
  }
}
