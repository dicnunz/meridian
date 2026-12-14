import { patch, pipe, turned, pathOf } from '../craft.js'
import { bell } from './survey.js'
import { C, M, PI, tau, arc, blade, circle, flash, globeLamp, jewel, spline, plate, stud } from './iron.js'

const pi = PI * 0.5
const a = 15,
  b = bell.rise,
  y = bell.course
const point = (t, r = 0, z = 0) => [(a + r) * Math.sin(t), y + (b + r) * Math.cos(t), z]
const radial = (t, r, z = 0) => point(t, r, z)
const positions = (n = 17, start = -48) => Array.from({ length: n }, (_, i) => [0, 0, start + i * 6])
function bow(B, offset, width, depth, c, m, z = 0, n = 36) {
  arc(B, 0, y, z, a + offset, b + offset, width, depth, -pi, pi, c, m, n)
}
function girder(B) {
  // Riveted double-chord Polonceau frame, upright hanger at every
  // third junction and toggled cross-braces between the rafters.
  bow(B, 0.123, 0.16, 0.458, C.night, M.iron)
  bow(B, -0.081, 0.216, 0.138, C.iron, M.iron)
  bow(B, -0.231, 0.112, 0.39, C.rail, M.iron)
  bow(B, -1.448, 0.226, 0.287, C.iron, M.iron)
  bow(B, -1.59, 0.066, 0.388, C.sage, M.iron)
  for (let i = 0; i <= 24; i++) {
    const t = (i / 12 - 1) * pi,
      t1 = ((i + 1) / 12 - 1) * pi
    const top = radial(t, -0.224),
      foot = radial(t, -1.409)
    blade(B, top, foot, 0.161, i % 3 === 0 ? 0.139 : 0.083, C.rail, M.iron)
    if (i === 24) break
    const link = radial(0.5 * (t + t1), -1.42)
    blade(B, top, link, 0.108, 0.089, C.iron, M.iron)
    blade(B, link, radial(t1, -0.224), 0.108, 0.089, C.iron, M.iron)
    if (i % 3 === 1) {
      const q = radial((t + t1) * 0.5, -0.611)
      circle(B, ...q, 0.231, 0.062, 0.101, C.brass, M.brass, 10)
      B.beam(q, link, 0.052, C.copper, M.brass)
    }
  }
  for (const side of [-1, 1]) {
    // Haunches descend beyond the spring line and split onto the
    // two leaves of the pilaster capital.
    B.box(14.83 * side, 12.55, 0, 0.37, 1.54, 0.446, C.iron, M.iron)
    blade(B, [13.521 * side, 13.254, 0], [14.89 * side, 10.676, 0], 0.262, 0.23, C.iron, M.iron)
    blade(B, [13.533 * side, 13.21, 0], [14.824 * side, 12.243, 0], 0.17, 0.121, C.rail, M.iron)
    B.box(14.818 * side, 12.004, 0, 0.55, 0.139, 0.551, C.brass, M.brass)
    circle(B, 14.34 * side, 12.049, 0, 0.254, 0.057, 0.122, C.copper, M.brass, 10)
    B.beam([14.813 * side, 11.48, 0], [18.347 * side, 12.178, 0], 0.151, C.iron, M.iron)
    B.beam([26.83 * side, 9.109, 0], [24.111 * side, 11.16, 0], 0.167, C.iron, M.iron)
    blade(B, [14.773 * side, 12.763, 0], [27.4 * side, 10.808, 0], 0.268, 0.33, C.iron, M.iron)
    blade(B, [14.883 * side, 12.564, 0], [27.4 * side, 10.626, 0], 0.353, 0.084, C.rail, M.iron)
    for (let k = 0; k < 3; k++) {
      const px = 15.193 + k * 0.84,
        py = 12.52 - (px - 15.21) * 0.147
      blade(B, [px * side, py, 0], [(px + 0.81) * side, 11.563 + k * 0.18, 0], 0.101, 0.112, C.iron, M.iron)
    }
  }
}
// Secondary gold reveal and high-level droplets, only struck against
// the primary yoke where the wire is wide enough to resolve on screen.
function ornament(B) {
  bow(B, -1.532, 0.042, 0.334, C.brass, M.brass, 0, 42)
  for (let i = -5; i <= 5; i++) {
    const t = (i * pi) / 6
    const q = point(t, -1.411)
    for (let k of [-1, 1]) {
      const s = t + 0.025 * k
      B.beam(point(s, -1.434, 0.008), point(t, -2.014, 0), 0.043, C.copper, M.brass)
    }
    B.beam(q, point(t, -2.105, 0), 0.061, C.brass, M.brass)
    jewel(B, ...point(t, -2.098, 0), 0.088, 0.115, C.bright, M.brass, 6, 3)
  }
}
function decklights(B) {
  for (const k of [-1, 1]) {
    const q = point(k * 0.534, -1.37)
    const j = [q[0], 13.2, 0]
    // A suspended enamel bell with copper band and a frosted globe.
    B.beam(q, j, 0.039, C.night, M.iron)
    B.beam([q[0], q[1] - 0.5, 0], [q[0], q[1] - 0.99, 0], 0.09, C.brass, M.brass)
    const x = q[0]
    turned(
      B,
      x,
      12.938,
      0,
      [
        [0.616, 0],
        [0.609, 0.081],
        [0.275, 0.221],
        [0.171, 0.358],
        [0.128, 0.54],
        [0.085, 0.561],
      ],
      C.tide,
      M.iron,
      12,
    )
    turned(
      B,
      x,
      12.924,
      0,
      [
        [0, 0],
        [0.619, 0],
        [0.626, 0.057],
      ],
      C.brass,
      M.brass,
      12,
    )
    globeLamp(B, x, 12.834, 0, 0.244)
  }
}
function pane(B, a, b, c, d, w, h, colour = C.pane, type = M.pane) {
  B.quad(a, b, c, d, colour, type, w, h)
}
function vault(glass, rails, lath) {
  // Three strips at the ridge are omitted for an operable lantern.
  const count = 36,
    off = 2
  for (let i = -count / 2; i <= count / 2; i++) {
    if (Math.abs(i) < off) continue
    const t = (PI * i) / count,
      s = (PI * (i + 1)) / count
    const q = (t, z, r = 0.256) => point(t, r, z)
    const edge = i % 2 === 0
    for (let j = -48; j < 48; j += 24) {
      rails.beam(q(t, j - 0.273), q(t, j + 24.273), edge ? 0.118 : 0.075, edge ? C.rail : C.sage, M.iron)
      if (i % 4 == 0) rails.beam(q(t, j, 0.178), q(t, j + 24, 0.178), 0.083, C.brass, M.brass)
    }
    if (i >= count / 2 || i === -off) continue
    for (let j = -48; j < 48; j += 6) {
      const p = q(t, j),
        r = q(s, j),
        l = Math.hypot(p[0] - r[0], p[1] - r[1])
      pane(glass, p, r, q(s, j + 6), q(t, j + 6), l, 6, Math.abs(i + 0.5) > 14 ? C.sky : C.pane)
    }
    // Intermediate muntins run the short way across the sheet.
    for (const z of [-1.5, 0, 1.5]) lath.beam(q(t, z), q(s, z), 0.058, C.sage, M.iron)
  }
  const u = point((2 * PI) / count, 0.256)
  for (const k of [-1, 1]) {
    const x = k * u[0]
    for (let j = -48; j < 48; j += 12) {
      rails.box(x, u[1], j + 6, 0.322, 0.328, 12, C.iron, M.iron)
      flash(rails, x, u[1] - 0.184, j + 6, 0.297, 0.071, 12)
      rails.box(x, 27.022, j + 6, 0.248, 0.237, 12, C.iron, M.iron)
      for (let r = 0; r < 4; r++) rails.box(x, 26.476, j + 3 * r, 0.121, 1.468, 0.13, C.rail, M.iron)
      // Glazed ventilator and raised pitched cap.
      pane(glass, [x, u[1], j], [x, u[1], j + 12], [x, 27.1, j + 12], [x, 27.1, j], 12, 1.29)
      pane(glass, [x, 27.11, j], [x, 27.11, j + 12], [0, 28.24, j + 12], [0, 28.24, j], 12, 2.91, C.sky)
      for (let i = 0; i < 4; i++)
        rails.beam([x, 27.122, j + 3 * i], [0, 28.236, j + 3 * i], 0.161, C.iron, M.iron)
    }
    for (let r = 0; r < 4; r++) {
      const h = 26.041 + 0.252 * r
      lath.box(x + k * 0.068, h, 0, 0.098, 0.088, 6, C.sage, M.iron)
    }
  }
  rails.box(0, 28.23, 0, 0.35, 0.31, 96.67, C.copper, M.copper)
  flash(rails, 0, 28.4, 0, 0.44, 0.091, 96.9)
  for (const k of [-1, 1]) {
    const top = (t, z) => [k * t, 12.933 - (t - 15) * 0.1548, z]
    for (let i = 0; i <= 10; i++) {
      const t = 15.17 + ((27.48 - 15.17) * i) / 10
      rails.box(...top(t, 0), 0.1, 0.163, 96.53, C.iron, M.iron)
      if (i === 0) continue
      const s = t - 1.231
      for (let j = -48; j < 48; j += 6)
        pane(glass, top(s, j), top(t, j), top(t, j + 6), top(s, j + 6), 1.246, 6)
    }
    // Copper trough and gutter drains.
    for (const t of [15.17, 27.475]) {
      rails.box(...top(t, 0), 0.401, 0.32, 96.85, C.rail, M.iron)
      const [x, h] = top(t, 0)
      flash(rails, x, h + 0.183, 0, 0.428, 0.084, 96.891, C.copper)
    }
    for (const z of [-1.5, 0, 1.5]) lath.beam(top(15.17, z), top(27.48, z), 0.054, C.sage, M.iron)
  }
}
// Bracing under the glass in alternating bays. The shadows descend
// across the floor through the day.
function tendons(B) {
  for (const k of [-1, 1]) {
    for (const i of [4, 12]) {
      const p = (i, z) => point(((PI * i) / 36) * k, 0.033, z)
      B.beam(p(i, -3), p(i + 4, 3), 0.057, C.rail, M.iron)
      B.beam(p(i, 3), p(i + 4, -3), 0.057, C.rail, M.iron)
    }
    for (const s of [-1, 1])
      B.beam([k * 15.13, 12.758, 3 * s], [k * 21.295, 11.849, -3 * s], 0.065, C.rail, M.iron)
  }
}
export function roof(stock) {
  const bay = positions(16, -45),
    frames = positions()
  girder(stock('bow', { repeat: frames, max: 343 }))
  ornament(stock('fillet', { repeat: frames, max: 56, quick: 0, cast: false }))
  decklights(stock('shade', { repeat: frames.filter((_, i) => i % 2), max: 126 }))
  tendons(stock('anchor', { repeat: bay.filter((_, i) => Math.floor(i / 2) % 2 === 0), max: 173 }))
  const glass = stock('skylight', { glass: true, max: 343, cast: false })
  const rails = stock('sash', { max: 343 })
  vault(glass, rails, stock('muntin', { max: 119, quick: 0, repeat: bay }))
}
