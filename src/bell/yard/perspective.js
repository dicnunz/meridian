// Use the normal WebGL world pass throughout the game. Player position
// stays at the rail. The eye rises under the skylight to see the model.
import { bell } from '../survey.js'
import { bench, height } from './track.js'
const { PI, atan2, atan, min, max, hypot, sin, cos } = Math
export function formatModel(w, h) {
  const portrait = w / h < 0.859
  const tiny = h < 481
  const clearance = portrait ? max(88, min(h * 0.143, 141)) : tiny ? 46 : h < 641 ? 62 : 83
  const sides = portrait ? 0.972 : 0.944
  const usable = max(0.419, 1 - (2 * clearance) / h)
  const viewer = 2.943,
    offset = portrait ? 0.557 : 0.868
  const r = hypot(viewer, offset),
    v = portrait ? 2.008 : 1.087,
    u = portrait ? 1.111 : 2.051
  const depth = r - (v * offset) / r
  const slope = max(u / ((w / h) * sides), (v * viewer) / (r * usable)) / depth
  const fov = (atan(slope) * 360) / PI
  return { portrait, viewer, offset, fov, yaw: portrait ? PI : PI * 0.5, pitch: -atan2(viewer, offset) }
}
export function modelCamera(p, eye, camera, w, h) {
  const game = p.yard
  if (!game) return
  const target =
    game.frame?.w === w && game.frame?.h === h ? game.frame : (game.frame = { ...formatModel(w, h), w, h })
  const t = game.fade
  const u = bell.x + bench[0] - (target.portrait ? 0 : target.offset)
  const v = bell.z + bench[2] - (target.portrait ? target.offset : 0)
  eye.x += (u - eye.x) * t
  eye.z += (v - eye.z) * t
  eye.y += (bell.top + bench[1] + height + 0.059 + target.viewer - eye.y) * t
  const a = target.yaw - p.yaw
  camera.rotation.set(
    p.pitch + (target.pitch - p.pitch) * t,
    -(p.yaw + atan2(sin(a), cos(a)) * t),
    p.roll * (1 - t),
    'YXZ',
  )
  camera.fov += t * (target.fov - camera.fov)
  camera.updateProjectionMatrix()
}
export function project(eye, camera, x, z, h = 0.058, out = {}) {
  const d = bell.x + bench[0] - z - eye.x
  const k = bell.top + bench[1] + height + h,
    y = k - eye.y + 2 * (15000 - k) * sin(d / 30000) ** 2
  const u = (15000 - k) * sin(d / 15000),
    v = bell.z + bench[2] + x - eye.z
  const m = camera.matrixWorldInverse.elements
  const q = -(m[2] * u + m[6] * y + m[10] * v)
  out.x =
    0.5 + (0.5 * (m[0] * u + m[4] * y + m[8] * v) * camera.projectionMatrix.elements[0]) / max(0.0001, q)
  out.y =
    0.5 - (0.5 * (m[1] * u + m[5] * y + m[9] * v) * camera.projectionMatrix.elements[5]) / max(0.0001, q)
  return out
}
