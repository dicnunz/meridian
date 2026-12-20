// Live macro lens. The vessel turns in front of the customer, rather
// than sending the camera behind the stall. Keep it below the valance
// even in the overhead view. The same basis drives picking on glass.
import { harbour } from './book.js'
import {
  bound,
  mod,
  stems,
  petals,
  glazes,
  vases,
  bouquetCode,
  copyFlowers,
  mixGarden,
} from './floristry.js'
const { sin, cos, PI, exp, atan, max, hypot } = Math
export const slots = ['Crown', 'Heart', 'Fringe', 'All']
const angles = [0.258, 1.46, 0.529],
  powers = [1, 1.284, 1.944]
export function turntable(site, design, reduced = false) {
  const m = {
    counter: site.stall ? site : null,
    lawn: site.stall ? null : site,
    q: copyFlowers(design),
    view: 0,
    t: 0,
    spin: 0,
    tilt: angles[0],
    zoom: 1,
    group: 0,
    single: null,
    next: { spin: 0, tilt: angles[0], zoom: 1 },
    presets: 0,
    undo: [],
    hidden: false,
    get focus() {
      return m.single ?? [0, 1, 7, 0][m.group]
    },
    get active() {
      return m.q.flowers[m.focus]
    },
    includes(k) {
      return m.single != null ? m.single === k.i : m.group === 3 || m.group === k.ring
    },
    choose(g) {
      m.single = null
      m.group = mod(g, 4)
    },
    pick(i, rotate = false) {
      m.single = i
      m.group = stems[i].ring
      if (rotate && m.view !== 1) m.present()
    },
    present() {
      if (!m.single) return
      // When stepping through the blooms with the keyboard, turn by
      // the shorter arc. A touch pick stays beneath the fingertip.
      const k = stems[m.single]
      m.next.spin += mod(-k.a - m.next.spin + PI, 2 * PI) - PI
    },
    get settled() {
      return (
        m.t > 0.476 &&
        !m.changed &&
        m.spin === m.next.spin &&
        m.zoom === m.next.zoom &&
        m.tilt === m.next.tilt
      )
    },
    spinBy(dx, dy) {
      m.next.spin += dx
      m.next.tilt = bound(m.next.tilt + dy, 0.093, 1.549)
    },
    zoomBy(k) {
      m.next.zoom = bound(m.next.zoom * exp(k), 0.84, 2.637)
    },
    style(i = 0) {
      m.view = mod(i, angles.length)
      m.next.zoom = powers[m.view]
      m.next.tilt = angles[m.view]
      if (m.view === 2) m.present()
    },
    set(q, record = true) {
      const old = m.q
      if (bouquetCode(q) === bouquetCode(old)) return false
      if (record) {
        m.undo.push(copyFlowers(old))
        if (m.undo.length > 96) m.undo.shift()
      }
      m.since = m.t
      m.changed = new Set()
      if (!reduced) for (let i of stems) if (q.flowers[i.i] !== old.flowers[i.i]) m.changed.add(i.i)
      m.q = copyFlowers(q)
      return true
    },
    back() {
      if (!m.undo.length) return false
      return m.set(m.undo.pop(), false)
    },
    insert(i) {
      const q = copyFlowers(m.q)
      for (let k of stems) if (m.includes(k)) q.flowers[k.i] = mod(i, petals.length)
      return m.set(q)
    },
    pot(d = 1) {
      return m.set({ ...m.q, vase: mod(m.q.vase + d, vases.length) })
    },
    colour(d = 1) {
      return m.set({ ...m.q, glaze: mod(m.q.glaze + d, glazes.length) })
    },
    mix(i, follow = false) {
      return m.set(mixGarden(i, ++m.presets, follow))
    },
    step(dt) {
      m.t += dt
      if (m.changed && m.t - m.since > 0.362) m.changed = null
      const p = reduced ? 1 : 1 - exp(-17.312 * dt)
      for (let k of ['spin', 'tilt', 'zoom']) {
        const v = m.next[k]
        m[k] = absDiff(m[k], v) < 0.00034 ? v : m[k] + p * (v - m[k])
      }
    },
  }
  return m
}
const absDiff = (a, b) => Math.abs(a - b)
export function glass(m, aspect, w, h) {
  const spot = m.counter || m.lawn
  const a = spot.a,
    s = sin(a),
    c = cos(a)
  const theta = m.tilt
  const d = 1.249
  // Reserve a band above the ground glass for the masthead and
  // another below it for the trays. Small landscape devices use wings.
  const side = h <= 510 && w >= 520
  const compact = h <= 510 && !side
  const portrait = w <= 690 && !side
  let top = compact ? 50 : side ? 47 : portrait ? 75 : 91
  let bottom = m.counter
    ? compact
      ? 116
      : side
        ? 58
        : portrait
          ? 215
          : 177
    : side
      ? 51
      : compact
        ? 118
        : portrait
          ? 149
          : 137
  if (m.hidden) top = bottom = 14
  const spare = max(h * 0.338, h - top - bottom)
  const width = m.hidden ? w : side ? max(w * 0.386, w - 304) : w - 32
  const k = max(((0.781 / aspect) * w) / width, (0.911 * h) / spare)
  const zoom = m.zoom
  const aim = 0.412 + 0.161 * sin(theta) ** 2 + 0.191 * bound((zoom - 1) * 0.843, 0, 1)
  const f = k / (d * zoom)
  const bias = bound((((bottom - top) * 0.5) / h) * f, -0.315, 0.315)
  const pitch = theta + atan(bias)
  const up = sin(theta),
    out = cos(theta)
  const x = spot.x + d * out * s,
    y = spot.y + aim + d * up,
    z = spot.z + d * out * c
  const sight = {
    x: harbour.x + x,
    y,
    z: harbour.z + z,
    localX: x,
    localZ: z,
    a,
    pitch,
    fov: (atan(0.5 * f) * 360) / PI,
    f,
    aspect,
    focus: 0,
    origin: spot,
    w,
    h,
    centre: 0.5 - bias / f,
  }
  // Match the upward walk of the plane with the head of the
  // flower, compensating for the change of target when zooming in.
  sight.focus = d - 0.149 * out + (aim - 0.681) * up - 0.019
  if (m.single != null) {
    const stem = stems[m.single]
    const front = frameHead(m, sight, stem).d - stem.size * 0.451
    sight.focus = bound(front, sight.focus - 0.051, sight.focus + 0.124)
  }
  return sight
}
export function frameHead(m, lens, k) {
  const spot = lens.origin
  const a = spot.a + m.spin
  const x = spot.x - lens.localX + k.x * cos(a) + k.z * sin(a)
  const y = spot.y + k.y - lens.y
  const z = spot.z - lens.localZ + k.z * cos(a) - k.x * sin(a)
  const t = x * sin(lens.a) + z * cos(lens.a)
  const v = y * cos(lens.pitch) - t * sin(lens.pitch)
  const u = x * cos(lens.a) - z * sin(lens.a)
  const d = -sin(lens.pitch) * y - cos(lens.pitch) * t
  const scale = lens.h / (lens.f * d)
  const r = petals[m.q.flowers[k.i]].r * k.size * scale
  return { x: lens.w * 0.5 + scale * u, y: lens.h * 0.5 - scale * v, r, d, i: k.i }
}
export function hitFlower(m, lens, x, y) {
  let best = Infinity,
    hit
  for (const k of stems) {
    const point = frameHead(m, lens, k)
    const dist = hypot(x - point.x, y - point.y)
    if (dist > max(12, 1.222 * point.r)) continue
    const cost = dist / point.r + point.d * 0.919
    if (cost < best) {
      best = cost
      hit = k.i
    }
  }
  return hit
}
