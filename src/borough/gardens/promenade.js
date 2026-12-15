// Curved walks, measured in metres. The three parts of a visit are a
// constant-speed arc, the deceleration onto the shop floor, and the
// turn to inspect a particular tray. Evaluation needs only station time.
// Moving far away, seeking a film or returning by tram won't reset it.
const { PI, sin, cos, atan2, tan, abs, min, max, hypot, sqrt } = Math
const turn = 2 * PI
const wrap = (a) => a - turn * Math.floor((a + PI) / turn)
const ease = (a) => (a > 1 ? 1 : a < 0 ? 0 : a * a * (3 - 2 * a))
const delta = (a, b) => atan2(b[0] - a[0], b[1] - a[1])
const distance = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
export const frameHz = 6
export const dayCycle = 5040 // samples per full set of rotations
const speed = 1.25
function smoothCorner(a, b, c) {
  const start = delta(a, b),
    end = delta(b, c)
  const angle = wrap(end - start)
  const u = tan(angle * 0.5)
  const d =
    b.length > 2 || abs(angle) < 0.001
      ? 0
      : min(0.472 * min(distance(a, b), distance(b, c)), 2.714, 4.92 * abs(u))
  const r = d ? d / u : 0
  const x = b[0] - sin(start) * d,
    z = b[1] - cos(start) * d
  const exit = [b[0] + sin(end) * d, b[1] + cos(end) * d]
  return { start, end, angle, r, x, z, exit, mark: b }
}
function run(a, b, arc, sections) {
  const elements = []
  let length = 0
  for (let i = a; i < b; i++) {
    const departure = arc[i % arc.length],
      arrive = arc[(i + 1) % arc.length]
    const [x, z] = departure.exit
    const straight = hypot(x - arrive.x, z - arrive.z)
    if (straight > 0.00001) elements.push({ x, z, a: departure.end, s: length, end: (length += straight) })
    if (arrive.r) {
      const { x, z, start, r, angle } = arrive
      elements.push({ x, z, a: start, r, s: length, end: (length += r * angle) })
    }
  }
  const origin = arc[a % arc.length].mark
  const goal = arc[b % arc.length].mark
  const wait = goal[3] || 0
  const ramp = wait ? min(0.67, (0.37 * length) / speed) : 0
  const t = sections.length ? sections.at(-1).end : 0
  const walk = length / speed + ramp
  sections.push({ t, walk, ramp, length, wait, end: t + walk + wait, elements, origin, goal })
}
export function journey(nodes) {
  const n = nodes.length
  const arc = nodes.map((b, i) => smoothCorner(nodes[(n + i - 1) % n], b, nodes[(i + 1) % n]))
  const sections = []
  const offset = max(
    0,
    nodes.findIndex((q) => q.length > 2),
  )
  let start = offset
  for (let i = start + 1; i <= offset + n; i++)
    if (i === offset + n || nodes[i % n].length > 2) {
      run(start, i, arc, sections)
      start = i
    }
  const duration = sections.at(-1).end
  return { duration, sections, period: duration }
}
function locate(list, t) {
  let low = 0,
    high = list.length - 1
  while (low < high) {
    const k = (low + high) >> 1
    if (t >= list[k].end) low = k + 1
    else high = k
  }
  return list[low]
}
export function sample(path, t, pos = {}) {
  const scale = path.duration / path.period
  const q = scale * (t - path.period * Math.floor(t / path.period))
  const section = locate(path.sections, q)
  const { origin, goal, walk, ramp, length, elements } = section
  const u = q - section.t
  let d = length,
    v = 0
  if (u < ramp) {
    v = (speed * u) / ramp
    d = 0.5 * v * u
  } else if (u < walk - ramp) {
    v = speed
    d = (u - 0.5 * ramp) * speed
  } else if (u < walk) {
    v = (speed * (walk - u)) / ramp
    d = length - 0.5 * v * (walk - u)
  }
  const e = locate(elements, d)
  const s = d - e.s
  let yaw = e.a
  if (e.r) {
    yaw += s / e.r
    pos.x = e.x + e.r * (cos(e.a) - cos(yaw))
    pos.z = e.z + e.r * (sin(yaw) - sin(e.a))
  } else {
    pos.x = e.x + sin(yaw) * s
    pos.z = e.z + cos(yaw) * s
  }
  pos.curve = e.r ? 1 / e.r : 0
  const pan = ramp ? (u < ramp ? ease(1 - u / ramp) : ease(1 + (u - walk) / ramp)) : 0
  const mark = u < ramp ? origin : goal
  const swing = pan ? wrap(mark[2] - yaw) : 0
  pos.a = yaw + swing * pan
  pos.shop = pan
  pos.look = swing * pan * (1 - pan) * 1.28
  pos.speed = scale * v
  pos.by = pan ? mark[4] : undefined
  return pos
}
// Integer centimetres retain the clearances verified by the route
// compiler, even where a turn is very close to a row of iron posts.
export function unpackPath(d) {
  const path = journey(
    d[0].map(([x, z, a, w, id]) =>
      a == null ? [x * 0.01, z * 0.01] : [x * 0.01, z * 0.01, a * 0.001, w * 0.1, id],
    ),
  )
  path.period = dayCycle / d[1] / frameHz
  return path
}
