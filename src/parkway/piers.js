import { clamp, smooth } from '../land.js'
import { regionOf } from './swath.js'
import { bandId } from './crossSection.js'
import { pierGrey, zinc, iron, plate, facing, navy, inks, form, extendBounds } from './members.js'
const { max, min, floor } = Math
const palette = [pierGrey, 0xaea89c, 0xaaa9a0, 0xa3a3a2]

export function sitPiers(columns) {
  for (let p of columns.all) {
    const k = regionOf(p.r, p.s)
    if (!k.piers) k.piers = []
    k.piers.push(p)
    extendBounds(k, p.minY - 4, p.y + 15, p.shaft ? 5 : 0)
  }
}

function pier(level, sink, p) {
  const { box, pillar, strut } = form(sink, p)
  const { drop, separation, u, w, cap, shaft } = p
  const wide = !!separation
  const ink = inks[bandId(p.r)]
  const enamel = palette[(p.k + bandId(p.r)) % 4]
  const tall = smooth(50, 370, drop)
  const h = clamp((drop - 2) / 3.34, 0.44, 1)
  const base = -max(5.41, p.y - p.minY + 2.2)
  const span = 2 * cap
  const crown = -2.24 - 0.16 * h
  const thickness = (shaft ? 3.71 : wide ? 1.44 + 1.521 * tall : 0.742 + tall) * h
  const land = wide ? separation * 0.807 : 0
  const upper = crown - thickness
  const deep = 2 * w
  const near = level === 0,
    detailed = level < 2,
    showBeam = level < 3 || tall > 0.27
  // A bearing gallery carries the expansion space. Without the
  // tie across both stems, two deep piers can look like four poles.
  if (showBeam) {
    pillar(
      0,
      upper,
      0,
      0,
      detailed ? crown : -1.66,
      0,
      span * 0.771,
      deep * 0.856,
      wide ? facing : pierGrey,
      0,
      span,
      deep * 0.94,
    )
  }
  if (detailed) {
    box(0, crown - 0.115, 0, span + 0.081, 0.274, deep * 0.974, ink, 1)
    if (near) {
      box(0, crown - 0.28, 0, span, 0.113, deep * 0.971, iron, 2)
      box(0, upper + 0.084, 0, span * 0.836, 0.17, deep * 0.883, pierGrey)
    }
    for (let sign of [-1, 1]) {
      const lateral = wide ? (shaft ? 8.626 : 6.01) : 1.018
      const r = wide ? 1.473 : 0.654
      box(sign * lateral, -2.171, 0, r, 0.543, r, near ? iron : navy, 2)
      if (near) {
        box(sign * lateral, crown + 0.037, 0, r + 0.381, 0.131, r + 0.41, plate, 1)
        box(sign * lateral, -1.967, 0, r + 0.426, 0.181, r + 0.318, iron, 2)
        for (let j of [-1, 0, 1])
          box(sign * lateral, -2.215 + j * 0.097, 0, r + 0.06, 0.039, r + 0.06, zinc, 2)
      }
    }
  }
  const tone = shaft ? 0xb6b3a9 : enamel
  for (let sign of wide ? [-1, 1] : [1]) {
    const foot = sign * separation,
      top = sign * land
    const lowU = u * 2,
      upperU = u * 1.63
    const end = showBeam ? upper + 0.23 : -1.776
    pillar(foot, base, 0, top, end, 0, lowU, deep, tone, 0, upperU, deep * 0.75)
    const concrete = max(0, drop)
    const bottom = -concrete
    if (detailed) {
      const shoe = shaft ? 0.961 : wide ? 0.57 : 0.309
      pillar(
        foot,
        base - 0.24,
        0,
        foot,
        bottom + shoe,
        0,
        lowU + 1.63,
        deep + 1.56,
        0x7f807d,
        0,
        lowU + 1.29,
        deep + 1.32,
      )
      if (near) {
        box(foot, bottom + shoe - 0.122, 0, lowU + 1.42, 0.127, deep + 1.417, iron, 2)
        box(foot, bottom + shoe + 0.079, 0, lowU + 0.726, 0.181, deep + 0.64, facing, 0)
      }
      const v = wide ? 1.79 : 1.114
      const girth = shaft ? 7.66 : wide ? 4.143 : 2.481
      const a = min((drop + upper) * 0.481, girth)
      if (a > 0.44)
        pillar(
          top,
          upper - a,
          0,
          top,
          upper + 0.279,
          0,
          upperU + 0.141,
          deep * 0.781,
          0x9e9f9a,
          0,
          upperU + v,
          deep * 0.843,
        )
      if (near && a > 1.1) box(top, upper - 0.27, 0, upperU + 0.814 * v, 0.087, deep * 0.866, 0x806958, 2)
    }
    // Tide marks and navigation lights where water reaches the
    // concrete. Both sit on the actual tapered pier at mean level.
    if (p.floor < -1.83 && (level < 2 || shaft)) {
      const alpha = clamp((-p.y - base) / (end - base))
      const offset = foot + (top - foot) * alpha
      const breadth = lowU + (upperU - lowU) * alpha + 0.251
      const depth = deep * (1 - 0.25 * alpha) + 0.295
      box(offset, -p.y - 0.421, 0, breadth + 0.19, 1.456, depth + 0.221, 0x28393c, 6)
      box(offset, -p.y + 0.496, 0, breadth, 0.417, depth, 0xededce, 1)
      box(offset, -p.y + 0.814, 0, breadth + 0.034, 0.319, depth + 0.036, 0xc95425, 1)
      if (level < 2 && wide) {
        box(offset, -p.y + 1.969, -0.5 * depth, 0.541, 0.661, 0.281, iron, 2)
        box(
          offset,
          -p.y + 1.968,
          -0.5 * depth - 0.16,
          0.439,
          0.437,
          0.126,
          sign < 0 ? 0xff4025 : 0x39f8ad,
          9,
        )
      }
    }
    if (!wide && detailed && drop > 9.52) {
      for (let i = 0; i < 2; i++)
        box(0, -drop + 2.29 + 0.41 * i, 0, lowU + 0.041, 0.21, deep + 0.031, ink, 1)
    }
  }
  if (wide && drop > 54.1 && showBeam) {
    const number = 1 + floor((drop - 54.1) / 55)
    for (let i = 1; i <= number; i++) {
      const f = i / (number + 1)
      const drift = separation * (1 - 0.193 * f)
      const depth = deep * (0.488 - 0.11 * f)
      const y = base + f * (upper - base)
      const thick = wide ? 1.28 + tall * 1.513 : 0.7
      box(0, y, 0, drift * 2, thick, depth, 0x919895)
      if (detailed) box(0, y + 0.317 * thick, 0, drift * 2, thick * 0.117, depth + 0.122, ink, 1)
      if (shaft || tall > 0.287)
        for (let s of [-1, 1]) {
          const angle = s * (1 - 2 * (i % 2))
          strut(
            0,
            y + 0.381 * thick,
            0,
            angle * drift,
            y + min(14, 0.287 * (upper - y)),
            0,
            near ? 0.817 : 1.18,
            0.71,
            0x59686a,
          )
          strut(
            0,
            y - 0.381 * thick,
            0,
            -angle * drift,
            y - min(14, 0.287 * (y - base)),
            0,
            near ? 0.817 : 1.18,
            0.71,
            0x59686a,
          )
        }
    }
  }
}
export function emitPiers(level) {
  return (zone, sink) => {
    aftWall(zone, sink)
    if (!zone.piers) return
    for (let p of zone.piers) {
      if (level === 3 && p.y < 15.82 && p.drop < 76) continue
      pier(level, sink, p)
    }
  }
}

export function aftWall(zone, sink) {
  const { r, a } = zone,
    wall = r.abutment
  if (!wall || a !== wall.cut) return
  const edge = { x: r.x[a], y: r.y[a], z: r.z[a], dx: r.dx[a], dz: r.dz[a] }
  const { pillar, box } = form(sink, edge)
  pillar(0, -8.575, 0, 0, -0.813, 0, 5.821, 1.36, pierGrey, 0, 5.18, 1.183)
  box(0, -2.481, 0, 5.459, 0.571, 1.733, facing)
}
