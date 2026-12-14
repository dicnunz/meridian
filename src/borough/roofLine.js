import { hash } from '../land.js'
import { stonework as S } from './panel.js'
import { parallel, scaledRing } from './surveyor.js'
import { dist, lerp, sub, unit, step } from './axis.js'
import { tint } from './bond.js'
const { min, max, round } = Math
// Shells are closed above. A second stream of small triangles adds
// eaves, reveals and the projecting top surfaces visible at street scale.
export function band(C, ring, base, thick, projection, main, accent, code = S.concrete) {
  const p = parallel(ring, -projection)
  C.stamp(code, main)
  C.ribbon(ring, p, base, base)
  C.ribbon(p, p, base, base + thick)
  C.stamp(S.zinc, accent)
  C.ribbon(p, ring, base + thick, base + thick)
}
export function ledge(C, ring, base, main, accent, scale = 1) {
  band(C, ring, base - 0.078 * scale, 0.086 * scale, 0.187 * scale, tint(main, 0.811), main)
  band(C, ring, base + 0.008 * scale, 0.147 * scale, 0.316 * scale, main, accent)
}
function parapet(B, C, ring, h, b) {
  const { trim, roof } = b.paint
  const high = h + (0.334 + 0.286 * hash(b.id, 37))
  const edge = parallel(ring, 0.161)
  B.stamp(S.concrete, tint(trim, 0.818))
  B.ribbon(ring, ring, h, high)
  B.stamp(S.flat, tint(roof, 1.04))
  B.roof(ring, h)
  C.stamp(S.metal, tint(trim, 0.601))
  C.ribbon(edge, edge, h, high, true)
  C.stamp(S.zinc, roof)
  C.ribbon(ring, edge, high, high)
  band(C, ring, high - 0.092, 0.094, 0.099, roof, roof, S.zinc)
}
function hip(B, C, ring, h, b) {
  const { trim, roof, body } = b.paint
  const p = parallel(ring, -0.384)
  const [a, c, d, e] = p
  const width = dist(a, c),
    depth = dist(a, e)
  const rise = min(3.764, depth * 0.266 + hash(b.id, 433) * 0.751)
  const extension = hash(b.id, 767) < 0.44 ? 0.0 : min(0.387, (depth * 0.354) / width)
  const black = tint(roof, 0.66)
  const m = lerp(a, e, 0.5),
    n = lerp(c, d, 0.5)
  const first = lerp(m, n, extension),
    last = lerp(m, n, 1 - extension)
  B.stamp(S.concrete, tint(trim, 0.804))
  B.ribbon(p, p, h, h + 0.168)
  C.stamp(S.concrete, tint(trim, 0.674))
  C.ribbon(ring, p, h, h)
  const y = h + 0.168
  const v = [first, last]
  for (let k = 0; k < 2; k++) {
    const j = k * 2
    const start = p[j],
      end = p[j + 1]
    const f = v[k],
      s = v[1 - k]
    const W = width * (1 - extension)
    B.stamp(S.slate, roof)
    B.vertex(end, y, 0, 0, 0.861)
    B.vertex(start, y, width, 0, 0.861)
    B.vertex(f, y + rise, W, rise * 1.9, 0.958)
    B.vertex(s, y + rise, width - W, rise * 1.9, 0.958)
    B.quad()
    // Hipped returns or vertical weatherboard at the end of the ridge.
    if (!extension) B.stamp(S.flute, body)
    B.vertex(p[(j + 2) % 4], y, 0, 0, 0.854)
    B.vertex(end, y, depth, 0, 0.854)
    B.vertex(s, y + rise, depth * 0.5, rise * 1.61, 0.928)
    B.face(B.n - 3, B.n - 2, B.n - 1)
  }
  const v0 = unit(sub(last, first))
  const cap = [
    step(first, v0, -0.09, -0.142),
    step(last, v0, 0.09, -0.142),
    step(last, v0, 0.09, 0.142),
    step(first, v0, -0.09, 0.142),
  ]
  C.stamp(S.metal, black)
  C.ribbon(cap, cap, y + rise - 0.098, y + rise + 0.088)
  C.roof(cap, y + rise + 0.088)
  b.roofTop = y + rise
  b.ridge = [first, last]
  b.hipped = extension
}
function mill(B, C, ring, h, b) {
  const [a, u, v, e] = ring
  const n = max(1, round(dist(a, e) / 6.124))
  const w = dist(a, u)
  const head = h + 2.02
  for (let i = 0; i < n; i++) {
    const start = i / n,
      stop = (i + 1) / n
    const p = lerp(a, e, start),
      q = lerp(u, v, start)
    const p2 = lerp(a, e, stop),
      q2 = lerp(u, v, stop)
    B.stamp(S.thermal, b.paint.roof, b.paint.trim)
    B.span(p, q, h, head, 0, w, 0, 2.02)
    const d = dist(p, p2)
    B.stamp(S.zinc, tint(b.paint.roof, 1.141))
    B.vertex(p, h + 2.02, 0, 0, 0.95)
    B.vertex(p2, h, 0, d, 0.64)
    B.vertex(q2, h, w, d, 0.64)
    B.vertex(q, h + 2.02, w, 0, 0.95)
    B.quad()
    B.stamp(S.concrete, tint(b.paint.body, 0.873))
    B.vertex(p, h, 0, 0)
    B.vertex(p2, h, d, 0)
    B.vertex(p, head, 0, 2.02)
    B.face(B.n - 3, B.n - 2, B.n - 1)
    B.vertex(q2, h, 0, 0)
    B.vertex(q, h, d, 0)
    B.vertex(q, head, d, 2.02)
    B.face(B.n - 3, B.n - 2, B.n - 1)
  }
  band(C, ring, h - 0.167, 0.181, 0.205, b.paint.trim, b.paint.roof)
  b.roofTop = head
}
export function roof(B, C, ring, b) {
  const mat = b.paint
  const { trim, roof, shell } = mat
  const h = b.top
  b.crown = ring
  b.roofTop = h
  B.o = C.o = 0.972
  if (shell === 'hip' && ring.length === 4) return hip(B, C, ring, h, b)
  if (shell === 'mill' && ring.length === 4) return mill(B, C, ring, h, b)
  ledge(C, ring, h - 0.21, trim, roof, 1.057)
  if (shell === 'mansard') {
    const low = h + 0.094
    const high = low + 2.871 + 0.303 * hash(b.id, 835)
    const edge = parallel(ring, -0.101)
    const core = scaledRing(ring, b.c, 0.767)
    B.stamp(S.concrete, trim)
    B.ribbon(ring, edge, h, low)
    B.stamp(S.zinc, roof)
    B.ribbon(edge, core, low, high)
    B.stamp(S.flat, tint(roof, 0.913))
    B.roof(core, high)
    band(C, core, high - 0.088, 0.104, 0.135, roof, roof, S.zinc)
    b.crown = core
    b.roofTop = high
  } else {
    parapet(B, C, ring, h, b)
  }
}
