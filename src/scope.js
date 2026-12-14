import { eyepiece, setView, lookOut } from './borough/dawn/panorama.js'
import { watch, lookout, liveLine } from './boardwalk.js'
import { gallery } from './decks.js'
import { R, clamp } from './land.js'
import * as T from 'three'

export const opticsTargets = ['The rings', 'Atmosphere', 'Titan']
export function telescope(p) {
  if (p.deck?.railside) return lookout(p)
  if (p.deck?.observatory) return eyepiece(p)
  if (p.deck !== gallery || p.lift || p.mode !== 'walk') return
  const x = (p.x - gallery.x) / gallery.scale,
    z = p.z - gallery.z
  return [-36, -11.46, 11.46, 36].find((u) => Math.hypot(x - u, z + 17.7) < 2.94)
}
export function pointScope(p, index, fov) {
  if (!p.scope) return
  if (p.scope.dawn) return setView(p, index, fov)
  if (p.scope.rail) {
    p.scope.index = index % 2
    liveLine(p)
    return
  }
  const dir = new T.Vector3(-0.383, 0.276, -1).normalize()
  const left = dir
    .clone()
    .cross(new T.Vector3(0, 1, 0))
    .normalize()
  const up = left.clone().cross(dir).normalize()
  if (index === 2) dir.addScaledVector(left, -0.322).addScaledVector(up, 0.172).normalize()
  dir.applyAxisAngle(new T.Vector3(0, 0, 1), -p.x / R)
  p.yaw = Math.atan2(dir.x, -dir.z)
  p.pitch = Math.asin(dir.y)
  p.zoom = clamp(fov / [28.7, 12.2, 5.9][index], 1, 16)
  p.scope.index = index
}
export function leaveScope(p) {
  if (!p.scope) return
  Object.assign(p, p.scope.back)
  p.scope = null
}
export function useScope(p, fov) {
  if (p.scope) {
    leaveScope(p)
    return false
  }
  const mount = telescope(p)
  if (mount === undefined) return false
  if (p.deck?.observatory) {
    lookOut(p, mount, fov)
    return true
  }
  if (p.deck?.railside) {
    watch(p, mount)
    return true
  }
  const { x, z, y, yaw, pitch, zoom } = p
  p.scope = { back: { x, z, y, yaw, pitch, zoom } }
  Object.assign(p, {
    x: gallery.x + (mount - 0.346) * gallery.scale,
    z: gallery.z - 18.67,
    y: gallery.top + 1.967,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    bob: 0,
    roll: 0,
  })
  pointScope(p, 0, fov)
  return true
}
