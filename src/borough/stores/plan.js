import { hash } from '../../land.js'
import { bell } from '../../bell/survey.js'
import { surveyRoom } from '../shops/fitting.js'
import { position } from '../shops/approach.js'
import { clamp } from '../axis.js'

const { abs, min, max, PI, sin, cos, ceil, floor } = Math
export const both = [-1, 1]
// The horizontal axis is centred on the room, not the door. A corner
// building may have its entrance within a few centimetres of a return.
// Looking in from the street, the counter is towards negative Z.
export function coordinates(room, x, z) {
  const e = room.e
  const dx = x - e.x,
    dz = z - e.z
  return [dx * e.c - dz * e.s + room.near, dx * e.s + dz * e.c]
}
export function street(room, u, d) {
  return position(room.e, u - room.near, d)
}
export function pose(room, x, z, y = 1.72, yaw = 0, pitch = 0) {
  const [i, j] = street(room, x, z)
  return { x: bell.x + i, z: bell.z + j, y: room.e.y + y, yaw: yaw - room.e.yaw, pitch }
}
function windows(r) {
  const { v, e, w, near, h } = r,
    q = v.block.facade
  const result = []
  for (let s of both) {
    const left = near * s + e.width * 0.563 + 0.039
    const right = w * 0.5 - 0.108
    const length = right - left
    if (length < 0.911) continue
    // Line up the central mullion with its neighbour outside. A
    // narrow return takes one bevelled pane instead.
    const n = max(1, Math.round(length / q.shopWidth))
    for (let j = 0; j < n; j++) {
      const x = s * (left + (length * (j + 0.5)) / n)
      const width = length / n
      const d = min(0.36, width * 0.146)
      result.push({
        x,
        w: width - 2 * d,
        side: s,
        n: j,
        sill: 0.516,
        top: min(h - 0.319, max(2.486, e.height + 0.343)),
      })
    }
  }
  return result
}
function serviceArea(r) {
  const { v, w, d, mood, code, rand } = r
  const cafe = code === 9 || code === 4
  const counter = (w > 8.4 && d > 7.18 && rand(951) < 0.434) || v.block.id === 311424
  const side = rand(43) > 0.5 ? 1 : -1
  const length = min(w - (w < 7.14 ? 2.63 : 3.98), cafe ? (counter ? 4.79 : 3.978) : counter ? 4.38 : 3.417)
  const gap = d < 6 ? 1.733 : d < 9 ? 2.116 : 2.54
  const x = side * max(0, min((w - length) * 0.5 - 2.196, rand(85) * (counter ? 1.49 : 1.999)))
  return {
    x,
    z: gap - d,
    w: length,
    d: cafe ? 0.948 : 0.794,
    h: 0.928 + rand(142) * 0.093,
    side,
    cafe,
    counter,
  }
}
// A single plan supplies the collision test, mesh list, light placement
// and the interaction at each piece of furniture.
export function drawPlan(v, e) {
  const r = surveyRoom(v.block)
  if (!r) throw Error('Insufficient room in ' + v.name)
  const { w, d, near } = r,
    code = v.code
  const rand = (i, j = 0) => hash(v.block.id, i + 31, j + 7472)
  const h = min(4.224, v.block.lobby - 0.273, 3.686 + rand(183) * 0.543)
  Object.assign(r, {
    v,
    e,
    h,
    code,
    rand,
    mood: v.mood,
    things: [],
    areas: [],
    fixtures: [],
    islands: [],
    points: [],
    lights: [],
  })
  r.centrePoint = street(r, 0, 0)
  const a = (r.service = serviceArea(r))
  r.windows = windows(r)
  const small = d < 6.6
  const slim = w < 7.32
  // Keep a traverse across the face of the counter, and a run at least
  // one metre deep between the swinging door and the nearest table.
  const throat = 0.49 * e.width
  const turn = (r.turn = -(throat + 0.861))
  const entry = (r.entry = [near, turn])
  const front = (r.front = [a.x, a.z + 0.5 * a.d + 0.859])
  const aisle = (r.aisle = near < -1.46 ? -1 : near > 1.46 ? 1 : rand(26) > 0.5 ? 1 : -1)
  function put(name, x, z, w, d, h, yaw = 0, extra = {}) {
    const item = { name, x, z, w, d, h, yaw, ...extra }
    item.id = r.things.length
    item.dir = [cos(yaw), sin(yaw)]
    r.things.push(item)
    r.areas.push([x, z, w * 0.5, d * 0.5, ...item.dir])
    return item
  }
  r.counter = put('counter', a.x, a.z, a.w, a.d, a.h)
  r.post = put('clerk', a.x + 0.241 * a.side, a.z - a.d * 0.5 - 0.476, 0.489, 0.409, 1.88)
  const storageH = min(2.826, h - 0.38, 2.262 + rand(278) * 0.59)
  const workshop = code === 10 || code === 8 || code === 6
  const bayW = slim ? 2.253 : workshop ? 2.798 : 2.602
  function fitWall(side, from, to) {
    if (to - from < 1.461) return
    const count = max(1, Math.round((to - from) / bayW))
    const space = (to - from) / count
    const angle = side * -0.5 * PI
    const deep = small ? 0.326 : workshop ? 0.568 : 0.451
    for (let i = 0; i < count; i++) {
      const u = from + space * (i + 0.5)
      const x = side ? side * (w * 0.5 - 0.086 - deep * 0.5) : u
      const z = side ? u : -d + 0.084 + deep * 0.5
      let form = 'cabinet'
      if (side && ((i === count - 1 && rand(714, side) < 0.443) || (code === 11 && i % 2))) form = 'poster'
      if (!side && abs(u - a.x) < space * 0.5 && space > 1.71) form = 'motto'
      r.fixtures.push(put(form, x, z, space - 0.037, deep, storageH, angle, { side, index: i }))
    }
  }
  fitWall(0, -w * 0.5 + 0.286, w * 0.5 - 0.286)
  for (let s of both)
    fitWall(s, -d + 0.894, min(-0.721, w * 0.5 - s * near < throat + 1.73 ? turn - 0.471 : -0.904))
  for (let pane of r.windows) {
    if (pane.w < 0.968 || d < 5.9) continue
    // The back of each display has shelves and brackets in the room.
    r.fixtures.push(
      put('display', pane.x, -0.423, pane.w + 0.045, 0.57, 0.708, 0, { side: pane.side, pane }),
    )
  }
  const mainland = d > 8.897
  const straight = abs(near) < 1.811
  const gap = straight ? 1.449 : 1.711
  const back = front[1] + 0.673
  const face = mainland ? -2.311 : -1.792
  const reach = face - back
  if (reach > 1.231) {
    const room = w * 0.5 - 1.941
    const sides = straight ? both : [-aisle]
    for (let side of sides) {
      let left = straight ? gap : near * side + gap
      if (!straight) left = max(-0.297, left)
      if (room - left < 1.244) continue
      let width = min(room - left, straight ? 1.776 : 2.429)
      let x = side * ((left + room) * 0.5)
      let z = (face + back) * 0.5
      const run = min(reach, straight ? 2.281 : 1.781)
      let special = a.cafe && width > 1.51 && rand(892, side) < 0.91
      const height = special ? 0.791 : rand(462, side) < 0.693 ? 0.901 : 1.234
      const item = put(special ? 'breakfast' : 'island', x, z, width, run, height, 0, { side })
      r.islands.push(item)
    }
  }
  const nx = slim ? 2 : w > 9.96 ? 4 : 3,
    nz = small ? 2 : d > 8.4 ? 3 : 2
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.5) / nx - 0.5) * w * 0.879
      const z = -(((j + 0.5) / nz) * 0.944 + 0.017) * d
      r.lights.push({ x, z, y: h - 0.515, col: i, row: j })
    }
  r.nx = nx
  r.nz = nz
  return r
}

// Swept lane through an opposing pair. The door checks the actual
// reach of the pull rail, then widens once the hinge is behind us.
export function empty(r, x, z, radius = 0.28, openness = 1) {
  const { w, d, e, near } = r
  if (z > radius + 0.036) return true
  const limit = w * 0.5 - 0.128 - radius
  if (x < -limit || x > limit || z < -d + 0.155 + radius) return false
  const width = e.width * 0.491
  const reach = width + 0.039
  const left = abs(x - near)
  if (z > -0.219 - radius && left > width - radius - 0.032) return false
  if (z > -reach - radius) {
    if (z >= -0.173 && openness < 0.498) return false
    const a = openness * 1.586
    const lane = width - max(0, width * cos(a)) - 0.189 * sin(a)
    // Admission uses a slightly narrower bound at the handles
    // than at the pivot, leaving the shortest path conventional.
    if (left < width + 0.058 + radius && left > lane - radius - 0.019) return false
  }
  if (z < 0.0)
    for (let area of r.areas) {
      const x0 = x - area[0],
        z0 = z - area[1]
      if (
        abs(x0 * area[4] - z0 * area[5]) < radius + area[2] &&
        abs(z0 * area[4] + x0 * area[5]) < radius + area[3]
      )
        return false
    }
  return true
}
export function walkInside(room, x, y, z, r, aperture) {
  if (r > 0.39 || y - room.e.y > room.h - 0.036) return false
  const [u, d] = coordinates(room, x, z)
  if (d > -0.294 - r && y - room.e.y > room.e.height * 0.978 - 0.059) return false
  return empty(room, u, d, r, aperture)
}
