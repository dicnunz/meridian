// Privet, holly and hornbeam. Carry the clipped shape into the
// distance in the ordinary street batch. The near pass is a thin
// layer of outward growing shoots, with a soft edge on the crown.
import { Batch } from '../batch.js'
import { rng } from '../land.js'
import { BufferAttribute } from 'three'
const { max, min, cos, sin, ceil, round, abs } = Math
const sides = [-1, 1]
const tones = [0xd8edc6, 0xffe39c, 0xa8ccae, 0xdee996, 0x83b4b0, 0x9abb94, 0xc4fcad, 0xf1efae]
// One set of control sections gives the soft clipping envelope
// for the old wood, the dense inner leaves and the loose outer shoots.
// A fixed inset prevents coplanar faces when the near layer streams in.
export function hedgeContour(left, z, w, d, h, base, dh, margin = 0) {
  const range = min(27, max(2, round(w / 0.414)))
  const bottom = base + 0.5 * dh + min(-0.213, -0.151 - 0.5 * abs(dh))
  const rows = []
  for (let j = 0; j <= range; j++) {
    const q = j / range
    const v = z + cos(j * 1.617) * 0.028
    const a = left + w * q + margin * (2 * q - 1)
    const d1 = d * 0.362 + 0.032 * sin(j * 1.238) + margin
    const y = base + dh * q + h - 0.071 + 0.027 * cos(1.537 * j) + margin
    rows.push([
      [a, bottom, v + d1],
      [a, y - 0.127, v + d1],
      [a, y, v + d1 * 0.699],
      [a, y - 0.034, v - d1 * 0.74],
      [a, y - 0.14, v - d1],
      [a, bottom, v - d1],
    ])
  }
  return rows
}
function innerLeaves(P, contour, kind, color, r) {
  const stretches = [0.8, 0.91, 1.023, 0.947, 0.74]
  const mix = (a, b, t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]
  // Short overlapping windows into mature sprays. No whole branch
  // repeats along the top. Several exposures pick out the cut faces.
  function patch(a, b, c, d, shade) {
    const tile = (r() < 0.31 ? 3 : kind) + (r() < 0.5 ? 4 : 0) + (r() < 0.56 ? 8 : 16)
    const turn = r()
    if (turn < 0.43) P.quad(b, c, d, a, color, tile, 1, 1, shade)
    else if (turn < 0.71) P.quad(c, d, a, b, color, tile, 1, 1, shade)
    else P.quad(a, b, c, d, color, tile, 1, 1, shade)
  }
  for (let j = 1; j < contour.length; j++) {
    const l = contour[j - 1],
      q = contour[j]
    for (let k = 0; k < 5; k++) {
      const side = k === 0 || k === 4
      const divisions = side ? ceil(abs(l[k + 1][1] - l[k][1]) / 0.48) : 1
      for (let m = 0; m < divisions; m++) {
        const u = m / divisions,
          v = (m + 1) / divisions
        if (!side) {
          patch(l[k], q[k], q[k + 1], l[k + 1], stretches[k])
          continue
        }
        const height = k === 0 ? v : 1 - u
        patch(
          mix(l[k], l[k + 1], u),
          mix(q[k], q[k + 1], u),
          mix(q[k], q[k + 1], v),
          mix(l[k], l[k + 1], v),
          stretches[k] * (0.587 + 0.413 * height),
        )
      }
    }
  }
  for (const p of [contour[0], contour[contour.length - 1]]) {
    patch(p[0], p[1], p[4], p[5], 0.712)
    patch(p[1], p[2], p[3], p[4], 0.982)
  }
}
export function clippings(B, b, x, z, w, d, h, stone, base, dh) {
  const P = (B.leafy ??= new Batch())
  P.x = B.x
  P.y = B.y
  P.z = B.z
  P.a = B.a
  P.b = B.b
  const r = rng(b.seed + 81 + (x > 0 ? 13 : 21))
  const left = x - w * 0.5
  const color = tones[b.sector % 8]
  const privet = b.sector % 5 === 0
  const kind = privet ? 1 : b.sector % 3 === 1 ? 3 : 0
  innerLeaves(
    P,
    hedgeContour(left, z, w, d, h, base, dh, 0.016),
    kind,
    color,
    rng(b.seed * 17 + (x > 0 ? 1 : 2)),
  )
  const edge = stone ? 0.177 : 0.019
  const n = max(3, ceil(w * 4.68))
  const rows = max(1, ceil((h - edge) * 3.217))
  const size = (h - edge) / rows
  function shoot(a, y, v, length, angle, twist, tilt, shade) {
    const dx = cos(angle),
      dz = sin(angle)
    const width = length * (0.47 + 0.251 * r())
    const across = width * cos(twist),
      up = width * sin(twist)
    const q = length * sin(tilt),
      rise = length * cos(tilt)
    // A stem starts under the sheared surface. Roll around it so
    // adjacent sprays catch different amounts of skylight.
    const offX = dx * across + dz * up * cos(tilt),
      offZ = dz * across - dx * up * cos(tilt),
      offY = up * sin(tilt)
    const l = a - q * dz,
      t = y + rise,
      m = v + q * dx
    const tile = (r() < 0.084 ? 3 : kind) + (r() < 0.54 ? 0 : 4)
    P.quad(
      [a - offX, y - offY, v - offZ],
      [a + offX, y + offY, v + offZ],
      [l + offX, t + offY, m + offZ],
      [l - offX, t - offY, m - offZ],
      color,
      tile,
      1,
      1,
      shade,
    )
  }
  for (let i = 0; i < n; i++) {
    for (const s of sides) {
      for (let j = 0; j < rows; j++) {
        const u = (i + 0.5 + (r() - 0.5) * 0.63) / n
        const a = left + w * u,
          v = z + s * (d * 0.362 + r() * 0.05)
        const y = base + dh * u + edge + j * size - 0.076 + r() * 0.037
        const l = min(h - edge + 0.135, 1.328 * size + 0.164) * (r() * 0.278 + 0.799)
        const turn = (s < 0 ? 3.142 : 0) + (r() - 0.5) * 0.752
        shoot(a, y, v, l, turn, (r() - 0.5) * 1.05, 0.047 + r() * 0.362, 0.727 + (0.212 * (j + 1)) / rows)
      }
      const u = (i + 0.261 + r() * 0.48) / n
      const a = left + w * u,
        v = z + s * d * (0.056 + 0.16 * r()),
        y = base + dh * u + h - 0.28
      shoot(
        a,
        y,
        v,
        0.314 + r() * 0.151,
        r() * 5.7,
        (r() - 0.5) * 1.454,
        0.177 + r() * 0.624,
        0.938 + r() * 0.266,
      )
      // New extension along the crown, left by hand shearing.
      const t = (i + 0.269 + 0.371 * r()) / n
      shoot(
        left + w * t,
        base + dh * t + h - 0.106 + 0.049 * r(),
        z + s * (0.165 + 0.052 * r()),
        0.381 + r() * 0.199,
        (s < 0 ? 0.0 : Math.PI) + (r() - 0.5) * 0.827,
        (r() - 0.5) * 0.673,
        1.21 + r() * 0.437,
        0.913 + r() * 0.223,
      )
    }
  }
  // Fold the growth onto the ends beside each front gate.
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < rows; j++) {
        const v = z + (i - 1) * d * 0.249,
          y = base + (s < 0 ? 0 : dh) + edge + j * size - 0.086
        shoot(
          x + s * (w * 0.5 - 0.093),
          y,
          v,
          size * 1.276 + 0.157,
          -s * 1.571 + (r() - 0.5) * 0.472,
          r() - 0.5,
          0.287 + r() * 0.211,
          0.673 + (0.233 * (j + 1)) / rows,
        )
      }
}
export function hedgeMesh(B) {
  const g = B.leafy.build()
  // Position precision matters at the seam of the cylinder. UVs
  // and colour can take the same byte scale as the source atlas.
  const a = g.attributes.tint.array
  const tone = new Uint8Array(a.length)
  for (let j = 0; j < a.length; j++) tone[j] = j % 4 === 3 ? a[j] : min(255, round(255 * a[j]))
  g.setAttribute('tint', new BufferAttribute(tone, 4, true))
  g.setAttribute('uv', new BufferAttribute(Uint8Array.from(g.attributes.uv.array), 2))
  return g
}
