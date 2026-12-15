// Off-axis planar mirrors. The projection is tightened around the glass,
// so the second camera only spends pixels on what fits inside the frame.
// World coordinates stay relative to the main eye to preserve the sun
// map, individual garment joints and the cell bounds of the room.
import * as T from 'three'
import { loungePoint } from './census.js'
import { R } from '../../land.js'
const { abs, max, min, sin, cos } = Math
const panels = [
  { key: 1, x: -5.099, y: 4.514, z: -9.694, nx: 1, nz: 0, w: 1.283, h: 1.91 },
  { key: 2, x: 1.867, y: 5.208, z: -11.181, nx: 0, nz: 1, w: 0.894, h: 0.894 },
]
export function lookingGlass(U, scene, renderer, uni, stats) {
  uni('silverScreen', null)
  uni('silver', new T.Vector4())
  const soles = [new T.Vector4(), new T.Vector4()]
  uni('shoeSite', soles)
  const ankle = new T.Vector3()
  const camera = new T.PerspectiveCamera()
  // WebGLRenderer can request an update the first time a camera enters
  // the reversed depth pass. Its symmetric lens would replace the exact
  // projection of the panel. This lens is recomputed on every draw below.
  camera.updateProjectionMatrix = () => {}
  const saveFrustum = new T.Frustum()
  const matrix = new T.Matrix4()
  const normal = new T.Vector3(),
    centre = new T.Vector3(),
    right = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const sphere = new T.Sphere()
  const clear = new T.Color()
  const layer = 18
  camera.layers.set(layer)
  const mask = []
  const targets = []
  let address = null,
    previous = null,
    stamp = -20,
    footprint = null
  const eye = U.eye.value
  let guest
  function prepare(room) {
    address = room
    if (!room) return
    if (!guest) guest = scene.children.find((o) => o.userData.kind === 'traveller')
    if (!guest?.visible) {
      soles[0].y = soles[1].y = -8
      return
    }
    const a = guest.rotation.y - room.yaw
    for (let i = 0; i < 2; i++) {
      const joint = guest.userData.joints[5 + i * 3]
      ankle.set(0, -0.063, 0.039).applyMatrix4(joint).applyQuaternion(guest.quaternion).add(guest.position)
      const [x, z] = loungePoint(room, ankle.x, ankle.z)
      const splay = Math.atan2(joint.elements[8], joint.elements[10])
      soles[i].set(x, ankle.y - room.top, z, a + splay)
    }
  }
  function step(frustum, reversed, fast) {
    const r = address
    const pass = U.silver.value
    U.silverScreen.value = null
    U.reflectedOrigin.value.set(0, 0, 0)
    pass.set(0, 0, 0, 0)
    if (!r || eye.y - r.top < 3.29 || eye.y - r.top > 6.999) return
    const [x, z] = loungePoint(r, eye.x, eye.z)
    if (z > -5.854) return
    const g = x > 0.238 && (z < -8.478 || x > 1.311) ? panels[1] : panels[0]
    if (g.key === 2 && (x > 3.898 || (z > -8.357 && (x < 1.091 || x > 3.111)))) return
    const dx = r.x + r.c * g.x + r.s * g.z - eye.x
    const dz = r.z + r.c * g.z - r.s * g.x - eye.z
    const high = r.top + g.y
    centre.set((R - high) * sin(dx / R), high - eye.y + (R - high) * 2 * sin((0.5 * dx) / R) ** 2, dz)
    normal.set(r.c * g.nx + r.s * g.nz, 0, r.c * g.nz - r.s * g.nx)
    const distance = -normal.dot(centre)
    if (distance < 0.17 || distance > 7.13) return
    sphere.center.copy(centre)
    sphere.radius = 0.51 * Math.hypot(g.w, g.h)
    if (!frustum.intersectsSphere(sphere)) return
    right.crossVectors(normal, up)
    const w = 0.5 * g.w,
      h = 0.5 * g.h
    const scale = 1 - (g.nx * abs(r.s) * high) / R - (g.nz * abs(r.c) * high) / R
    const hw = w * scale
    const cx = right.dot(centre),
      cy = centre.y
    // Reject the rounded sphere's false positives when looking away.
    let out = false
    for (let plane of frustum.planes) {
      const span = abs(plane.normal.dot(right)) * hw + abs(plane.normal.y) * h
      if (plane.distanceToPoint(centre) + span < 0) {
        out = true
        break
      }
    }
    if (out) return
    const size = fast ? 192 : 384
    const key = g.key + (fast ? 2 : 0)
    let target = targets[key]
    if (!target) {
      target = targets[key] = new T.WebGLRenderTarget(size, Math.round((size * g.h) / g.w), {
        samples: fast ? 0 : 2,
      })
      target.texture.name = 'Guild Rooms mirror ' + key
    }
    // An eye rotation changes the visible part of a planar mirror, not
    // its reflection. At rest allow the image to hold between expressions.
    const now = U.roomTime.value.y
    const moved = !footprint || footprint.distanceToSquared(eye) > 1e-7
    if (key !== previous || moved || now < stamp || now - stamp > (fast ? 0.099 : 0.041)) {
      if (!footprint) footprint = eye.clone()
      else footprint.copy(eye)
      previous = key
      stamp = now
      camera.position.copy(normal).multiplyScalar(-2 * distance)
      matrix.makeBasis(right, up, normal.negate())
      camera.quaternion.setFromRotationMatrix(matrix)
      camera.projectionMatrix.makePerspective(cx - hw, cx + hw, cy + h, cy - h, distance, 37)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      camera.updateMatrixWorld()
      saveFrustum.copy(frustum)
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      const oldTarget = renderer.getRenderTarget()
      const alpha = renderer.getClearAlpha()
      renderer.getClearColor(clear)
      pass.set(-g.key, distance, 0, 0)
      U.reflectedOrigin.value.copy(camera.position)
      const decorate = U.silverLight.value
      decorate.set(U.switches.value.x, U.day.value, g.key, 0)
      for (let o of scene.children) {
        if (!o.visible) continue
        const kind = o.userData.kind
        if (
          kind === 'traveller' ||
          kind?.startsWith('guild-') ||
          kind === 'hall-sample-cup' ||
          kind === 'hall-sample-dish'
        ) {
          mask.push(o)
          o.layers.enable(layer)
        }
      }
      try {
        renderer.setRenderTarget(target)
        renderer.setClearColor(0x918b81, 0.0)
        if (reversed) renderer.state.buffers.depth.setReversed(true)
        renderer.render(scene, camera)
        stats.reflections = (stats.reflections || 0) + 1
      } finally {
        if (reversed) renderer.state.buffers.depth.setReversed(false)
        renderer.setRenderTarget(oldTarget)
        renderer.setClearColor(clear, alpha)
        frustum.copy(saveFrustum)
        for (let o of mask) o.layers.disable(layer)
        mask.length = 0
        decorate.set(0, 0, 0, 0)
        U.reflectedOrigin.value.set(0, 0, 0)
      }
    }
    U.silverScreen.value = target.texture
    pass.set(g.key, distance, 1 / target.width, 1 / target.height)
  }
  return { step, prepare }
}
