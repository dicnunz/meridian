import { spheres } from './ephemeris.js'
const { abs, min, max, cos, sin, PI, hypot, round } = Math
export const trim = (x, a, b) => max(a, min(b, x))
export const mod1 = (t) => t - Math.floor(t)
export const rad = PI / 180
export const entries = [
  ...spheres,
  {
    name: 'Sun',
    index: 8,
    code: '☉',
    radius: 695700,
    day: 25.38,
    year: 0,
    tilt: 7.25,
    diameter: '1,391,400 km',
    gravity: 274,
    scale: 1,
    spin: 1 / 96,
    desc: 'The bright edge beyond the disk is a trace of hot plasma. This is a simulated view through a solar filter. Never point a telescope at the Sun without proper equipment.',
  },
]
export const focusRings = [44, 66, 54, 38, 59, 71, 62, 43, 51]
const pitch = [-7, 12, 14, -16, 4, 22, 12, -19, 3]
const bearing = [0.47, 0.6, 0.938, 0.165, 0.26, 0.82, 0.76, 0.42, 0.21]
const phase = [65, 50, 59, 56, 29, 56, 39, 46, 16]
const touch = [
  [-0.023, 0.021],
  [0.018, -0.047],
  [0.013, 0.016],
  [-0.055, 0.045],
  [0.032, -0.058],
  [-0.012, 0.007],
  [-0.046, 0.032],
  [0.042, 0.023],
  [0, 0],
]
export const bestKey = 'meridian.observatory.survey.2'
export const plates = [
  ['Last quarter', 'Set the light to 90° for a half disk.', (s) => abs(s.phase - 90) <= 4],
  ['Beneath the veil', 'Switch from clouds to radar.', (s) => s.special],
  ['Syzygy', 'Turn on the Moon. Catch it passing in front of Earth.', (s) => s.special && crossing(s)],
  ['Southern winter', 'Tilt the view below −40° to see the south pole.', (s) => s.angle <= -40],
  [
    'A little world',
    'Turn on the moons. Catch one of them over the planet.',
    (s) => s.special && crossing(s),
  ],
  ['On a knife edge', 'Tilt the rings to within 4° of edge-on.', (s) => abs(s.angle) <= 4],
  [
    'Midnight sun',
    'Tilt the view above 45°. Set the light below 30°.',
    (s) => s.angle >= 45 && s.phase < 30,
  ],
  ['Ice crescent', 'Turn the light past 115° for a thin crescent.', (s) => s.phase > 115],
  ['A place in the Sun', 'Collect a sharp solar plate.', () => true],
]
// Inclined orbits at compressed radii. Ratios are simplified
// to integer multiples so the entire arrangement repeats on
// the same dial. The inner three keep the 4:2:1 resonance.
const lanes = [
  [3.21, 1, -0.5, -0.164, 0.047, 0.27271],
  [2.41, 8, -4, -0.032, 0.038, 0.0401],
  [3.01, 4, 0.238, -0.036, 0.01, 0.0338],
  [3.94, 2, 0.67, -0.031, 0.031, 0.0587],
  [5.15, 1, 0.057, -0.028, 0.013, 0.0539],
]
export function moonPose(s, i) {
  const [r, v, a, b, d, radius] = lanes[s.id === 2 ? 0 : i + 1]
  const t = 2 * PI * (v * s.transit + a),
    x = sin(t) * r,
    z = cos(t) * r
  return [x * cos(b) - z * sin(d) * sin(b), x * sin(b) + z * sin(d) * cos(b), z * cos(d), radius]
}
function crossing(s) {
  const count = s.id === 2 ? 1 : 4
  for (let i = 0; i < count; i++) {
    const [x, y, z, r] = moonPose(s, i)
    if (z > 0 && hypot(x, y) < (s.id === 4 ? 0.96 : 1) - r * 0.4) return true
  }
  return false
}
export function dimensions(id, angle) {
  // Planet radius measured in fraction of the height of a 3:2 plate.
  if (id === 5) {
    const theta = entries[5].tilt * rad,
      h = Math.sin(angle * rad)
    const u = Math.sin(theta),
      v = cos(theta)
    return min(0.661 / (2.39 * hypot(v, u * h)), 0.441 / (2.39 * hypot(u, v * h)), 0.41)
  }
  return id === 8 ? 0.354 : 0.409
}
export function plate(id, reset = false) {
  const [x, y] = touch[id]
  return {
    id,
    x: reset ? 0 : x,
    y: reset ? 0 : y,
    angle: pitch[id],
    phase: phase[id],
    spin: bearing[id],
    focus: focusRings[id] + (reset ? 0 : [-13, 12, 4, -17, -11, 9, 16, -12, 0][id]),
    zoom: reset ? 1 : [0.88, 0.94, 1, 0.92, 1.092, 0.941, 0.863, 1.073, 1][id],
    ev: 0,
    transit: 0.097,
    cloud: 0,
    running: true,
    special: false,
  }
}
export function bounds(s) {
  s.x = trim(s.x, -0.619, 0.619)
  s.y = trim(s.y, -0.419, 0.419)
  s.spin = mod1(s.spin)
  s.transit = mod1(s.transit)
  s.cloud = mod1(s.cloud)
  s.angle = trim(s.angle, -79, 79)
  s.phase = trim(s.phase, 0, 159)
  s.focus = trim(s.focus, 0, 100)
  s.ev = trim(s.ev, -2, 2)
  s.zoom = trim(s.zoom, 0.42, 3.28)
  return s
}
export function exposure(s) {
  const error = abs(s.focus - focusRings[s.id]),
    center = hypot(s.x, s.y),
    size = abs(s.zoom - 1)
  const a = min(1, max(0, (error - 2) / 21)),
    b = min(1, max(0, (center - 0.017) / 0.133)),
    c = min(1, max(0, (size - 0.034) / 0.29)),
    d = min(1, max(0, (abs(s.ev) - 0.71) / 1.26))
  const score = round(100 - 37 * a - 26 * b - 24 * c - 13 * d)
  const pass = score >= 90
  const [name, challenge, meets] = plates[s.id]
  const note =
    a > 0.0
      ? 'Focus ' + (s.focus > focusRings[s.id] ? 'down' : 'up')
      : b > 0.001
        ? 'Drag to centre'
        : c > 0
          ? 'Zoom ' + (s.zoom < 1 ? 'in' : 'out')
          : d > 0
            ? 'Adjust exposure'
            : 'Aligned'
  return {
    score,
    pass,
    detail: meets(s),
    master: meets(s) && pass,
    note,
    name,
    challenge,
    errors: [a, b, c, d],
  }
}
export function advancePlate(s, dt) {
  if (!s.running) return
  const p = entries[s.id]
  s.spin = mod1(s.spin + dt * p.spin * 0.187)
  s.cloud = mod1(s.cloud + dt * 0.00118)
  s.transit = mod1(s.transit + dt / (s.id === 4 ? 221 : 58))
}
function loadOne(s, i) {
  if (!s || s.id !== i) return
  const obj = plate(i)
  for (let field of Object.keys(obj)) {
    if (typeof obj[field] === 'number') {
      if (!Number.isFinite(s[field])) return
      obj[field] = s[field]
    } else obj[field] = s[field] === true
  }
  obj.running = false
  const b = bounds(obj)
  return { ...b, ...exposure(b) }
}
export function readPlates() {
  let source
  try {
    source = JSON.parse(localStorage.getItem(bestKey))
  } catch {}
  return entries.map((p, i) => loadOne(source?.[i], i))
}
export function takePlate(book, s) {
  const old = book[s.id]
  const frame = { ...s, ...exposure(s), running: false }
  const fresh =
    !old || (!old.master && frame.master) || (old.master === frame.master && old.score <= frame.score)
  let written
  if (fresh) {
    book[s.id] = frame
    try {
      localStorage.setItem(bestKey, JSON.stringify(book))
      written = true
    } catch {
      written = false
    }
  }
  return { frame, fresh, written }
}
export function standing(book) {
  return {
    complete: book.slice(0, 8).filter((p) => p?.pass).length,
    master: book.slice(0, 8).filter((p) => p?.master).length,
  }
}
