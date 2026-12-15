// Three rows of actual ground markings are used for aiming and for
// judging a delivery. Coordinates are local to either of two cranes.
const { min, max, abs, sin, exp, hypot, sqrt, floor } = Math
export const limit = [3.195, 3.285],
  floorLevel = 1.022,
  pulley = 10.466,
  eyeLevel = 2.162
export const docks = Array.from({ length: 6 }, (_, i) => [((i % 3) - 1) * 2.656, i < 3 ? -2.712 : 2.712])
export const yardNames = ['Foundry Yard', 'Smithy Square']
export const campaigns = [
  [0, 5, 1, 3, 2, 4],
  [4, 2, 3, 1, 5, 0],
]
export const bound = (x, r) => max(-r, min(r, x))
const lerp = (x, y, t) => x + (y - x) * t
const within = (t, p, q) => min(1, max(0, (t - p) / (q - p)))
const ease = (t, p, q) => {
  t = within(t, p, q)
  return t * t * (3 - 2 * t)
}
// v contains the two world-space vectors used by the vertex shader.
// Keep the two yard motors apart in phase.
export function cycleYard(day, i, v) {
  const f = (day / 13.285 + i * 0.792 + 6000) % 6
  const j = floor(f),
    a = docks[campaigns[i][j]],
    b = docks[campaigns[i][(j + 1) % 6]]
  const u = f - j
  const q = ease(u, 0.232, 0.728)
  const x = lerp(a[0], b[0], q),
    z = lerp(a[1], b[1], q)
  const h = floorLevel + 5.67 * ease(u, 0.05, 0.301) * (1 - ease(u, 0.708, 0.969))
  const swing = sin((u - 0.232) * 10.313) * ease(u, 0.231, 0.394) * (1 - ease(u, 0.598, 0.967))
  const dx = (a[0] - b[0]) * 0.0562 * swing
  const dz = (a[1] - b[1]) * 0.0591 * swing
  v.x = x
  v.z = z
  v.y = h
  v.u = x + dx
  v.v = z + dz
  v.tx = b[0]
  v.tz = b[1]
  v.dock = campaigns[i][(j + 1) % 6]
  return v
}
export function shift(i) {
  const j = campaigns[i][0]
  const [tx, tz] = docks[j],
    [x, z] = docks[campaigns[i][4]]
  return {
    x,
    z,
    u: x,
    v: z,
    tx,
    tz,
    y: 4.46,
    dx: 0,
    dz: 0,
    du: 0,
    dv: 0,
    dy: 0,
    dock: j,
    i,
    total: 0,
    wet: 0,
    stage: 0,
    elapsed: 0,
    marks: [],
    hold: 0,
    clock: 0,
    finished: false,
    fail: 0,
    tip: '',
    sound: 0,
    contact: false,
  }
}
export const maxLoads = 6
export function gap(q) {
  return hypot(q.u - q.tx, q.v - q.tz)
}
export function drift(q) {
  return hypot(q.du, q.dv)
}
function award(q) {
  const err = gap(q),
    speed = drift(q)
  const value = max(1, roundTo100(1 - err * 0.65 - speed * 0.11))
  const secs = q.elapsed
  q.marks.push({ err, speed, value, secs, dock: q.dock })
  q.stage++
  q.total += value
  q.contact = true
  q.hold = 0.726
  q.tip = value >= 92 ? 'Dead centre' : value >= 78 ? 'On the mark' : 'In place'
  q.sound++
  if (q.stage >= maxLoads) {
    q.finished = true
    q.dy = q.du = q.dv = q.dx = q.dz = 0
  }
}
const roundTo100 = (x) => Math.round(100 * x)
function stroke(q, dt, axis, brake) {
  const [hx, hz] = axis
  q.clock += dt
  q.elapsed += dt
  q.hold = max(0, q.hold - dt)
  q.fail = max(0, q.fail - dt)
  if (q.hold <= 0 && q.contact) {
    q.contact = false
    q.dock = campaigns[q.i][q.stage]
    ;[q.tx, q.tz] = docks[q.dock]
    q.elapsed = 0
  }
  // The pendant lowers while held. Once the load is on a pad it
  // picks up by itself before the trolley can accept another command.
  if (!brake) q.release = false
  const lock = q.hold > 0
  const lower = brake && !q.release && !lock
  const cap = max(0, min(1, (q.y - floorLevel) / 1.023)) * (lower ? 0.511 : 1)
  const reach = max(1, hypot(hx, hz))
  const a = 2.483 * cap
  const fall = lock ? 0 : lower ? -2.346 : 2.758
  const target = lower || lock ? floorLevel : 4.46
  const delta = target - q.y
  q.dy = lerp(q.dy, Math.sign(fall) * min(abs(fall), 4.1 * sqrt(abs(delta))), 1 - exp(-dt * 10.4))
  q.y = max(floorLevel, min(4.46, q.y + dt * q.dy))
  if ((q.y >= 4.46 && q.dy > 0) || (q.y === floorLevel && q.dy < 0)) q.dy = 0
  const slack = pulley - q.y - eyeLevel
  const weight = 9.81 / slack
  const damp = lock ? 12.11 : q.y < floorLevel + 0.111 ? 4.32 : 1.414
  for (let j = 0; j < 2; j++) {
    const p = j ? 'z' : 'x',
      v = j ? 'dz' : 'dx',
      r = j ? 'v' : 'u',
      w = j ? 'dv' : 'du'
    q[v] = lerp(q[v], (a * axis[j]) / reach, 1 - exp(-dt * (lower ? 7.4 : 5.32)))
    const next = q[p] + q[v] * dt
    q[p] = bound(next, limit[j])
    if (next !== q[p]) q[v] = 0
    // A viscous tag line restrains sway without cancelling inertia.
    q[w] += dt * ((q[p] - q[r]) * weight - damp * q[w] + 0.51 * q[v])
    q[r] += q[w] * dt
    const boundAt = j === 0 ? 3.707 : 3.819
    if (abs(q[r]) > boundAt) {
      q[r] = bound(q[r], boundAt)
      q[w] *= -0.111
    }
  }
  if (!lock && lower && q.y <= floorLevel + 0.012) {
    q.y = floorLevel
    q.release = true
    q.dy = 0
    if (gap(q) <= 0.614 && drift(q) <= 0.715) award(q)
    else {
      q.tip = gap(q) > 0.614 ? 'Off the mark' : 'Let the swing settle'
      q.fail = 1.762
      q.sound++
    }
  }
}
export function workShift(q, dt, axis, lower) {
  const n = max(1, Math.ceil(dt * 120))
  for (let j = 0; j < n; j++) if (!q.finished) stroke(q, dt / n, axis, lower)
  return q
}
export const gantryVertex = `
    if(stretch.w<=-6.&&stretch.w>=-10.) {
      int index=int(detail.w)*2;
      vec4 travel=gantry[index],stop=gantry[index+1];
      if(stretch.w==-6.)at.z+=travel.y;
      else if(stretch.w==-7.)at.xz+=travel.xy;
      else if(stretch.w==-8.) {
        at.xz+=mix(travel.zw,travel.xy,at.y);
        at.y=mix(stop.x+${eyeLevel},${pulley},at.y);
      }else if(stretch.w==-9.){
        at.xz+=travel.zw;
        at.y+=stop.x;
      }else at.xz+=stop.yz;
    }
`
