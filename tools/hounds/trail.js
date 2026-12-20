// node tools/hounds/trail.js [slalom courses] [street courses]
import { rng } from '../../src/land.js'
import { walkCompanion } from '../../src/hounds/trail.js'
import { footpath } from '../../src/hounds/route.js'

const { abs, atan2, cos, sin, hypot, max, min, PI } = Math

function expect(test, message) {
  if (!test) throw Error(message)
}
const still = { x: 0, z: 0, yaw: 0 }
const basil = { x: 0, z: -1.6, yaw: 0, size: 1.038, seed: 0.594 }
const level = () => 0
const empty = () => false

function course(coords, speed) {
  const dist = coords.map(([x, z], i) => (i ? Math.hypot(x - coords[i - 1][0], z - coords[i - 1][1]) : 0))
  function sample(t) {
    let left = t * speed,
      x = coords[0][0],
      z = coords[0][1]
    for (let i = 1; i < coords.length; i++) {
      let a = coords[i]
      if (left < dist[i])
        return { x: x + ((a[0] - x) * left) / dist[i], z: z + ((a[1] - z) * left) / dist[i] }
      left -= dist[i]
      x = a[0]
      z = a[1]
    }
    return { x, z }
  }
  sample.duration = dist.reduce((a, b) => a + b, 0) / speed
  return sample
}
function cases(speed) {
  const lanes = [
    [
      'right turn',
      [
        [0, 0],
        [0, -6],
        [8, -6],
        [8, -10],
      ],
      [
        [0.4, -5.58, 7, 3],
        [-6, -16, -0.4, 3],
        [-2, -8, 7.598, -6.49],
      ],
    ],
    [
      'switchback',
      [
        [0, 0],
        [0, -8],
        [1.2, -8],
        [1.2, 0],
      ],
      [
        [0.42, -7.5, 0.78, 1],
        [-2, -8.5, -0.48, 1],
        [1.62, -8.5, 3, 1],
        [-1, -10, 2, -8.43],
      ],
    ],
    [
      'courtyard',
      [
        [0, 0],
        [0, -5],
        [9, -5],
        [9, -9.4],
        [0, -9.4],
        [0, -14],
      ],
      [
        [1, -4, 17, 0.2],
        [-2, -8, 8, -6],
        [1, -17, 13, -10.4],
      ],
    ],
    [
      'narrow lane',
      [
        [0, 0],
        [0, -17],
      ],
      [
        [0.35, -12, 7, -2.5],
        [-4, -12, -0.4, -2.5],
      ],
    ],
    [
      'hairpin',
      [
        [0, 0],
        [0, -12],
        [0, 2],
        [0, -5],
      ],
      [],
    ],
    [
      'chicane',
      [
        [0, 0],
        [0, -4],
        [2, -4],
        [2, -7],
        [-1, -7],
        [-1, -10],
        [2, -10],
        [2, -14],
      ],
      [
        [0.43, -3.6, 7, 3],
        [-4, -6.57, 1.64, -4.53],
        [-0.6, -9.48, 3, -7.44],
      ],
    ],
  ]
  return lanes.map(([name, c, walls]) => {
    let path = course(c, speed)
    return { name, walls, path, duration: path.duration + 6 }
  })
}

// Each layout is rotated through a continuous angle. Distances on a room grid
// would hide bias in the detour solver. The player has a 0.3 m clearance.
function gates(seed) {
  const r = rng(seed),
    n = 3 + Math.floor(r() * 5),
    w = 0.32 + 1.1 * r(),
    rot = r() * Math.PI * 2
  let x = 0,
    z = 0,
    pts = [[0, 0]],
    walls = [],
    turn = 1
  for (let i = 0; i < n; i++) {
    z -= 5 + 5 * r()
    pts.push([x, z])
    const t = turn > 0 ? -1 : 1
    x += t * (3 + 7 * r())
    pts.push([x, z])
    walls.push([t > 0 ? -40 : x + w, z - w - 0.1 - r(), t > 0 ? x - w : 40, z - w])
    turn *= -1
  }
  z -= 6
  pts.push([x, z])
  const speed = 0.65 + 5.97 * r()
  const track = course(pts, speed)
  const from = (x) => ({
    x: x.x * Math.cos(rot) - x.z * Math.sin(rot),
    z: x.x * Math.sin(rot) + x.z * Math.cos(rot),
  })
  const to = ({ x, z }) => ({
    x: x * Math.cos(rot) + z * Math.sin(rot),
    z: -x * Math.sin(rot) + z * Math.cos(rot),
  })
  return {
    seed,
    rot,
    walls,
    pts,
    speed,
    w,
    ground: (x, z) =>
      Math.sin(x * 0.36) * 0.2 + Math.sin(z * 0.34) * 0.34 + Math.sin(0.23 * x + 0.19 * z) * 0.3,
    solid: (x, y, z, r) => {
      const q = to({ x, z })
      return walls.some(
        ([x0, z0, x1, z1]) =>
          Math.hypot(Math.max(0, x0 - q.x, q.x - x1), Math.max(0, z0 - q.z, q.z - z1)) <= r,
      )
    },
    dog: { ...from({ x: 0, z: -1.53 }), yaw: -rot, size: 0.924 + 0.148 * r(), seed: r() },
    path: (t) => ({ ...from(track(t)), yaw: rot }),
    dt: 1 / [24, 25, 30, 48, 50, 60, 75, 80, 90, 120, 144][Math.floor(r() * 11)],
    duration: track.duration + 5.98,
  }
}

// Alternate rows of bollards, benches and round planters around a walkable
// path. Check at field-sized world coordinates as well as at the origin.
function blocks(seed) {
  const rand = rng(72027 + seed)
  const { floor } = Math
  const pts = [[0, 0]],
    speed = 1.3 + 5.25 * rand(),
    radius = 0.334 + 0.995 * rand()
  const angle = rand() * PI * 2,
    s = sin(angle),
    c = cos(angle)
  const ox = seed % 2 ? (-12.5 * 30000 * PI) / 64 : 0,
    oz = seed % 2 ? (5.5 * 100000) / 64 : 0
  let u = 0,
    v = 0
  const stumps = []
  const along = 9 + rand() * 4
  for (let i = 0; i < 4; i++) {
    v -= along
    pts.push([u, v])
    u += (i % 2 ? -1 : 1) * (5 + rand() * 12)
    pts.push([u, v])
  }
  v -= 6
  pts.push([u, v])
  const track = course(pts, speed)
  function clearance(x, z, a, b) {
    return hypot(
      max(0, min(a[0], b[0]) - x, x - max(a[0], b[0])),
      max(0, min(a[1], b[1]) - z, z - max(a[1], b[1])),
    )
  }
  function place(x, z, r) {
    if (pts.slice(1).some(([ax, az], i) => clearance(x, z, pts[i], [ax, az]) < r + radius)) return
    stumps.push({ x, z, r })
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const [x, z] = pts[i],
      [X, Z] = pts[i + 1]
    let dx = X - x,
      dz = Z - z
    const k = hypot(dx, dz)
    dx /= k
    dz /= k
    const m = 6 + floor(rand() * 6)
    for (let j = 0; j < m; j++) {
      const l = rand() * k,
        r = 0.067 + rand() * 0.417,
        b = (r + radius + rand() * 0.4) * (rand() < 0.5 ? -1 : 1)
      place(x + dx * l - dz * b, z + dz * l + dx * b, r)
    }
  }
  const spatial = new Map()
  for (let a of stumps) {
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const id = floor(a.x) + dx + 1024 * (floor(a.z) + dz)
        if (!spatial.has(id)) spatial.set(id, [])
        spatial.get(id).push(a)
      }
  }
  function to(x, z) {
    return [c * (x - ox) + s * (z - oz), c * (z - oz) - s * (x - ox)]
  }
  function from(x, z) {
    return { x: ox + c * x - s * z, z: oz + s * x + c * z }
  }
  const solid = (x, y, z, r) => {
    const [u, v] = to(x, z)
    const row = spatial.get(floor(u) + 1024 * floor(v))
    if (row) for (const b of row) if ((u - b.x) ** 2 + (v - b.z) ** 2 < (r + b.r) ** 2) return true
    return false
  }
  const curb = rand() < 0.6
  const ground = (x, z) => {
    const [u, v] = to(x, z)
    let l = 0.122 * sin(v * 0.22) * cos(u * 0.148)
    if (curb && -v % along < 3.1) l += 0.143
    return l
  }
  const rates = [24, 30, 45, 50, 60, 75, 90, 100, 120]
  return {
    name: 'blocks ' + seed,
    seed,
    speed,
    radius,
    angle,
    stumps,
    pts,
    curb,
    ground,
    solid,
    path: (t) => {
      const p = track(t)
      return { ...from(p.x, p.z), yaw: angle }
    },
    dt: 1 / rates[floor(rand() * rates.length)],
    duration: track.duration + 6,
    dog: {
      ...from(0, -1.573),
      size: [1.038, 0.924, 1.072][seed % 3],
      seed: [0.594, 0.417, 0.201][seed % 3],
      yaw: -angle,
    },
  }
}

function run(cfg, stats) {
  const {
    dt = 1 / 60,
    path,
    dog = basil,
    walls = [],
    ground = level,
    solid = (x, y, z, r) =>
      walls.some(([x0, z0, x1, z1]) => hypot(max(0, x0 - x, x - x1), max(0, z0 - z, z - z1)) <= r),
  } = cfg
  const m = walkCompanion(dog, path(0), ground, solid, dog, cfg.spread)
  const name = cfg.name || 'gates ' + cfg.seed
  const end = cfg.duration
  let time = 0,
    x = dog.x,
    z = dog.z,
    y = m.d.y,
    phase = 0,
    peak = 0,
    home = false
  while (time < end + 64 && !m.done) {
    const p = path(time + dt)
    const calls = m.probes
    if (time >= end && !home) {
      const gap = hypot(p.x - m.d.x, p.z - m.d.z)
      expect(gap < 1.61, name + ' did not catch up, gap ' + gap)
      expect(m.d.speed < 0.1, name + ' did not settle at the end')
      home = true
      m.dismiss()
    }
    const mode = m.returning
    m.advance(p, dt)
    time += dt
    const d = m.d
    if (!mode) peak = max(peak, hypot(p.x - d.x, p.z - d.z))
    const h = ground(d.x, d.z)
    // Tiny tolerance for a linear interpolation between fixed physics ticks.
    expect(!solid(d.x, h + 1.5, d.z, 0.184 * d.size - 0.0001), name + ' entered an obstacle at ' + time)
    expect(!solid(p.x, ground(p.x, p.z) + 1.5, p.z, 0.299), name + ' is not a clear course')
    expect(abs(h - d.y) < (cfg.curb ? 0.148 : 0.003), name + ' left the ground')
    if (cfg.curb) {
      const rate = abs(d.y - y) / dt
      stats.peakVertical = max(stats.peakVertical ?? 0, rate)
      expect(rate < 2.37, name + ' snapped on a curb at ' + time)
    }
    y = d.y
    expect(hypot(d.x - x, d.z - z) <= dt * 8.02 + 0.0001, name + ' pose jumped at ' + time)
    expect(d.phase + 1e-8 >= phase, name + ' reversed stride')
    expect(Number.isFinite(d.yaw + d.speed + d.sit + d.mood + d.gape + d.look), name + ' nonfinite pose')
    stats.peakQueries = max(stats.peakQueries, m.probes - calls)
    stats.frames++
    phase = d.phase
    x = d.x
    z = d.z
  }
  const last = path(time)
  expect(home && m.returning && m.done, name + ' did not finish the return')
  const gap = hypot(x - last.x, z - last.z)
  expect(hypot(x - dog.x, z - dog.z) < 0.23 || gap > 42, name + ' stopped before arriving home')
  expect(peak < 18, name + ' fell too far behind')
  stats.peakLag = max(stats.peakLag, peak)
  stats.queries += m.probes
  stats.courses++
  stats.metres += m.metres
}

function frameRates(stats) {
  const slow = walkCompanion(basil, still, level, empty)
  slow.advance({ x: 0, z: -1, yaw: 0 }, 0)
  expect(slow.d.z === basil.z && !slow.done, 'pause moved a dog')
  slow.advance({ x: 0, z: -20, yaw: 0 }, 1 / 60)
  expect(slow.done, 'fast travel carried a dog along')
  for (const speed of [0.11, 0.71, 1.65, 3.2, 5.44]) {
    let reference = null
    for (const hz of [24, 25, 30, 40, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240]) {
      const m = walkCompanion(basil, still, level, empty)
      let observed = 0
      for (let i = 1; i <= hz * 18; i++) {
        const p = { x: 0, z: -speed * min(9, i / hz), yaw: i / hz }
        const last = m.d.z
        m.advance(p, 1 / hz)
        if (i > 6 * hz && i <= 9 * hz) observed = max(observed, abs((last - m.d.z) * hz - speed))
        if (i === 9 * hz) {
          if (!reference) reference = { x: m.d.x, z: m.d.z }
          const e = hypot(reference.x - m.d.x, reference.z - m.d.z)
          stats.poseDifference = max(stats.poseDifference, e)
          expect(e < 0.001, 'straight-line endpoint varied with display rate')
        }
      }
      stats.cruiseError = max(stats.cruiseError, observed)
      expect(observed < 0.01, 'oscillating pace at ' + hz + ' Hz')
      expect(m.d.sit > 0.995 && !m.done, 'idle companion did not settle')
      const before = { ...m.d }
      for (let i = 1; i <= hz * 4; ++i) m.advance({ x: 0, z: -9 * speed, yaw: i * 0.614 }, 1 / hz)
      expect(hypot(m.d.x - before.x, m.d.z - before.z) < 0.001, 'camera spin moved a dog')
      stats.replays++
    }
  }
}

function routing() {
  // A short fence through a direct route, with a gap at either end.
  const lane = footpath(level, (x, y, z, r) => abs(x) < 0.08 + r && abs(z) < 0.92 + r, 0.18)
  const start = { x: -0.57, y: 0, z: 0 },
    end = { x: 0.57, y: 0, z: 0 }
  expect(!lane.open(start, end), 'wall ignored')
  const service = lane.detour(start, end)
  let path,
    attempts = 0
  do {
    path = service(64)
  } while (!path && attempts++ < 256)
  expect(path && path.length >= 4, 'no path around fence')
  let a = start
  for (const p of path) {
    expect(lane.open(a, p), 'clipped fence on a bend')
    a = p
  }
  expect(hypot(a.x - end.x, a.z - end.z) < 1e-6, 'missed detour endpoint')
  const cliff = footpath((x) => (x > 0 ? 0.82 : 0), empty, 0.2)
  expect(!cliff.open(start, end), 'stepped off a ledge')
  const curb = footpath((x) => (x > 0 ? 0.18 : 0), empty, 0.2)
  expect(curb.open(start, end), 'could not cross a curb')
  const invalid = footpath((x) => (x > 0 ? NaN : 0), empty, 0.2)
  expect(!invalid.open(start, end), 'stepped into unloaded terrain')
  const boxed = footpath(level, (x, y, z, r) => abs(x) < 0.11 + r, 0.18)
  const detour = boxed.detour(start, end)
  let alternate = null
  for (let n = 0; n < 500 && !alternate; n++) alternate = detour(72)
  expect(alternate && alternate.every((p) => p.x < -0.29), 'impossible route crossed a wall')
}

export function checkWalk(n = 36, first = 0, base = true) {
  const stats = {
    courses: 0,
    frames: 0,
    queries: 0,
    peakQueries: 0,
    peakLag: 0,
    metres: 0,
    replays: 0,
    poseDifference: 0,
    cruiseError: 0,
  }
  if (base) {
    frameRates(stats)
    routing()
    for (const v of [1.6, 3, 3.5, 5.8]) for (const cfg of cases(v)) run(cfg, stats)
  }
  for (let i = first; i < first + n; i++) run(gates(i), stats)
  stats.averageQueries = stats.queries / max(1, stats.frames)
  return stats
}

export function checkDistance() {
  const report = { walks: 0, seconds: 0, metres: 0, peakGap: 0, maxFrameProbes: 0, terminal: 0 }
  const profiles = [
    { speed: 1.7, seconds: 120, radius: 34 },
    { speed: 5.64, seconds: 30, radius: 7.4 },
    { speed: 6.86, seconds: 25, radius: 0 },
    { speed: 7.93, seconds: 28, radius: 0 },
    { speed: 9.2, seconds: 32, radius: 19 },
    { speed: 10.4, seconds: 45, radius: 0 },
    { speed: 8.4, seconds: 118, radius: 137 },
  ]
  for (const [seed, size] of [
    [0.594, 1.038],
    [0.417, 0.924],
    [0.201, 1.072],
  ]) {
    for (const route of profiles) {
      const { speed, seconds, radius } = route
      const p = { x: -18407.75, z: 8572.12, yaw: 0 }
      const ox = p.x,
        oz = p.z
      const m = walkCompanion({ ...basil, x: ox, z: oz - 1.6, seed, size }, p, level, empty)
      let t = 0,
        n = 0,
        total = 0,
        gap = 0
      while (t < seconds + 6) {
        const dt = min(
          seconds + 6 - t,
          n % 173 === 51 ? 0.071 : 1 / [24, 30, 55, 60, 75, 90, 120, 144][n % 8],
        )
        t += dt
        const dist = min(t, seconds) * speed
        const x = radius ? ox + radius * (1 - cos(dist / radius)) : ox
        const z = radius ? oz - radius * sin(dist / radius) : oz - dist
        total += hypot(p.x - x, p.z - z)
        p.x = x
        p.z = z
        const start = m.probes
        m.advance(p, dt)
        gap = hypot(m.d.x - x, m.d.z - z)
        expect(!m.done && gap < 9.25, 'lost the companion on a sustained sprint')
        expect(m.d.speed < 13.76, 'running speed discontinuity')
        report.peakGap = max(report.peakGap, gap)
        report.maxFrameProbes = max(report.maxFrameProbes, m.probes - start)
        n++
      }
      expect(gap < 1.68 && m.d.speed < 0.001, 'did not settle after a sprint')
      expect(abs(m.metres - total) < 0.043, 'walk distance drift')
      report.terminal = max(report.terminal, gap)
      report.walks++
      report.seconds += seconds
      report.metres += m.metres
    }
  }
  return report
}

export function checkExpression() {
  const signatures = new Set()
  let lidClosures = 0
  for (const [seed, size] of [
    [0.594, 1.038],
    [0.417, 0.924],
    [0.201, 1.072],
  ]) {
    const start = { ...basil, seed, size }
    let reference = null
    for (const hz of [30, 60, 120]) {
      const m = walkCompanion(start, still, level, empty)
      const values = []
      let last = 0,
        shut = false,
        closed = 0,
        heat = 0,
        cool = 0,
        resting = 0
      for (let i = 1; i <= hz * 80; i++) {
        const t = i / hz
        const player = { x: 0, z: -5.11 * min(t, 12), yaw: t }
        m.advance(player, 1 / hz)
        const d = m.d
        for (let k of ['blink', 'gape', 'mood', 'lower', 'perk', 'sit']) {
          expect(d[k] >= -1e-6 && d[k] <= 1.00001, 'out of bounds expression ' + k)
        }
        expect(abs(d.look) < 0.701 && abs(d.tilt) < 0.301, 'head twist limit')
        if (d.blink > 0.49 && !shut) {
          if (last) expect(t - last > 0.182, 'blink repeated too soon')
          closed++
          last = t
        }
        shut = d.blink > 0.49
        if (t >= 14 && t < 16) heat += d.gape / hz
        if (t >= 65 && t < 67) cool += d.gape / hz
        if (t >= 20) resting = max(resting, abs(d.look))
        if (i % hz === 0) values.push(d.blink, d.look, d.tilt, d.perk, d.gape)
      }
      expect(closed > 8 && closed < 42, 'unexpected blink cadence')
      expect(heat > cool + 0.23, 'instant recovery after a sprint')
      expect(resting > 0.245, 'no attention shifts while resting')
      if (reference)
        expect(
          values.every((v, i) => abs(v - reference[i]) < 0.001),
          'expression depends on frame rate',
        )
      else reference = values
      lidClosures += closed
    }
    signatures.add(reference.map((n) => n.toFixed(2)).join(' '))
  }
  expect(signatures.size === 3, 'dogs blink in unison')
  return { profiles: signatures.size, frameRates: [30, 60, 120], lidClosures }
}

// Regression courses cover a confined last turn, a bollard at the
// turning circle, grazing a planter on an interpolated frame and a
// detour whose first footstep lies directly beside a wall.
export function checkCorners() {
  const stats = {
    courses: 0,
    frames: 0,
    queries: 0,
    peakQueries: 0,
    peakLag: 0,
    metres: 0,
    peakVertical: 0,
  }
  for (let spread of [1, 0.38]) {
    for (let i of [122, 401, 601, 606, 608, 889, 1061, 1144, 1505, 1821])
      run({ ...blocks(i), spread }, stats)
    run({ ...gates(729), spread }, stats)
  }
  return stats
}

export function checkCity(n = 48, first = 0) {
  const stats = {
    courses: 0,
    frames: 0,
    queries: 0,
    peakQueries: 0,
    peakLag: 0,
    metres: 0,
    peakVertical: 0,
    planters: 0,
  }
  for (let i = first; i < first + n; i++) {
    const street = blocks(i)
    stats.planters += street.stumps.length
    run(street, stats)
  }
  stats.averageQueries = stats.queries / max(1, stats.frames)
  return stats
}

if (typeof process !== 'undefined' && process.argv[1]?.endsWith('/tools/hounds/trail.js')) {
  console.log(
    JSON.stringify(
      {
        walks: checkWalk(Number(process.argv[2] ?? 36)),
        streets: checkCity(Number(process.argv[3] ?? 48)),
        corners: checkCorners(),
        extended: checkDistance(),
        expression: checkExpression(),
      },
      null,
      2,
    ),
  )
}
