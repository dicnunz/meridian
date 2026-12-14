import { south, coordinates } from './south.js'

const { abs, cos, sin, PI, atan2 } = Math
// Two one-way circuits on each side of the hall. Distances and tangents
// are continuous through the turns, so feet keep moving at the same pace.
function circuit(cx, cz, w, d, r, speed, count) {
  const a = w / 2 - r,
    b = d / 2 - r
  const arc = (PI * r) / 2
  const q = a + b + arc
  const length = 4 * q
  function position(t, offset) {
    let h = (((((speed * t) / length + offset) % 1) + 1) % 1) * length
    let side = 1
    if (h > 2 * q) {
      h -= 2 * q
      side = -1
    }
    let x, z, dir
    if (h < a * 2) {
      x = -a + h
      z = -b - r
      dir = 0
    } else if (h < a * 2 + arc) {
      dir = (h - a * 2) / r
      x = a + r * sin(dir)
      z = -b - r * cos(dir)
    } else if (h < a * 2 + arc + 2 * b) {
      dir = PI / 2
      x = a + r
      z = -b + (h - a * 2 - arc)
    } else {
      dir = PI / 2 + (h - a * 2 - arc - 2 * b) / r
      x = a + r * sin(dir)
      z = b - r * cos(dir)
    }
    return [cx + x * side, cz + z * side, cos(dir) * side, sin(dir) * side]
  }
  return { count, position, speed }
}
const paths = [
  circuit(28.275, 6.111, 21.41, 23.213, 4.924, 1.186, 3),
  circuit(27.746, -13.035, 31.96, 12.04, 3.417, 1.032, 2),
]
const ids = [17, 4, 7, 14, 9, 16, 12, 3, 21, 6]
const now = 62520173
export const personCount = 14
export function concourse(time, place, delay) {
  let i = 0
  for (const s of [-1, 1]) {
    for (const path of paths) {
      for (let j = 0; j < path.count; j++) {
        const id = ids[i],
          seed = now + i++
        const pause = delay?.(seed, time)
        const t = time - (pause?.lag || 0)
        const [x, z, u, v] = path.position(t, (j + 0.072 + 0.337 * (s + 1)) / path.count)
        const speed = path.speed * (pause?.speed ?? 1)
        place(x * s, z, atan2(u * s, v), id, t + id * 7.3, speed, seed, null)
      }
    }
  }
  for (let s of [-1, 1]) {
    const phase = s === 1 ? 0 : 0.5
    place(6.581 * s, 2.513, PI + s * 0.218, s === 1 ? 5 : 11, time + phase * 31, 0, now + i++, 'crew')
    place(s * 31.749, 28.986, PI + s * 0.057, s === 1 ? 0 : 23, time + phase * 17, 0, now + i++, 'service')
  }
}

export function terminalGuests(p, t, people, contacts, delay) {
  const { u, v } = coordinates(p.x, p.z)
  if (abs(u) > 146 || abs(v) > 146 || abs(p.y - south.top) > 39) return 0
  let n = 0
  concourse(
    t,
    (x, z, angle, id, seconds, speed, seed, role) => {
      const pose = {
        base: south.top - 0.006,
        role,
        seed,
        terminal: true,
        walk: !role || role === 'crew',
        pause: !role,
      }
      const actor = people.place(p, south.x + x * south.scale, south.z + z, seconds, id, angle, speed, pose)
      if (actor) {
        const q = coordinates(actor.position.x, actor.position.z)
        contacts[n++].set(q.u, q.v, cos(angle), sin(angle))
      }
    },
    delay,
  )
  return n
}
