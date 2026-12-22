// Clock dials share both hands and time with the tower clocks. Apply
// the dial in local face space so the brass can be machined round.
import { ink, ivory, steel, oak, gilt, black, silver, plum, tea, shadow, pair, pick } from './kit.js'
const { sin, cos, PI, abs, min } = Math
function dial(S, x, y, z, r, c, small = false) {
  const n = small ? 14 : 24
  S.arc(x, y, z, r * 1.094, r * 1.094, r * 0.209, c, n, 0, 2 * PI, 0.017)
  const j = S.st.length
  S.disc(x, y, z + 0.008, r, ivory, 565, n)
  // The fan in disc() emits pairs of triangles from vertex zero.
  // Give them a shared unit square instead of stretching a dial per fan.
  for (let i = 1, k = j; i < n - 1; i += 2)
    for (const v of [0, i, i + 1, min(n - 1, i + 2)]) {
      const a = (v * 2 * PI) / n
      S.st[k++] = 0.5 + 0.5 * cos(a)
      S.st[k++] = 0.5 + 0.5 * sin(a)
    }
}
function grand(S, x, h, tall) {
  const w = tall ? 0.638 : 0.821,
    y = h - 0.429,
    z = -0.018
  S.lip(x, h * 0.499, z, w * 0.801, h, 0.281, S.wood, 51)
  S.face(x, 0.509 * y, z + 0.008, w * 0.578, y * 0.59, shadow)
  S.lip(x, 0.116, z + 0.104, w + 0.038, 0.219, 0.384, S.wood, 51)
  S.lip(x, 0.218, z + 0.122, w + 0.063, 0.032, 0.409, gilt)
  S.lip(x, h - 0.439, z + 0.078, w, 0.713, 0.319, oak, 51)
  S.lip(x, h - 0.102, z + 0.122, w + 0.103, 0.093, 0.382, S.wood, 51)
  S.lip(x, h - 0.051, z + 0.128, w + 0.133, 0.046, 0.397, S.trim)
  for (let i of pair) {
    S.lip(x + i * w * 0.331, y * 0.486, 0.041, 0.062, y * 0.777, 0.063, S.trim)
    const h1 = h - 0.079
    S.lathe(
      x + i * w * 0.421,
      h1,
      -0.119,
      0.048,
      0.193,
      [
        [0, 0.5],
        [0.4, 0.45],
        [0.63, 1],
        [0.83, 0.72],
        [1, 0],
      ],
      gilt,
      14,
      8,
    )
  }
  S.lip(x, y * 0.574, 0.019, 0.029, y * 0.416, 0.016, gilt)
  for (let k of pair) {
    S.face(x + k * 0.087, y * 0.652, 0.014, 0.009, 0.448, steel)
    S.lip(x + k * 0.087, y * 0.552 + 0.047 * k, 0.034, 0.036, 0.128, 0.036, gilt)
  }
  S.disc(x, y * 0.332, 0.038, 0.126, gilt, 14, 18, 0.126, 0.026)
  S.arc(x, y * 0.332, 0.059, 0.107, 0.107, 0.008, oak, 18)
  dial(S, x, y, 0.117, w * 0.417, gilt)
}
function bracket(S, x, y, z, r, g) {
  const band = g ? S.wood : plum
  S.lip(x, y + r * 1.794, z, r * 0.821, 3.576 * r, 0.076, band, 55)
  for (let i = 0; i < 5; i++) S.disc(x, y + r * (0.121 + i * 0.14), z + 0.012, 0.006, ink, 14, 6)
  S.lip(x, y + r * 1.816, z + 0.038, 1.977 * r, r * 1.817, 0.068, g ? steel : gilt)
  S.lip(x, y + r * 1.816, z + 0.022, 2.331 * r, 0.041, 0.051, gilt)
  dial(S, x, y + r * 1.826, z + 0.053, r, g ? steel : gilt, true)
  S.lip(x, y + 3.38 * r, z + 0.017, 0.904 * r, 0.022, 0.024, steel)
  S.lip(x, y + 0.018, z + 0.036, 1.321 * r, 0.036, 0.146, black)
  S.lip(x, y + 1.19 * r, z - 0.076, 0.026, 2.38 * r, 0.037, black)
}
export function hours(S) {
  const k = S.variant,
    edge = k % 2 ? -1 : 1
  if (k === 0 || k === 3 || k === 6) {
    grand(S, edge * 0.463, k === 6 ? 1.758 : 1.961, k !== 6)
    const x = -edge * 0.454,
      h = 0.517 + S.r() * 0.417
    S.stand(x, h, 0.793, 0.445)
    if (k === 3) {
      S.lip(x, h + 0.305, 0.096, 0.641, 0.546, 0.287, ink)
      S.lip(x, h + 0.032, 0.123, 0.707, 0.069, 0.387, oak, 51)
      S.lip(x, h + 0.586, 0.124, 0.7, 0.073, 0.382, gilt)
      dial(S, x, h + 0.331, 0.129, 0.219, gilt)
      S.arc(x, h + 0.647, 0.006, 0.108, 0.077, 0.019, gilt, 12, 0, PI)
    } else for (let i of pair) bracket(S, x + i * 0.188, h, 0.017, 0.137, i < 0)
    S.ticket(x + 0.25, h, 0.211, S.key, 90, 312)
  } else if (k === 2 || k === 5) {
    const y = 0.877 + S.r() * 0.326
    S.poles(y + 0.091, 0.361, -0.145)
    const r = 0.512 + S.r() * 0.212
    S.disc(0, y, -0.048, r * 1.061, S.wood, 51, 30)
    S.arc(0, y, -0.147, r * 1.073, r * 1.073, 0.014, S.wood, 32, 0, 2 * PI, 0.186)
    dial(S, 0, y, 0.055, r, k === 2 ? ink : gilt)
    S.stand(0, 0.131, 1.792, 0.379)
    S.stencil(0, 0.119, 0.223, 0.761, 0.178, S.card.brand, ink, 916)
  } else {
    S.poles(1.453)
    for (let j = 0; j < 2; j++) {
      const a = 0.303 + j * 0.713
      S.table(0, a)
      for (let i = 0; i < 4; i++) {
        let x = (i - 1.5) * 0.416
        if (j === 1 && k === 4) {
          S.lip(x, a + 0.234, 0.071, 0.377, 0.415, 0.204, S.wood, 51)
          dial(S, x, a + 0.223, 0.091, 0.152, S.trim, true)
          S.lip(x, a + 0.034, 0.091, 0.402, 0.067, 0.271, steel)
        } else bracket(S, x, a, 0.107 * S.r(), 0.145 - 0.025 * S.r(), (i + j) % 2)
      }
    }
  }
}
function lens(S, x, y, z, r, colour, fine) {
  const n = fine ? 17 : 11
  S.arc(x, y, z, r, r, 0.31 * r, black, n, 0, 2 * PI, 0.024)
  S.arc(x, y, z + 0.018, r * 0.968, r * 0.968, 0.106 * r, colour, n)
  S.disc(x, y, z + 0.008, r * 0.781, 0x2f5054, 14, n, r * 0.781, -0.014)
  S.disc(x, y, z + 0.013, r * 0.484, 0x10191f, 14, n)
  S.disc(x - 0.347 * r, y + r * 0.308, z + 0.029, 0.16 * r, ivory, 14, 7)
  S.disc(x + 0.201 * r, y - r * 0.342, z + 0.032, 0.109 * r, 0x7b9caa, 14, 6)
  if (fine) {
    S.arc(x, y, z + 0.038, 0.573 * r, 0.573 * r, 0.007, 0x315c56, 9, 1.282, 2.065)
    for (let j = 0; j < 18; j++) {
      const a = (j * PI) / 9
      S.bar(
        x + 0.81 * r * cos(a),
        y + 0.81 * r * sin(a),
        x + 0.862 * r * cos(a),
        y + 0.862 * r * sin(a),
        z + 0.041,
        0.006,
        j % 4 === 0 ? plum : silver,
      )
    }
  }
}
function compact(S, x, y, z, w, retro) {
  S.lip(x, y + w * 0.259, z, w, w * 0.502, w * 0.411, ink, 55)
  const cap = retro ? silver : S.wood
  S.lip(x, y + 0.038, z + 0.019, w + 0.019, 0.05, w * 0.448, cap)
  S.lip(x, y + w * 0.511, z + 0.019, w + 0.019, 0.074, w * 0.439, cap)
  S.lip(x + w * 0.407, y + w * 0.274, z + 0.066, 0.087, w * 0.381, 0.123, 0x262323, 9)
  S.lip(x - 0.067 * w, y + w * 0.626, z + 0.033, w * 0.384, 0.078, 0.169, black)
  S.lip(x - 0.067 * w, y + w * 0.628, z + 0.046, w * 0.223, 0.049, 0.077, 0x567883)
  S.lip(x + w * 0.332, y + w * 0.608, z - 0.044, 0.084, 0.049, 0.075, cap, 9)
  S.disc(x - w * 0.042, y + w * 0.268, z + 0.033, w * 0.247, black, 14, 16)
  lens(S, x - w * 0.042, y + w * 0.266, z + 0.078, w * 0.201, cap, false)
  S.face(x - 0.33 * w, y + w * 0.374, z + 0.009, w * 0.183, 0.026, silver)
}
function portrait(S, x, y, w) {
  S.tube(x, y - 0.072, -0.07, w * 0.331, 0.069, ink, 14, 9)
  for (let j = 0; j < 6; j++) {
    S.lip(
      x,
      y + 0.404,
      -0.154 + j * 0.041,
      w * (0.932 - j * 0.045),
      w * (0.814 - 0.048 * j),
      0.046,
      j === 0 ? S.wood : j & 1 ? shadow : 0x623f31,
      j === 0 ? 51 : 55,
    )
  }
  S.lip(x, y + 0.399, 0.096, w * 0.639, w * 0.601, 0.077, S.wood, 51)
  for (let i of pair)
    for (let j of pair) S.disc(x + i * w * 0.281, y + 0.401 + j * w * 0.249, 0.106, 0.017, steel, 14, 6)
  S.disc(x, y + 0.411, 0.117, w * 0.234, gilt, 14, 21)
  lens(S, x, y + 0.411, 0.153, w * 0.206, gilt, true)
  S.lip(x, y + 0.019, 0.039, w + 0.031, 0.069, 0.39, black)
  for (let i of pair) {
    S.lip(x + w * 0.401 * i, y + 0.072, -0.036, 0.05, 0.123, 0.211, gilt)
    S.beam([x + 0.119 * i, y - 0.066, 0.023], [x + i * 0.399, 0, 0.231], 0.041, oak, 51)
    S.beam([x + 0.112 * i, y - 0.166, 0.093], [x + i * 0.353, 0.213, 0.166], 0.023, gilt)
  }
  S.beam([x, y - 0.066, -0.065], [x - 0.078, 0, -0.322], 0.042, oak, 51)
}
export function cameras(S) {
  const k = S.variant
  if (k === 2 || k === 5 || k === 0) {
    const dir = k === 5 ? -1 : 1
    portrait(S, 0.362 * dir, 0.773 + 0.329 * S.r(), 0.799)
    const x = -0.572 * dir
    S.stand(x, 0.361, 0.601, 0.429)
    compact(S, x, 0.361, 0.05, 0.419, true)
    S.plaque(x, 1.257, -0.126, 0.387, 0.627, 42 + ((S.key >>> 5) % 5))
    S.lip(x, 1, -0.214, 0.044, 1.544, 0.079, oak, 51)
    S.ticket(x + 0.159, 0.361, 0.19, S.key, 156, 431)
  } else {
    S.poles(1.323)
    for (let j = 0; j < 2; j++) {
      const a = 0.341 + j * 0.691
      S.table(0, a)
      if (!j && k & 1) {
        for (let i = -3; i <= 3; i++) {
          S.pack(
            i * 0.241,
            a,
            0.074,
            0.204,
            0.204 + 0.061 * S.r(),
            0.187,
            pick([tea, S.paint, plum], i + k),
            'Film',
            ['ISO 100', 'ISO 200', 'ISO 400'][abs(i) % 3],
            i + 5,
          )
          S.tube(i * 0.241, a, 0.17, 0.049, 0.155, ink, 14, 7)
          S.tube(i * 0.241, a + 0.141, 0.17, 0.054, 0.021, silver, 14, 7)
        }
      } else {
        const n = ((j + k) % 2) + 2
        for (let i = 0; i < n; i++) {
          const u = ((i - (n - 1) * 0.5) * 1.656) / n
          compact(S, u, a, 0.12, n === 3 ? 0.43 : 0.673, (i + j) % 2)
        }
      }
    }
  }
}
function eyewear(S, x, y, z, r, c, sun, round, base) {
  const h = round ? r : r * 0.746
  S.arc(x, y + h * 0.095, z, 0.291 * r, 0.015 + r * 0.116, 0.012, c, 9, 0.055, PI - 0.097)
  for (let d of pair) {
    const u = x + d * r * 1.143
    S.arc(u, y, z, r, h, 0.013, c, round ? 15 : 11, 0, 2 * PI, 0.012)
    if (sun) S.disc(u, y, z - 0.004, r * 0.978, 0x303a3b, 14, 13, h * 0.96)
    S.arc(u, y, z + 0.014, r * 0.76, h * 0.746, 0.007, sun ? steel : ivory, 5, 1.955, 0.986)
    S.beam([u + d * r * 0.907, y + h * 0.397, z], [u + d * r * 0.967, y + h * 0.453, z - 0.164], 0.014, c)
    S.beam(
      [u + d * r * 0.967, y + h * 0.453, z - 0.164],
      [u + d * r * 0.914, y - h * 0.211, z - 0.198],
      0.014,
      c,
    )
  }
  S.lip(x, (y + base) * 0.5, z - 0.037, 0.018, y - base, 0.021, gilt)
  S.lip(x, y, z - 0.011, 0.081, 0.019, 0.066, gilt)
}
export function eyes(S) {
  const k = S.variant
  const wide = !(k % 2)
  const chart = k === 0 || k === 3 || k === 4
  const dir = k % 3 ? -1 : 1
  const x = chart ? 0.366 * dir : 0
  const w = chart ? 1.036 : 1.818
  const center = chart ? -dir * 0.591 : 0
  if (chart) {
    S.lip(center, 0.675, -0.186, 0.051, 1.35, 0.069, S.trim)
    S.lip(center, 0.749, -0.121, 0.766, 1.334, 0.064, S.wood, 51)
    S.face(center, 0.749, -0.112, 0.714, 1.288, ivory, 914)
    let v = 1.334
    for (let [t, h] of [
      ['E', 0.249],
      ['F P', 0.183],
      ['TOZ', 0.119],
      ['LPED', 0.105],
      ['PECFD', 0.084],
      ['EDFCZP', 0.064],
      ['FELOPZD', 0.047],
    ]) {
      S.text(center, v - h * 0.518, -0.103, 0.628, h * 0.871, t, ivory, 918, 3, 0.251)
      v -= h + 0.028
    }
    S.face(center, v, -0.1, 0.541, 0.022, 0xab4630)
    S.face(center, v - 0.128, -0.1, 0.541, 0.022, 0x4e6940)
    S.text(center, v - 0.064, -0.091, 0.572, 0.038, 'DEFPOTEC', ivory, 918, 1, 0.327)
  }
  const y1 = 0.337 + 0.164 * S.r()
  S.lip(x, y1 * 0.5, 0.127, w * 0.863, y1, 0.318, S.colour)
  S.table(x, y1, w, 0.084, 0.484)
  const n = chart ? 2 : 3
  for (let j = 0; j < n; j++) {
    const u = x + (j - (n - 1) * 0.5) * (w / n)
    const r = (w / n) * 0.184
    const count = 2 + ((k + j) % 3)
    for (let i = 0; i < count; i++) {
      const y = y1 + 0.183 + 0.292 * i
      eyewear(
        S,
        u,
        y,
        0.176,
        r,
        pick([black, gilt, S.paint, steel, plum, ink], S.key + i + 3 * j),
        i === 1 || k === 6,
        wide ? i % 2 : (i + j) % 2,
        i === 0 ? y1 : y - 0.292,
      )
    }
    S.lip(u, y1 + 0.027, 0.209, 0.123, 0.054, 0.212, ink)
  }
}
