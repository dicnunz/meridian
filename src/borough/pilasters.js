import { housePlan } from './suites/census.js'
import { hash } from '../land.js'
import { step } from './axis.js'
import { rectangle, parallel, profile, local } from './surveyor.js'
import { tint } from './bond.js'
import { stonework as S } from './panel.js'
import { course, box } from './crowns.js'
import { sunRoom } from './tier.js'
import { specimen } from './planting.js'
const { min, max, abs, round, floor, cos, sin } = Math
const warm = 0xd39759,
  limestone = 0xdeceb0,
  white = 0xe4e1d7,
  sage = 0x496e69,
  gun = 0x44535c,
  peach = 0xbe815a,
  old = 0x634b39,
  amber = 0xf2b96e,
  sky = 0xa1d9ea

function returnBand(B, ring, h, t, r, paint, metal = S.enamel, cap = 0) {
  const edge = parallel(ring, -r)
  B.stamp(metal, paint)
  B.ribbon(ring, edge, h, h)
  B.ribbon(edge, edge, h, h + t)
  if (cap) B.stamp(S.metal, cap)
  B.ribbon(edge, ring, h + t, h + t)
  return edge
}
// Flutes brighten the sunward edge and continue through several
// floors. Half a bay of glazed return is left clear beside each one.
function fins(B, D, b, q, ring, low, high, final, suite) {
  const style = b.role,
    n = ring === b.ring ? b.shape[q.i].bays : max(1, round(q.w / b.paint.pitch))
  if (q.w < 2.2) return
  const bronze = style === 'bronze'
  const fin = style === 'fin'
  const glass = style === 'glass'
  const point = b.type === 'wedge'
  const observatory = sunRoom(b)
  const warmWhite = b.lot === 110 || b.lot === 85
  const tone = observatory
    ? 0xb8c2b6
    : bronze
      ? 0x976637
      : warmWhite
        ? white
        : b.lot === 108
          ? 0x437576
          : glass
            ? b.paint.trim
            : fin
              ? b.paint.body
              : limestone
  const mode = bronze ? S.bronze : glass || fin ? S.enamel : S.concrete
  const mod = q.w / n
  const thickness = glass ? 0.101 : fin ? 0.187 : bronze ? 0.246 : 0.288
  for (let i = 0; i <= n; i++) {
    const end = i === 0 || i === n
    const dominant = end || i % (point ? 3 : fin || bronze ? 2 : 4) === 0
    const scale = dominant ? 1.47 : 0.79
    if ((point || glass) && !dominant && !observatory) continue
    const color = dominant ? tone : tint(tone, 0.817)
    const displacement =
      dominant && fin
        ? warmWhite
          ? 0.893
          : 0.719
        : fin || bronze
          ? 0.386
          : observatory
            ? 0.348
            : dominant
              ? 0.349
              : 0.289
    const width = thickness * scale
    const k = i * mod - q.w * 0.5 + (i === 0 ? 1 : i === n ? -1 : 0) * width * 0.609
    const lip = 0.222 * dominant + 0.102
    const short =
      suite && final && q.i === suite.face && abs(k) < housePlan.windowWidth * 0.5 + width * 0.75
    const y = short ? suite.top + 0.073 : high - (final ? 0.083 : lip)
    const start = low + (final ? 0.183 : 0.121)
    if (y < start + 0.895) continue
    let p = local(q, k, displacement * 0.523)
    let edge
    if (dominant && fin) {
      let turn = step([0, 0], q.along, cos(0.284), sin(0.284))
      edge = rectangle(p, width, 1.309 * displacement, turn)
    } else edge = rectangle(p, width, displacement * 1.196, q.along)
    // The deepest blades are visible from across the water.
    let beam = dominant && (b.levels >= 24 || point || fin) ? B : D
    box(beam, edge, start, y - start, color, mode)
    if (dominant && (fin || bronze || observatory || point)) {
      const light = observatory
        ? i === 0
        : bronze
          ? end || i === 2
          : point
            ? end && b.lot === 111
            : b.lot === 108
              ? i % 4 === 0
              : end
      let accent = light
        ? observatory
          ? 0x91d8c9
          : bronze || point
            ? amber
            : b.lot === 108
              ? 0xf7c884
              : sky
        : bronze
          ? warm
          : white
      const outer = rectangle(local(q, k, displacement * 1.128), min(0.128, width * 0.637), 0.047, q.along)
      const metal = light ? S.light : S.enamel
      box(D, outer, start + 0.589, y - start - 0.863, accent, metal)
    }
  }
}
function braces(B, C, b, shape, low, high, first) {
  const count = max(1, round((high - low) / 25.1))
  const mod = (high - low) / count
  for (let q of shape) {
    if (q.w < 9) continue
    let groups = max(1, round(q.w / 13.67))
    for (let j = 0; j < groups; j++) {
      let u0 = q.w * (j / groups - 0.5) + 0.338,
        u1 = q.w * ((j + 1) / groups - 0.5) - 0.338
      let spine = q.w * ((j + 0.5) / groups - 0.5)
      for (let i = 0; i < count; i++) {
        const y1 = low + i * mod + 0.069,
          y2 = y1 + mod - 0.121
        for (let side of [u0, u1]) {
          let v = i % 2 === 0 ? spine : side,
            k = i % 2 === 0 ? side : spine
          const a = rectangle(local(q, v, 0.493), 0.479, 0.523, q.along)
          const d = rectangle(local(q, k, 0.493), 0.436, 0.507, q.along)
          course(B, a, y1, d, y2, 0xc6c3ad, S.enamel)
          const p = rectangle(local(q, v, 0.771), 0.237, 0.086, q.along)
          const t = rectangle(local(q, k, 0.771), 0.237, 0.086, q.along)
          course(C, p, y1 + 0.041, t, y2 - 0.048, 0xb99151, S.bronze)
        }
      }
    }
  }
}
function hangingGarden(C, b, sides, y, width, floorIndex) {
  for (let q of sides) {
    if (q.w < 6.4) continue
    let full = max(1, floor((q.w - 1.1) / 3.82))
    for (let i = 0; i < full; i++) {
      const seed = hash(b.id, q.i + floorIndex * 61, i + 257)
      if (seed < 0.319) continue
      const u = q.w * ((i + 0.5) / full - 0.5)
      const w = min(3.462, q.w / full - 0.579)
      const p = local(q, u, width - 0.558)
      if (sunRoom(b) && p[0] < 183 && Math.abs(p[1] + 35.874) < 5) continue
      const edge = rectangle(p, w, 0.698, q.along)
      box(C, edge, y + 0.139, 0.518, tint(b.paint.trim, 0.803), S.concrete)
      if (seed > 0.749) {
        let p = local(q, u, width - 0.655)
        b.groves.push(specimen(p, y + 0.604, 5 + 4 * (i % 2), 3.471, 3.091 + 2.267 * seed, seed, 0, q.yaw))
      } else {
        for (let k = -1; k <= 1; k++) {
          const center = local(q, u + k * w * 0.307, width - 0.591)
          const shape = 3 + 4 * ((i + k + 1) % 3)
          const hue = hash(i, floorIndex * 37 + k, b.id)
          b.groves.push(
            specimen(
              center,
              y + 0.585,
              shape,
              1.669 + 0.648 * seed,
              2.131 + 1.771 * hue,
              seed,
              0,
              q.yaw + 0.671 * k,
            ),
          )
        }
      }
    }
  }
}
function deck(B, C, b, ring, shape, i, y, r, col) {
  // Cantilevered tray, drainage edge, planted buffer, laminated
  // screen and bronze cap. A plant is never drawn on the hanging edge.
  const glass = b.role !== 'honey'
  const edge = returnBand(B, ring, y - 0.241, 0.402, r, col, glass ? S.enamel : S.concrete, 0x7f7868)
  const bar = parallel(edge, 0.141)
  C.stamp(S.thermal, glass ? 0x769b91 : 0xb4a287)
  C.ribbon(bar, bar, y + 0.157, y + 0.972)
  C.ribbon(bar, bar, y + 0.157, y + 0.972, true)
  returnBand(C, bar, y + 0.947, 0.104, 0.091, glass ? gun : old)
  hangingGarden(C, b, shape, y, r, i)
}
// Most of the mass is shared through the whole hierarchy. Details
// that are thinner than a bay are cut as one stream with its own culling.
export function surround(B, C, b, ring, first, last, next, suite) {
  if (b.type !== 'tower' && b.type !== 'wedge') return
  const { role, levels, lot } = b
  const point = b.type === 'wedge',
    hero = sunRoom(b)
  const glass = role === 'glass',
    bronze = role === 'bronze',
    fin = role === 'fin'
  const planted = role === 'terrace' || lot === 122 || hero
  const h = b.interval,
    base = b.base + b.lobby
  let low = base + first * h,
    high = base + last * h
  const shape = profile(ring)
  b.groves ??= []
  B.o = C.o = 0.924
  if (!planted || hero || lot === 122) {
    for (let q of shape) fins(B, C, b, q, ring, low, high, !next, suite)
  }
  const deco = point || role === 'honey'
  const line = deco
    ? tint(b.paint.trim, 1.016)
    : bronze
      ? peach
      : hero
        ? sage
        : fin
          ? lot === 110
            ? white
            : b.paint.trim
          : b.paint.trim
  for (let j = first + 1; j < last; j++) {
    if (suite && !next && j === last - 1) continue
    const y = base + j * h
    const garden = planted && !hero && (lot === 122 ? j % 4 === 0 : j % 2 === 1)
    if (garden) {
      const width = role === 'terrace' ? 1.828 : 1.543
      deck(B, C, b, ring, shape, j, y, width, lot === 122 ? limestone : white)
    } else if (role === 'terrace') {
      returnBand(C, ring, y - 0.16, 0.42, 1.181, 0xcee0d7)
    } else if (lot === 122 || (!planted && role === 'honey')) {
      if (j % 3 === 0) returnBand(C, ring, y - 0.213, 0.365, 0.554, line, S.concrete)
    } else if (point) {
      if (j % 4 === 0 || j === last - 1 || j === first + 1) {
        const a = returnBand(C, ring, y - 0.178, 0.317, 0.528, line, S.concrete)
        returnBand(C, a, y - 0.018, 0.063, 0.183, 0x887968, S.bronze)
      }
    } else if (glass) {
      if (hero || j % 2 === 0) {
        const rim = returnBand(C, ring, y - 0.164, hero ? 0.317 : 0.247, hero ? 0.72 : 0.483, line)
        if (hero && j % 4 === 0) returnBand(C, rim, y - 0.137, 0.093, 0.051, 0xa79563, S.bronze)
      }
    } else if (fin) {
      if ((j + lot) % 3 === 0) returnBand(C, ring, y - 0.127, 0.194, 0.318, line)
    } else if (bronze && j % 5 === 0) returnBand(C, ring, y - 0.201, 0.32, 0.491, old, S.bronze)
  }
  if (hero) {
    braces(B, C, b, shape, low, high, first)
    if (next && first === 0) returnBand(B, ring, high - 0.262, 0.352, 0.82, white)
    else if (next) deck(B, C, b, ring, shape, last, high, 1.682, white)
  }
  if (!next && hero) {
    let a = returnBand(B, ring, b.top - 1.423, 1.321, 1.96, sage)
    returnBand(B, a, b.top - 0.296, 0.397, 0.314, limestone)
    returnBand(C, a, b.top - 0.621, 0.148, 0.076, 0x87dac5, S.light)
  }
  if (next && !hero) {
    let k = bronze ? 0.86 : deco ? 0.741 : fin ? 0.522 : 0.868
    const rim = returnBand(B, ring, high - 0.727, 0.411, k, line, bronze ? S.bronze : S.enamel)
    returnBand(
      C,
      rim,
      high - 0.511,
      0.096,
      0.048,
      bronze ? warm : fin ? frostBlue : line,
      (bronze || fin) && levels > 14 ? S.light : S.enamel,
    )
  }
  B.o = 0.714
}
const frostBlue = 0xabced9
