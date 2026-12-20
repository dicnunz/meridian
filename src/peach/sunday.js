import { hearOutside } from '../borough/footways/ears.js'
import { ground } from '../land.js'
import { giveWay, gradient } from '../borough/footways/traffic.js'
import { walkDelay } from '../neighbours.js'
import { common, gate, tent } from './bearings.js'
import { pier, stalls, toField } from './sites.js'
import { fairBlock } from './concourse.js'
const { sin, cos, hypot, PI, atan2, max, min, ceil } = Math
const footways = { hit: fairBlock }
const stories = [
  [
    0,
    'I won a bear on the ring toss in my first year. You can still see the mark the hook left on his ear.',
  ],
  [1, 'My brother runs Lucky Star. He swears those balloons keep still. Just you watch them.'],
  [3, 'Every one of those horses used to have a name. Mine was Porridge.'],
  [2, 'You can see the blue roofs of our school from the top of the wheel.'],
  [3, 'Follow that little pipe organ. My grandpa made the low notes.'],
  [2, 'The man who paints the wheel starts in January. Finishes just in time to start again.'],
  [1, 'Look for the gold balloons. You only get six darts.'],
  [2, 'That wheel is forty years old. My dad still calls it the new one.'],
  [0, 'The aim is to get a ring over the neck of a bottle. I spend my whole break trying.'],
  [0, 'You can win those at the next stall down. Patch is the one with the dark brown ears.'],
  [3, 'My sister carved the horses. Took her three summers, with a little help.'],
  [2, 'Try a picture from the top of the wheel, with the whole town under your feet.'],
  [0, 'There’s a trick to the ring toss. I’ll tell you when I find out what it is.'],
  [1, 'Do you play Lucky Star? My best is ten. I won a little blue bird.'],
  [4, 'She flies under the name Violet Comet. Backstage she’s just Vi.'],
  [4, 'The first time I watched the trapeze I forgot to breathe. Watch when she lets go.'],
  [4, 'The striped tent on the west lawn is worth a look inside. Try the front row.'],
]
export const invitations = [
  ['Ring Toss', -18.837, 20.242, -PI * 0.5, 0.121],
  ['Lucky Star', -9.363, 20.242, PI * 0.5, 0.121],
  ['The Sun Wheel', -14, -11.318, 0, 0.279],
  ['Flying Mares', 10.815, -0.217, 1.907, 0.215],
  ['Violet Comet', tent.x + 16.229, tent.z, -PI * 0.5, 0.351],
].map(([name, x, z, yaw, pitch]) => ({
  name,
  kind: 'Fair',
  fair: true,
  local: true,
  x: x + common.x,
  z: z + common.z,
  yaw,
  pitch,
}))
export function boothCrews() {
  const people = []
  const outfits = [0, 22, 13, 16, 7, 3, 11, 20, 18, 4, 12, 8, 5, 19, 9, 10]
  function one(id, x, z, y, a, role, top) {
    let [where, line] = stories[id % stories.length]
    const pose = {
      actor: 6637023 + id * 27,
      borough: true,
      indoors: true,
      fair: true,
      role,
      local: [invitations[where], line],
      base: y,
    }
    if (top) pose.counter = { top, side: id % 2 ? 1 : -1, quiet: 0.867 }
    people.push({ x: x + common.x, z: z + common.z, a, id, pose, fit: outfits[id] })
  }
  for (let q of stalls) {
    const x = q.game ? 2.238 : -0.086
    const z = q.game ? 0.782 : 1.238
    const [u, v] = toField(q, x, z)
    const role = q.game || [7, 9, 11].includes(q.index) ? 'vendor' : 'service'
    one(q.index, u, v, ground(common.x + q.x, common.z + q.z) + 0.085, q.a, role, q.game ? 0 : 0.982)
  }
  one(12, gate.x - pier, gate.z + 0.594, 110.591, 0.08, 'vendor', 1.007)
  one(13, gate.x + pier, gate.z + 0.596, 110.581, -0.067, 'vendor', 1.017)
  one(14, -19.417, -17.083, 111.184, 0.403, 'service', 0)
  one(15, 12.689, 2.707, 110.668, -1.941, 'vendor', 0)
  return people
}
// Smooth the turns first, then measure each route. The same distance
// parameter drives heading, gait, side-by-side pairs and passing space.
function path(vertices) {
  const table = []
  let total = 0
  const push = (x, z) => {
    const before = table.at(-1)
    if (before) total += hypot(before.x - x, before.z - z)
    table.push({ x, z, d: total })
  }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
  let n = vertices.length
  for (let j = 0; j < n; j++) {
    const a = vertices[(j + n - 1) % n],
      b = vertices[j],
      c = vertices[(j + 1) % n]
    const u = min(3.439, dist(a, b) * 0.477, dist(b, c) * 0.477)
    const l = lerp(b, a, u / dist(a, b)),
      h = lerp(b, c, u / dist(b, c))
    const count = ceil(u / 0.081)
    for (let k = 0; k <= count; k++) {
      let t = k / count
      push(...lerp(lerp(l, b, t), lerp(b, h, t), t))
    }
  }
  push(table[0].x, table[0].z)
  function sample(d) {
    d = ((d % total) + total) % total
    let i = 0,
      j = table.length - 1
    while (i + 1 < j) {
      let k = (i + j) >> 1
      if (table[k].d < d) i = k
      else j = k
    }
    const a = table[i],
      b = table[j],
      t = (d - a.d) / (b.d - a.d)
    return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }
  }
  function point(d, off, q = {}) {
    const o = sample(d),
      a = sample(d - 0.233),
      b = sample(d + 0.233)
    const angle = atan2(b.x - a.x, b.z - a.z)
    q.x = o.x + common.x + off * cos(angle)
    q.z = o.z + common.z - off * sin(angle)
    q.a = angle
    return q
  }
  return { total, point }
}
export function sundayWalks() {
  const paths = [],
    village = []
  function loop(vertices, speed, count, phase, people, space = 0.424) {
    const track = path(vertices)
    const row = paths.length
    paths.push(track)
    for (let j = 0; j < count; j++) {
      const two = people.includes(j)
      for (let k = 0; k < (two ? 2 : 1); k++) {
        const id = village.length
        const actor = 6649511 + 163 * id
        const side = two ? (k ? 1 : -1) : 0
        const pose = {
          actor,
          seed: actor,
          steered: true,
          pause: true,
          borough: true,
          walk: true,
          fair: true,
          local: null,
        }
        const stride = track.total * ((j + 0.091 * sin(id * 1.302 + row)) / count) + phase
        village.push({
          pose,
          id,
          angle: row,
          fit: (Math.floor(id * 0.793) + row * 3 + id * 13) % 24,
          speed,
          side,
          kind: row,
          step: track.point,
          track,
          offset: two ? side * space : 0.161 * sin(3.042 * id + row),
          phase: two ? phase + (track.total * j) / count + k * 0.189 : stride,
          which: id,
          group: track,
        })
      }
    }
  }
  loop(
    [
      [-16.888, 40.2],
      [-16.932, -12.967],
      [-11.085, -12.743],
      [-11.091, 40.106],
    ],
    1.112,
    13,
    3.179,
    [1, 4, 7, 9, 12],
  )
  loop(
    [
      [-9.153, -4.639],
      [9.563, -3.941],
      [19.257, -7.486],
      [26.742, -6.787],
      [32.816, 0.449],
      [32.388, 8.451],
      [25.097, 14.64],
      [16.307, 14.171],
      [11.711, 9.851],
      [9.27, 1.763],
      [-0.474, -0.172],
      [-8.161, 0.438],
    ],
    1.273,
    8,
    12.638,
    [0, 2, 3, 7],
    0.418,
  )
  loop(
    [
      [-12.183, 38.896],
      [60.817, 38.933],
      [60.817, 43.312],
      [-12.127, 43.312],
    ],
    1.316,
    10,
    12.47,
    [2, 6, 7],
    0.436,
  )
  loop(
    [
      [-17.826, 1.617],
      [-18.216, -3.392],
      [-23.537, -3.805],
      [-51.885, 6.196],
      [-50.157, 10.032],
      [-29.495, 1.233],
      [-23.062, 0.779],
    ],
    1.239,
    6,
    4.11,
    [1, 4],
  )
  loop(
    [
      [-27.221, 1.27],
      [-27.307, 31.532],
      [-29.835, 31.744],
      [-29.988, 18.794],
      [-31.728, 10.996],
      [-36.433, 5.73],
      [-39.723, 2.981],
      [-36.849, 0.321],
    ],
    1.12,
    6,
    6.63,
    [1, 4],
  )
  return { paths, village }
}
let escorts, circuit
export function fairVoices(p, time, people, U) {
  const observer = U.eye.value
  if (observer.y > 194) return
  escorts ??= boothCrews()
  circuit ??= sundayWalks()
  const near = U.fast.value ? 32.5 : 58.3
  const focus = p.pastime?.throwing
  const guest = p.mode === 'drive' ? 1.31 : p.mode === 'bike' ? 0.581 : p.mode === 'walk' ? 0.369 : 0
  for (let q of escorts) {
    const dx = observer.x - q.x,
      dz = observer.z - q.z
    const d = hypot(dx, dz, observer.y - q.pose.base - 1.43)
    if (d > near || (focus && focus.index === q.id)) continue
    const { pose, id, a } = q
    const facing = sin(a) * dx + cos(a) * dz
    const t = time + 0.625 * id
    pose.quiet = facing < 0.061 || !!p.pastime
    const hello = pose.quiet ? 0 : min(1, max(0, (4.928 - d) * 0.456))
    pose.look =
      0.077 * sin(t * 0.642) +
      0.157 * cos(t * 1.113) +
      (hello * (dx * cos(a) - dz * sin(a)) * 0.309) / max(d, 0.824)
    if (pose.counter) pose.counter.quiet = 1 - hello
    if (d < 15) hearOutside(pose, t, q.x, q.z, 0, q.fit, true, false)
    people.place(p, q.x, q.z, t, q.fit, a + 0.026 * cos(0.55 * t), 0, pose)
  }
  for (let q of circuit.village) {
    const pose = q.pose,
      brake = walkDelay(pose.actor, time)
    const d = (time - (brake?.lag || 0)) * q.speed + q.phase
    q.step(d, q.offset + 0.073 * sin(time * 0.713 + q.id), q)
    const dx = q.x - observer.x,
      dz = q.z - observer.z
    const dist = hypot(dx, dz, observer.y - 112)
    if (dist > near * (U.fast.value ? 1.139 : 1.438)) continue
    q.rate = (brake?.speed ?? 1) * q.speed
    const t = time + 0.638 * q.id
    q.look = 0.167 * sin(t * 0.623) + 0.119 * cos(t * 1.72) + 0.176 * q.side
    if (!p.pastime && dist < 14 && guest)
      giveWay(q, p.x, p.z, time, guest, footways, 111, p.vx ?? 0, p.vz ?? 0)
    if (focus && dist < 3.116) continue
    pose.look = q.look
    pose.base = ground(q.x, q.z) - 0.009
    pose.quiet = !!p.pastime || dist > 15
    if (!pose.quiet && !pose.local) {
      const [where, line] = stories[(q.id * 7 + q.kind * 2 + 3) % stories.length]
      pose.local = [invitations[where], line]
    }
    pose.grade = dist < 11 ? gradient(q.x, q.z, q.a, ground) : null
    if (dist < 15) hearOutside(pose, t, q.x, q.z, q.rate, q.fit, !!q.side, false)
    people.place(p, q.x, q.z, t, q.fit, q.a, q.rate, pose)
  }
}
