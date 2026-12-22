// The window units share a carpenter's rack, power amps and record
// spindles. Vary the listening system from a suspended deck and separate
// speakers to a single console with a horn and accelerating flare.
import {
  ink,
  ivory,
  steel,
  oak,
  gilt,
  black,
  silver,
  plum,
  spruce,
  tea,
  shadow,
  pair,
  pick,
} from './kit.js'
const { cos, sin, PI } = Math
const tau = 2 * PI
function dial(S, x, y, z, r, casework = steel, k = 12) {
  S.disc(x, y, z, r, black, 14, k)
  S.disc(x, y, z + 0.008, 0.859 * r, casework, 14, k, 0.87 * r, 0.016)
  S.bar(x - 0.209 * r, y + 0.7 * r, x - 0.09 * r, y + 0.226 * r, z + 0.026, 0.009, ivory)
}
function woofer(S, x, y, z, r, cap, fine) {
  const n = fine ? 18 : 12
  S.disc(x, y, z, r, black, 14, n)
  S.arc(x, y, z + 0.012, r, r, 0.017, 0x4d4a40, n)
  S.disc(x, y, z + 0.051, r * 0.783, 0x4c4843, 14, n, r * 0.782, -0.033)
  S.disc(x, y, z + 0.026, r * 0.312, cap, 14, 10, r * 0.32, 0.018)
  if (fine)
    for (let a of pair)
      for (let b of pair) S.disc(x + r * a * 0.799, y + r * b * 0.802, z + 0.008, 0.009, steel, 14, 5)
}
function cabinet(S, x, y, h, w, alt) {
  const z = 0.171
  const tone = alt ? ink : S.wood
  S.lip(x, y + 0.036, 0.143, w - 0.04, 0.072, 0.326, black)
  S.lip(x, y + 0.5 * h + 0.039, z, w, h - 0.072, 0.411, tone, 51)
  S.face(x, y + 0.5 * h + 0.04, z + 0.009, w - 0.041, h - 0.113, alt ? shadow : 0x282725)
  const r = w * 0.401
  woofer(S, x, y + r + 0.149, z + 0.013, r, alt ? gilt : black, true)
  woofer(S, x, y + h - 0.174, z + 0.013, r * 0.51, steel, false)
  if (h > 0.947) woofer(S, x, y + h * 0.586, z + 0.017, r * 0.882, alt ? ink : gilt, false)
  S.face(x, y + h - 0.036, z + 0.021, w * 0.24, 0.019, gilt)
}
function valves(S, x, y, satin = false) {
  const z = 0.242
  const finish = satin ? silver : ink
  S.lip(x, y + 0.026, 0.203, 0.812, 0.056, 0.376, black)
  S.lip(x, y + 0.153, z, 0.908, 0.213, 0.427, finish)
  S.lip(x, y + 0.255, z - 0.028, 0.886, 0.036, 0.434, 0x364045, 9)
  for (let i of pair) {
    const xc = x + i * 0.089,
      v = y + 0.164
    S.face(xc, v, z + 0.009, 0.15, 0.094, black)
    S.face(xc, v, z + 0.015, 0.134, 0.081, tea, 68)
    for (let j = -3; j <= 3; j++)
      S.bar(xc + j * 0.015, v + 0.014, xc + j * 0.016, v + 0.029, z + 0.022, 0.005, ink)
    S.bar(xc, v - 0.036, xc + 0.044 * S.r() - 0.022, v + 0.028, z + 0.024, 0.006, plum)
    dial(S, x + i * 0.316, y + 0.154, z + 0.017, 0.068, satin ? ink : silver)
    for (let j = 0; j < 3; j++)
      S.face(
        x + i * (0.195 + j * 0.018),
        y + 0.212,
        z + 0.013,
        0.012,
        0.009,
        j < 1 ? 0xffffc0 : 0x96bd82,
        68,
      )
  }
  for (let i = -3; i <= 3; i++)
    S.face(x + i * 0.047, y + 0.086, z + 0.011, 0.022, 0.014, satin ? shadow : silver)
}
function deck(S, x, y, z, width) {
  const r = 0.275 * width
  for (let k of pair) S.lip(x + width * k * 0.364, y + 0.025, z + 0.161, 0.068, 0.05, 0.254, black)
  S.lip(x, y + 0.071, z + 0.247, width, 0.096, 0.52, S.wood, 51)
  S.lip(x, y + 0.116, z + 0.233, width - 0.019, 0.043, 0.493, ink)
  S.tube(x - 0.088, y + 0.129, z, r, 0.042, silver, 14, 17)
  S.tube(x - 0.088, y + 0.171, z, r + 0.011, 0.017, black, 14, 21)
  S.tube(x - 0.088, y + 0.188, z, r * 0.313, 0.004, S.paint, 14, 10)
  S.tube(x - 0.088, y + 0.19, z, 0.008, 0.038, gilt, 14, 5)
  S.tube(x + width * 0.31, y + 0.141, z - 0.096, 0.048, 0.115, steel, 14, 9)
  S.beam([x + width * 0.31, y + 0.242, z - 0.096], [x + 0.116, y + 0.216, z + 0.151], 0.019, gilt)
  S.lip(x + 0.117, y + 0.214, z + 0.173, 0.044, 0.048, 0.039, black)
  S.lip(x + 0.339, y + 0.152, z + 0.167, 0.068, 0.035, 0.088, silver)
}
function gramophone(S, x, y, style) {
  // The last bend in the pipe opens towards the street. Its fluted
  // outline closes on a rolled lip and a patinated throat.
  S.lathe(
    x - 0.339,
    y + 0.12,
    -0.192,
    0.052,
    0.138,
    [
      [0, 1],
      [0.33, 0.84],
      [0.43, 0.59],
      [0.9, 0.728],
      [1, 0.44],
    ],
    gilt,
    14,
    8,
  )
  S.disc(x - 0.381, y + 0.416, -0.098, 0.047, 0x936737, 14, 10, 0.047, 0.017)
  S.beam([x - 0.339, y + 0.229, -0.192], [x - 0.381, y + 0.416, -0.143], 0.062, gilt)
  S.beam([x - 0.381, y + 0.416, -0.143], [x - 0.265, y + 0.646, -0.282], 0.072, gilt)
  S.beam([x - 0.265, y + 0.646, -0.282], [x - 0.037, y + 0.709, -0.312], 0.079, gilt)
  const at = (j, s, z) => {
    const a = (tau * j) / 30,
      r = s * (j % 3 === 0 ? 0.957 : 1)
    return [x + r * cos(a) + 0.198 * z, y + 0.811 + r * sin(a) + 0.53 * z, z - 0.079 - r * 0.233 * sin(a)]
  }
  for (let j = 0; j < 30; j++) {
    const light = 0.733 + 0.279 * cos(((j + 1) * tau) / 30) + 0.167 * (j % 3 === 0)
    const throat = at(j, 0.039, -0.177),
      a = at(j, 0.177, -0.047),
      b = at(j, 0.391, 0.158),
      c = at(j, 0.4, 0.211)
    const rust = style ? 0xa16a42 : 0x86653c
    S.quad(throat, at(j + 1, 0.039, -0.177), at(j + 1, 0.177, -0.047), a, oak, 14, 0.15, 0.05, light * 0.53)
    S.quad(a, at(j + 1, 0.177, -0.047), at(j + 1, 0.391, 0.158), b, rust, 14, 0.2, 0.1, light)
    S.quad(b, at(j + 1, 0.391, 0.158), at(j + 1, 0.4, 0.211), c, gilt, 14, 0.06, 0.08, light + 0.213)
  }
  S.disc(x - 0.031, y + 0.718, -0.262, 0.044, black, 14, 10)
}
function album(S, x, y, z, w, j, vinyl) {
  const a = x + (vinyl ? 0.076 : 0)
  if (vinyl) {
    const r = 0.477 * w
    S.disc(x - 0.128, y + r, z - 0.078, r, black, 14, 24)
    S.arc(x - 0.128, y + r, z - 0.067, 0.911 * r, 0.911 * r, 0.007, 0x3a3c39, 21)
    S.disc(x - 0.128, y + r, z - 0.063, 0.311 * r, S.paint, 14, 11)
  }
  S.plaque(a, y + w * 0.5 + 0.042, z, w, w, 712 + ((j + S.key) & 31), 0x483e36)
  S.face(a, y + 0.019, z + 0.021, w + 0.098, 0.031, S.wood, 51)
}
function library(S, k) {
  const levels = k === 6 ? 3 : 2
  const h = 0.184 + S.r() * 0.12
  const step = levels === 3 ? 0.552 : 0.765
  const different = k % 3
  S.poles(h + (levels - 1) * step + 0.247)
  for (let j = 0; j < levels; j++) {
    const y = h + j * step
    S.table(0, y, 1.793, 0.052, 0.447)
    if (different === 2 && j === 0) {
      for (let i = -12; i <= 12; i++) {
        const x = i * 0.061
        S.lip(
          x,
          y + 0.173,
          0.063,
          0.052,
          0.35,
          0.271,
          pick([ink, ivory, plum, oak, spruce], i + S.key),
          14,
          0,
        )
        S.face(x, y + 0.169, 0.079, 0.043, 0.327, ivory, 320 + ((S.key + i + 13) & 63))
      }
      S.ticket(0.315, y, 0.131, S.key, 12, 22)
    } else {
      const n = levels === 3 || (j === 0 && different) ? 3 : 2
      for (let i = 0; i < n; i++)
        album(
          S,
          (i - (n - 1) * 0.5) * (n === 3 ? 0.561 : 0.865),
          y,
          -0.109 + 0.065 * S.r(),
          n === 3 ? 0.418 : 0.567,
          i + 4 * j + S.frame * 5,
          n === 2,
        )
    }
  }
}
export function sound(S) {
  const k = S.variant,
    music = S.card.genre === 'records'
  if (music && k !== 1 && k !== 4) return library(S, k)
  const h = 0.182 + S.r() * 0.16
  S.stand(0, h, 1.869, 0.631)
  if (k === 1 || k === 5) {
    const x = k === 5 ? -0.354 : 0.354,
      level = h + 0.158
    S.lip(x, h + 0.079, 0.218, 0.939, 0.157, 0.459, S.wood, 51)
    S.face(x, h + 0.067, 0.226, 0.442, 0.043, gilt)
    deck(S, x, level, 0, 0.883)
    gramophone(S, x, level, k === 1)
    S.lip(-x * 1.532, 0.697, -0.277, 0.044, 1.394, 0.051, steel)
    const side = -x * 1.593
    album(S, side, h, 0.102, 0.389, k + 6, false)
    const px = -x * 1.532
    S.plaque(px, h + 0.945, -0.194, 0.389, 0.742, 632 + ((S.key >>> 6) & 15))
    S.lip(px, h + 0.657, -0.251, 0.039, 1.342, 0.051, S.trim)
    S.ticket(x, h, 0.292, S.key, 250, 423)
    return
  }
  if (k === 2 || k === 6) {
    // A smaller desktop system with the matching wood receiver.
    S.poles(1.42)
    S.table(0, h + 0.729)
    for (let i of pair) {
      cabinet(S, i * 0.567, h + 0.729, 0.667, 0.36, k === 2)
      album(S, i * 0.288, h, -0.053, 0.382, 17 + i, false)
    }
    valves(S, 0, h + 0.731, k === 2)
    deck(S, 0, h + 1.002, 0, 0.773)
    return
  }
  if (k === 4) {
    S.poles(1.424, 0.741, -0.232)
    S.table(0, h + 0.933)
    for (let i of pair) album(S, i * 0.412, h + 0.933, -0.049, 0.493, 15 + i, true)
  }
  for (let i of pair) cabinet(S, i * 0.687, h, k === 4 ? 0.841 : 1.251 + S.r() * 0.174, 0.411, k === 0)
  valves(S, 0, h, k === 3)
  const extra = k === 0 ? 0.278 : 0
  if (extra) valves(S, 0, h + 0.276, true)
  deck(S, 0, h + 0.276 + extra, 0.0, 0.846)
  let y = h + 0.721 + extra
  if (k !== 4) {
    S.lip(0, y - 0.164, -0.263, 0.034, 0.871, 0.046, steel)
    album(S, 0, y, -0.159, 0.464, 13, true)
  }
  S.ticket(0.295, h, 0.308, S.key, 130, 240)
}
