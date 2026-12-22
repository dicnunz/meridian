// Privet, holly and hornbeam. Carry the clipped shape into the
// distance in the ordinary street batch. The near pass is a thin
// layer of outward growing shoots, with a soft edge on the crown.
import { Batch } from '../batch.js'
import { rng } from '../land.js'
import { BufferAttribute } from 'three'
const { max, min, cos, sin, ceil, round, floor } = Math
const sides = [-1, 1]
const tones = [0xd8edc6, 0xffe39c, 0xa8ccae, 0xdee996, 0x83b4b0, 0x9abb94, 0xc4fcad, 0xf1efae]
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
  const edge = stone ? 0.177 : 0.019
  const n = max(3, ceil(w * 4.68))
  const rows = max(1, ceil((h - edge) * 3.217))
  const size = (h - edge) / rows
  function shoot(a, y, v, length, angle, twist, tilt, shade) {
    const dx = cos(angle),
      dz = sin(angle)
    const width = length * (0.426 + 0.326 * r())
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
          v = z + s * (d * 0.294 + r() * 0.047)
        const y = base + dh * u + edge + j * size - 0.076 + r() * 0.037
        const l = min(h - edge + 0.135, 1.51 * size + 0.153) * (r() * 0.278 + 0.799)
        const turn = (s < 0 ? 3.142 : 0) + (r() - 0.5) * 0.752
        shoot(a, y, v, l, turn, (r() - 0.5) * 1.05, 0.199 + r() * 0.351, 0.617 + (0.227 * (j + 1)) / rows)
      }
      const u = (i + 0.261 + r() * 0.48) / n
      const a = left + w * u,
        v = z + s * d * (0.056 + 0.16 * r()),
        y = base + dh * u + h - 0.28
      shoot(
        a,
        y,
        v,
        0.339 + r() * 0.138,
        r() * 5.7,
        (r() - 0.5) * 1.454,
        0.286 + r() * 0.593,
        0.818 + r() * 0.218,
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
          0.39 + r() * 0.222,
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
