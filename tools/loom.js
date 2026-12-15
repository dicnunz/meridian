// Decorative arts of the twelve workshops. Draw all of the rug's
// figures, stems and flowers in local coordinates, then snap knots
// on the loom. Reuse the dyes in the cushions upstairs.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { houses } from '../src/borough/suites/census.js'
import { writeFileSync } from 'node:fs'

function loom({ houses }) {
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const g = c.getContext('2d', { willReadFrequently: true })
  let seed = 173836
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { PI, sin, cos, abs, sqrt } = Math,
    tau = 2 * PI
  function fill(cr) {
    g.fillStyle = cr
    g.fill()
  }
  function rect(x, y, w, h, cr) {
    g.fillStyle = cr
    g.fillRect(x, y, w, h)
  }
  function ellipse(x, y, w, h, c, a = 0) {
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, tau)
    fill(c)
  }
  function poly(points, c) {
    g.beginPath()
    for (let a of points) g.lineTo(...a)
    g.closePath()
    fill(c)
  }
  function wheel(x, y, n, r, t, rot, c) {
    let points = []
    for (let j = 0; j < n * 2; j++) {
      let a = rot + (j * PI) / n,
        q = j % 2 ? t : r
      points.push([x + q * cos(a), y + q * sin(a)])
    }
    poly(points, c)
  }
  function line(c, w, ...points) {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    for (let p of points) {
      if (p.length === 6) g.bezierCurveTo(...p)
      else if (p.length === 4) g.quadraticCurveTo(...p)
      else g.lineTo(...p)
    }
    g.stroke()
  }
  function ring(x, y, r, c, w) {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    g.stroke()
  }
  function place(x, y, scale, a, fn, reflect = 1) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.scale(scale, reflect * scale)
    fn()
    g.restore()
  }
  function mask(x, y, w, h, fn) {
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    g.translate(x, y)
    fn()
    g.restore()
  }
  const ink = '#192e32',
    black = '#1a2626',
    blue = '#19495a',
    lagoon = '#427176',
    leaf = '#799481',
    ivory = '#ebd6aa',
    brown = '#763325',
    red = '#af4d34',
    cream = '#fbdfab',
    plum = '#822d31',
    sienna = '#c58751',
    gold = '#dea663',
    chili = '#ac3527',
    flax = '#dec898',
    pale = '#eee0bc'
  function head(x, y, r, a, b, n = 7, t = 0) {
    for (let j = 0; j < n; j++) {
      const w = (j * tau) / n + t
      const u = x + 0.68 * r * cos(w),
        v = y + 0.68 * r * sin(w)
      ellipse(u, v, r * 0.418, r * 0.249, a, w)
      if (r > 12) ellipse(u, v, r * 0.283, r * 0.078, b, w)
    }
    ellipse(x, y, r * 0.421, r * 0.421, b)
    ellipse(x, y, r * 0.227, r * 0.227, gold)
  }
  function fern(x, y, u, v, s, c, a) {
    const len = Math.hypot(u - x, v - y),
      angle = Math.atan2(v - y, u - x)
    place(x, y, len, angle, () => {
      line(c, 0.032, [0, 0], [0.487, 0.27 * s, 1, 0])
      for (let j = 0; j < 6; j++) {
        const f = (j + 0.7) / 7
        const t = 0.5 * f * (1 - f) * s
        for (let k of [-1, 1]) {
          const x = 0.117 + 0.033 * sin(f * PI),
            y = (0.082 + 0.043 * sin(f * PI)) * k
          const q = 0.8 * k + 0.47 * (1 - f * 2) * s
          ellipse(f + 0.046, t + y, x, 0.067, j % 2 ? a : c, q)
          line(ink, 0.013, [f, t], [f + 0.102, t + 1.37 * y])
        }
      }
    })
  }
  function sprig(x, y, a, s = 1, alt = false) {
    place(x, y, s, a, () => {
      line(gold, 2.11, [0, 0], [-3, -22, 21, -22, 8, -47])
      fern(3, -16, -18, -43, -0.55, alt ? red : leaf, alt ? brown : lagoon)
      fern(10, -29, 37, -45, 0.18, alt ? red : leaf, alt ? brown : lagoon)
      head(4, -54, 12.8, alt ? red : cream, alt ? ivory : plum, 6)
      ellipse(27, -54, 3.1, 3.1, sienna)
      ellipse(-24, -42, 4.1, 4.1, alt ? red : cream)
    })
  }
  function motif(x, y, a, s = 1, alt = false) {
    place(x, y, s, a, () => {
      wheel(0, 0, 8, 43, 28, 0, ink)
      wheel(0, 0, 8, 39, 27, 0, cream)
      wheel(0, 0, 8, 35, 24, 0, alt ? red : blue)
      for (let j = 0; j < 8; j++) {
        place(0, 0, 1, j * PI * 0.25, () => {
          poly(
            [
              [0, -31],
              [5, -22],
              [0, -18],
              [-5, -22],
            ],
            j % 2 ? gold : cream,
          )
          ellipse(9, -18, 2.9, 3.6, alt ? red : leaf)
        })
      }
      head(0, 0, 14, alt ? cream : red, alt ? ink : gold, 7)
    })
  }
  function garland(x, y, n, step, a) {
    place(x, y, 1, a, () => {
      for (let j = 0; j < n; j++) {
        place(
          (j + 0.5) * step,
          0,
          step / 85,
          0,
          () => {
            line(flax, 2.5, [-43, 0], [-18, -44, 18, 44, 43, 0])
            for (let i of [-1, 1]) {
              fern(i * 13, 3 * i, i * 29, 22 * i, 0.3, lagoon, leaf)
              ellipse(i * 34, 25 * i, 6, 4, j % 2 ? gold : ivory)
              ellipse(i * 15, 30 * i, 4, 2.8, red)
              head(i * 30, -i * 23, 8, j % 2 ? red : gold, ivory, 5)
              line(leaf, 2, [-8 * i, 9 * i], [1 * i, 33 * i, -28 * i, 24 * i])
            }
            head(0, 0, 19, j % 2 ? ivory : gold, j % 2 ? red : plum, 8)
          },
          j % 2 ? 1 : -1,
        )
      }
    })
  }
  function crane(x, y, a, s, flip = 1) {
    place(
      x,
      y,
      s,
      a,
      () => {
        for (let k of [-1, 1]) {
          line(gold, 2.7, [-6, 14], [k * 9, 28], [k * 15, 42], [k * 19, 44])
        }
        for (let k = 0; k < 5; k++) {
          const z = 28 - 12 * k
          poly(
            [
              [-11, 0],
              [-49, z],
              [-71, z + 8],
              [-57, z * 0.38],
              [-31, 0],
            ],
            k % 2 ? blue : ink,
          )
          line(gold, 1.7, [-18, 0], [-52, z])
        }
        ellipse(0, 0, 26, 16, ivory, -0.26)
        line(ivory, 10, [15, 1], [27, -14, 3, -34, 19, -47])
        line(sienna, 2, [16, 0], [27, -14, 5, -35, 16, -43])
        ellipse(19, -47, 8.3, 6.8, pale)
        ellipse(21, -48, 2, 2, ink)
        poly(
          [
            [25, -51],
            [46, -44],
            [25, -45],
          ],
          gold,
        )
        poly(
          [
            [11, -51],
            [12, -61],
            [21, -52],
          ],
          red,
        )
        poly(
          [
            [13, -4],
            [-16, -11],
            [-27, 7],
            [-9, 12],
            [7, 7],
          ],
          lagoon,
        )
        for (let i = 0; i < 4; i++) line(ink, 1.4, [9, -3 + i * 2.6], [-15, -9 + 4 * i, -18, 6 + i * 1.64])
      },
      flip,
    )
  }
  function carpet() {
    const W = 1152,
      H = 1008,
      X = W * 0.5,
      Y = H * 0.5
    rect(0, 0, W, H, red)
    for (let [pad, color] of [
      [0, ink],
      [11, cream],
      [15, brown],
      [23, gold],
      [34, plum],
      [41, ivory],
      [45, ink],
      [112, plum],
      [117, sienna],
      [122, brown],
      [134, flax],
      [139, blue],
      [155, cream],
      [162, brown],
      [166, red],
    ]) {
      rect(pad, pad, W - pad * 2, H - pad * 2, color)
    }
    for (let k of [28, 128, 147]) {
      for (let u = k; u < W - k; u += 13) {
        for (let v of [k, H - k]) wheel(u, v, 4, k === 147 ? 7 : 5, 2, 0, k === 147 ? gold : ivory)
      }
      for (let u = k; u < H - k; u += 13) {
        for (let v of [k, W - k]) wheel(v, u, 4, k === 147 ? 7 : 5, 2, 0, k === 147 ? gold : ivory)
      }
    }
    for (let t of [-1, 1]) {
      garland(117, Y + (Y - 79) * t, 12, (W - 234) / 12, 0)
      garland(X + (X - 79) * t, 116, 10, (H - 232) / 10, PI * 0.5)
      for (let s of [-1, 1]) motif(X + (X - 79) * t, Y + (Y - 79) * s, 0, 0.95, true)
    }
    mask(166, 166, W - 332, H - 332, () => {
      g.translate(-166, -166)
      for (let i = -4; i <= 4; i++)
        for (let j = -3; j <= 3; j++) {
          const x = X + 97 * i + 23 * (j % 2),
            y = Y + 84 * j
          head(x, y, 11, plum, gold, 6)
          sprig(x + 9, y - 17, -0.74, 0.716)
          sprig(x - 6, y + 13, 2.29, 0.678)
          motif(x + 43, y - 8, 0, 0.497, (i + j) % 2)
        }
      for (let s of [-1, 1])
        for (let t of [-1, 1]) {
          g.save()
          g.translate(X + (X - 165) * s, Y + (Y - 165) * t)
          g.scale(-s, -t)
          for (let [r, c] of [
            [231, ink],
            [226, ivory],
            [216, blue],
            [176, lagoon],
            [167, sienna],
            [162, cream],
            [148, plum],
          ]) {
            wheel(0, 0, 25, r, r * 0.891, 0.091, c)
          }
          for (let i = 0; i < 8; i++) {
            let a = (i + 0.4) * 0.19635
            head(184 * sin(a), 184 * cos(a), 13, ivory, plum, 5)
          }
          motif(42, 44, PI * 0.25, 1.42)
          sprig(101, 24, 2.819, 1.33)
          sprig(41, 112, 0.86, 1.17)
          g.restore()
        }
      for (let a of [-1, 1]) {
        crane(X + 287 * a, Y - 56, a > 0 ? 0 : PI, 0.991, a > 0 ? 1 : -1)
        for (let v of [-1, 1]) {
          head(X + 248 * a, Y + v * 141, 28, gold, plum, 9)
          motif(X + 161 * a, Y + v * 246, 0, 0.921)
        }
      }
      // Repeated fans of the rotating habitat, in an old medallion weave.
      for (let [r, c] of [
        [244, ink],
        [238, ivory],
        [229, blue],
        [207, plum],
        [201, ink],
        [152, gold],
        [145, plum],
        [133, ivory],
        [124, ink],
      ]) {
        wheel(X, Y, 16, r, r * 0.843, 0, c)
      }
      for (let i = 0; i < 16; i++) {
        place(X, Y, 1, (i * tau) / 16, () => {
          sprig(0, -128, 0, 0.738, i % 2)
          wheel(0, -199, 4, 12, 4.7, 0, cream)
          ellipse(29, -171, 4, 8, gold, 0.117)
          fern(-5, -63, 5, -105, 0.38, red, cream)
          ellipse(18, -77, 6, 12, lagoon, 0.153)
        })
      }
      motif(X, Y, PI * 0.5, 1.597, true)
      for (let s of [-1, 1]) {
        motif(X, Y + s * 284, 0.392, 1.271)
        motif(X + s * 358, Y, 0.392, 1.226)
      }
    })
    const target = g.getImageData(0, 0, W, H),
      v = target.data
    const copy = Uint8ClampedArray.from(v)
    for (let j = 0; j < H; j++) {
      const drift = sin(j * 0.217) * 0.37 + sin(j * 0.062) * 1.137
      const color = 0.937 + 0.106 * rng() + 0.044 * sin(j * 0.113)
      for (let i = 0; i < W; i++) {
        const u = Math.round(i + drift * 0.481 + (rng() - 0.5) * 1.47)
        const o = (j * W + Math.max(0, Math.min(W - 1, u))) * 4
        const row = (i + j * W) * 4
        const wear =
          sin(0.021 * i + cos(j * 0.05)) * 0.061 +
          0.062 * sin(j * 0.031 - i * 0.026) +
          0.053 * sin(j * 0.005 + i * 0.043)
        let k = 0.938 + wear + 0.116 * rng() + 0.046 * ((i + j) % 2)
        const glint = rng() < 0.002 ? 42 : 0
        for (let n = 0; n < 3; n++) v[row + n] = copy[o + n] * k * color + glint
      }
    }
    g.putImageData(target, 0, 0)
  }
  rect(0, 0, 2048, 2048, black)
  carpet()
  for (let i = 0; i < 2; i++) {
    mask(1152 + 448 * i, 0, 448, 448, () => {
      rect(0, 0, 448, 448, i === 1 ? blue : cream)
      for (let x = 0; x <= 448; x += 112)
        for (let y = 0; y <= 448; y += 112) {
          motif(x, y, PI * 0.25, 1, i)
          for (let t of [-1, 1]) {
            sprig(x + 54, y, t * 0.08, 0.777, !i)
            sprig(x + 3, y + 45, t * PI * 0.5, 0.644, i)
          }
          head(x + 56, y + 56, 18, i ? gold : red, i ? plum : ink)
        }
    })
  }

  function word(copy, x, y, size, w, color, font = 'serif', weight = 500, tracking = 0) {
    g.save()
    g.font = weight + ' ' + size + 'px ' + font
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.letterSpacing = tracking + 'px'
    g.fillStyle = color
    g.fillText(copy, x, y, w)
    g.restore()
  }
  function paper(w, h, base, noise = 19, grain = 0.047) {
    g.save()
    for (let j = 0; j < h * 3; j++) {
      g.globalAlpha = 0.47 * rng() * grain
      rect(0, h * rng(), w, 0.41 + 2.3 * rng(), rng() > 0.5 ? base : cream)
    }
    for (let j = 0; j < (noise * w * h) / 386; j++) {
      g.globalAlpha = (rng() > 0.979 ? 2.71 : 1.1) * grain
      const x = rng() * w,
        y = rng() * h
      rect(x, y, 1.0 + 6.8 * rng(), 0.71 + 2.38 * rng(), rng() > 0.5 ? base : cream)
    }
    g.restore()
  }
  function city() {
    const sky = '#efc37e',
      paperCream = '#fae9bc',
      warm = '#d88346',
      distant = '#c89567',
      dark = '#173b45',
      petrol = '#295e62',
      rust = '#a3402a',
      far = '#679288'
    rect(0, 0, 896, 576, paperCream)
    mask(20, 20, 856, 480, () => {
      rect(0, 0, 856, 480, sky)
      ellipse(529, 173, 104, 104, paperCream)
      for (let j = 0; j < 11; j++) {
        let x = rng() * 915 - 50,
          y = rng() * 177
        const shape = [
          [x - 78, y],
          [x - 36, y - 4],
          [x - 17, y - 2],
          [x - 4, y - 8],
          [x + 22, y - 9],
          [x + 41, y - 4],
          [x + 74, y - 5],
          [x + 138, y],
        ]
        poly(shape, paperCream)
      }
      // Lakes, islands and the paired parkways on the opposite face
      // roll up overhead. Leave the slit of sunlight behind the dome.
      const horizon = (x) => 98.5 - 0.27 * x + 0.000327 * (x - 51) ** 2
      let strata = []
      for (let n = -6; n <= 89; n++) strata.push([10 * n, horizon(10 * n) + 7 * rng() - 5])
      poly([[-2, -2], ...strata, [860, -2]], far)
      for (let j = 0; j < 190; j++) {
        let x = rng() * 921 - 37,
          y = horizon(x) * rng() - 3,
          w = 6 + rng() * 54
        if (y > horizon(x) - 6) continue
        poly(
          [
            [x, y - 1],
            [x + w, y - 5],
            [x + w * 0.747, y],
            [x - 3, y + 1],
          ],
          j % 5 ? petrol : sky,
        )
      }
      line(paperCream, 4, [0, 48], [126, 22, 324, -49, 509, -66])
      line(paperCream, 2, [1, 56], [131, 30, 329, -41, 511, -58])
      // Timber trusses spanning the barrel.
      for (let j = 0; j < 4; j++) {
        let x = -91 + j * 418
        line(petrol, 2, [x, -58], [x + 226, 91, x + 496, 49, x + 726, -91])
        line(petrol, 3, [x, -53], [x + 226, 96, x + 496, 54, x + 726, -86])
      }
      const towns = (offset, c, color, step, win) => {
        for (let x = -4; x < 862;) {
          const w = step * (0.667 + rng() * 0.88)
          const h = 47 + offset + rng() * 65
          let top = 428 - h
          rect(x, top, w, h, c)
          rect(x + 3, top - 6, w * 0.366, 6, c)
          rect(x + 3, top - 12, 2, 9, c)
          if (win) {
            rect(x + w * 0.67, top, w * 0.36, h, color)
            rect(x - 2, top - 1, w + 3, 3, color)
            for (let j = top + 8; j < 423; j += 11)
              for (let a = x + 3; a < x + w * 0.72 - 3; a += 6)
                rect(a, j, 3, 6, rng() < 0.16 ? paperCream : color)
          }
          x += w + 1
        }
      }
      towns(113, distant, warm, 18, false)
      towns(73, far, petrol, 22, true)
      towns(27, petrol, dark, 24, true)
      // Clock and belvedere of the Exchange. The last golden panes
      // of the train hall reflect on the carriage roof below.
      rect(213, 205, 134, 181, rust)
      rect(293, 196, 54, 166, brown)
      for (let i = 0; i < 5; i++) {
        rect(221 + 24 * i, 201, 9, 171, i > 2 ? rust : warm)
        rect(232 + 24 * i, 201, 11, 171, petrol)
      }
      for (let y of [206, 245, 259, 301, 318]) {
        rect(209, y, 142, 6, brown)
        rect(209, y, 92, 2, paperCream)
      }
      rect(228, 134, 107, 68, rust)
      rect(300, 133, 35, 69, brown)
      poly(
        [
          [211, 133],
          [242, 102],
          [273, 79],
          [309, 97],
          [348, 133],
        ],
        dark,
      )
      poly(
        [
          [211, 132],
          [242, 103],
          [273, 79],
          [263, 112],
          [260, 132],
        ],
        petrol,
      )
      poly(
        [
          [220, 123],
          [245, 99],
          [272, 81],
          [253, 113],
          [247, 127],
        ],
        sky,
      )
      poly(
        [
          [237, 131],
          [267, 92],
          [255, 130],
        ],
        warm,
      )
      for (let i = 0; i < 5; i++) rect(311 + i * 5, 139, 2, 46, dark)
      rect(270, 58, 6, 33, dark)
      ellipse(273, 58, 6, 6, rust)
      rect(224, 133, 115, 5, brown)
      rect(218, 134, 91, 2, sky)
      rect(219, 192, 124, 11, dark)
      rect(217, 192, 84, 2, sky)
      ellipse(264, 165, 27, 27, brown)
      ring(264, 165, 25, sky, 2)
      ellipse(264, 165, 21, 21, paperCream)
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12
        line(dark, 1.5, [264 + 15 * cos(a), 165 + 15 * sin(a)], [264 + 19 * cos(a), 165 + 19 * sin(a)])
      }
      line(dark, 2.7, [255, 160], [264, 165], [275, 155])
      ellipse(264, 165, 2.9, 2.9, rust)
      for (let i = 0; i < 5; i++) {
        let u = 34 + 122 * i
        rect(u, 316, 120, 71, brown)
        for (let k = 0; k < 7; k++) {
          let left = u + 4 + 16 * k
          rect(left, 333, 11, 41, petrol)
          rect(left, 334, 2, 39, sky)
          rect(left, 341, 11, 2, ink)
        }
      }
      poly(
        [
          [19, 319],
          [76, 263],
          [525, 263],
          [662, 320],
        ],
        dark,
      )
      poly(
        [
          [32, 312],
          [84, 269],
          [524, 269],
          [631, 312],
        ],
        far,
      )
      for (let j = 0; j < 22; j++) {
        let x = 81 + j * 21
        line(dark, 4, [x, 265], [-27 + 1.194 * x, 313])
        line(sky, 2, [x + 3, 265], [-24 + 1.194 * x, 313])
      }
      line(petrol, 4, [47, 295], [601, 295])
      line(paperCream, 4, [32, 311], [632, 311])
      // Piers and overhead wire with individual counterweights.
      for (let x of [-15, 179, 416, 701]) {
        rect(x, 229, 6, 175, dark)
        poly(
          [
            [x, 266],
            [x - 34, 228],
            [x - 29, 228],
            [x, 258],
          ],
          dark,
        )
        rect(x - 45, 225, 88, 4, dark)
        rect(x + 7, 232, 4, 17, rust)
      }
      line(dark, 2, [0, 227], [305, 275, 497, 242, 901, 206])
      line(dark, 1, [0, 224], [403, 235, 901, 212])
      // Electric carriage crosses in front of the station.
      poly(
        [
          [-5, 402],
          [901, 311],
          [901, 480],
          [-5, 480],
        ],
        dark,
      )
      poly(
        [
          [-5, 406],
          [901, 315],
          [901, 323],
          [-5, 421],
        ],
        petrol,
      )
      place(543, 318, 1, -0.101, () => {
        const car = (x, s) => {
          place(x, 0, s, 0, () => {
            for (let k of [-88, 88]) {
              ellipse(k, 17, 14, 14, black)
              ellipse(k, 17, 7, 7, petrol)
              ellipse(k, 17, 4, 4, ivory)
            }
            rect(-119, -62, 235, 81, rust)
            rect(-124, -62, 237, 11, dark)
            rect(-123, -53, 243, 51, warm)
            rect(-118, -54, 240, 37, paperCream)
            rect(-111, -68, 213, 6, petrol)
            for (let j = 0; j < 13; j++) {
              const l = -113 + 18 * j
              rect(l, -50, 15, 28, dark)
              poly(
                [
                  [l, -50],
                  [l + 12, -50],
                  [l, -29],
                ],
                petrol,
              )
              if (j % 3 !== 2) ellipse(l + 9, -31, 4, 5, black)
            }
            for (let j of [-6, 5]) {
              rect(j * 18 - 5, -51, 22, 67, ink)
              rect(j * 18 - 4, -50, 20, 63, petrol)
              rect(j * 18 - 1, -48, 14, 31, black)
              rect(j * 18 + 5, -50, 2, 63, warm)
            }
            for (let j = 0; j < 2; j++) rect(-86, -8 + j * 6, 167, 2, cream)
            ellipse(-3, -5, 12, 12, rust)
            wheel(-3, -5, 6, 9, 3, 0, paperCream)
            // Pantograph
            line(black, 3, [-18, -67], [13, -80], [-5, -91], [-24, -91], [3, -80], [-28, -67])
            line(black, 3, [-36, -91], [13, -91])
          })
        }
        car(0, 1)
        car(242, 0.918)
        line(black, 3, [-128, 14], [363, 14])
      })
      for (let i = 0; i < 11; i++) {
        const y = 424 + i * 7
        line(i % 3 === 1 ? petrol : black, 2, [0, y], [858, y - 88 - 3.5 * i])
      }
      for (let j = 0; j < 16; j++) {
        let x = j * 61
        rect(x, 423 - x * 0.093, 7, 101, dark)
        rect(x, 423 - x * 0.093, 2, 100, far)
        ellipse(x + 3, 419 - x * 0.093, 5, 6, ink)
      }
      line(far, 4, [0, 427], [886, 345])
      for (let j = 0; j < 5; j++) {
        let x = 382 + 29 * j,
          y = 152 + sin(11 * j) * 17
        line(petrol, 2, [x - 13, y - 4], [x - 4, y - 5, x, y + 3], [x + 6, y - 4, x + 16, y - 6])
      }
      for (let k = 0; k < 15; k++) {
        let x = rng() * 227 - 12,
          y = 436 + rng() * 81
        fern(x, y, x + 113 * rng() - 63, y - 62 - 63 * rng(), 0.331, black, k % 2 ? dark : petrol)
      }
    })
    word('B E L L W E T H E R', 251, 533, 34, 411, ink, 'serif', 700, 1.7)
    word('C L O C K   H I L L   /   W E S T   L I N E', 685, 533, 15, 319, rust, 'sans-serif', 600, 1.5)
    for (let s of [-1, 1]) wheel(485 + s * 9, 533, 4, 9, 3, 0.17, dark)
    paper(896, 576, black, 23, 0.054)
  }
  mask(1152, 448, 896, 576, city)

  function frame(x, y, w, h, c, s) {
    g.lineWidth = s
    g.strokeStyle = c
    g.strokeRect(x, y, w, h)
  }
  function herald(n, main, accent, scale = 1) {
    place(0, 0, scale, 0, () => {
      ring(0, 0, 46, main, 2)
      ring(0, 0, 41.5, accent, 1)
      for (let k = 0; k < 8; k++)
        wheel(45.7 * cos(k * PI * 0.25), 45.7 * sin(k * PI * 0.25), 4, 4, 2.7, k * PI * 0.25, main)
      if (n === 0) {
        for (let f of [-1, 1]) {
          line(main, 3, [0, 22], [f * 23, 13], [f * 23, -18], [0, -11], [0, 19])
          line(main, 2, [0, 15], [f * 17, 7], [f * 17, -22], [0, -14])
        }
      } else if (n === 1) {
        line(main, 3, [-13, -14], [-2, -26, 10, -23, 21, -30])
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 4 - j; k++) {
            const x = (k - 0.5 * (3 - j)) * 12.26,
              y = j * 11 - 11
            ellipse(x, y, 5.6, 5.6, main)
            ellipse(x - 1.3, y - 1.5, 1.7, 1.7, accent)
          }
      } else if (n === 2) head(0, 0, 26, main, accent, 9, 0.14)
      else if (n === 3) {
        for (let j = -2; j <= 2; j++) {
          line(main, 3, [6 * j - 12, -20], [6 * j + 12, 20])
          line(main, 3, [6 * j + 12, -20], [6 * j - 12, 20])
        }
      } else if (n === 4) {
        for (let k of [-1, 1])
          place(k * 6, 19, 1, 0.32 * k, () => {
            line(main, 2, [0, 7], [0, -36])
            for (let j = 0; j < 4; j++)
              for (let a of [-1, 1]) ellipse(a * 4.3, -5 - j * 8, 2.6, 6.1, main, a * 0.57)
            ellipse(0, -36, 3, 8, accent)
          })
      } else if (n === 5) {
        poly(
          [
            [-12, -21],
            [12, -21],
            [24, 5],
            [-24, 5],
          ],
          main,
        )
        line(main, 3, [0, 6], [0, 19])
        rect(-14, 19, 28, 4, main)
        line(accent, 2, [11, 4], [11, 14])
        ellipse(11, 16, 3, 3, main)
      } else if (n === 6) {
        ring(0, 0, 22, main, 3)
        for (let j = 0; j < 12; j++) ellipse(17 * cos((j * PI) / 6), 17 * sin((j * PI) / 6), 1.7, 1.7, main)
        line(main, 3, [0, -13], [0, 0], [11, 6])
      } else if (n === 7) {
        ring(-12, 15, 7, main, 2.7)
        ring(12, 15, 7, main, 2.7)
        for (let f of [-1, 1])
          poly(
            [
              [f * 7, 12],
              [-f * 17, -20],
              [-f * 15, -25],
              [f * 10, 11],
            ],
            main,
          )
      } else if (n === 8) {
        poly(
          [
            [-15, -22],
            [15, -22],
            [11, -16],
            [11, -10],
            [18, -3],
            [21, 8],
            [17, 15],
            [10, 20],
            [-10, 20],
            [-17, 15],
            [-21, 8],
            [-18, -3],
            [-11, -10],
            [-11, -16],
          ],
          main,
        )
        rect(-18, 1, 36, 4, accent)
      } else if (n === 9) {
        ring(19, -2, 8, main, 2.9)
        rect(-19, -11, 36, 11, main)
        ellipse(-1, 0, 18, 13, main)
        rect(-22, 16, 44, 3, accent)
        for (let j = -1; j <= 1; j++)
          line(main, 2.2, [j * 8, -14], [j * 8 + 5, -18, j * 8 - 7, -20, j * 8, -25])
      } else if (n === 10) {
        frame(-24, -13, 48, 30, main, 3)
        ring(3, 2, 10, main, 3)
        rect(-6, -20, 18, 8, main)
        rect(-20, -6, 8, 4, accent)
      } else if (n === 11) {
        ellipse(-6, 5, 11, 19, main, 0.611)
        line(main, 4, [-1, 1], [22, -23])
        wheel(-17, 20, 4, 6, 2, 0, main)
        ellipse(-9, 3, 2, 7, accent, 0.511)
      }
    })
  }
  for (let h of houses) {
    const n = h.trade,
      bg = '#' + h.paint.toString(16).padStart(6, '0')
    mask(544 * (n % 3), 1024 + Math.floor(n / 3) * 160, 544, 160, () => {
      rect(0, 0, 544, 160, black)
      rect(8, 8, 528, 144, bg)
      frame(9, 9, 526, 142, gold, 3)
      frame(14, 14, 516, 132, cream, 1)
      for (let x of [21, 523]) for (let y of [21, 139]) wheel(x, y, 4, 8, 4, 0, gold)
      place(83, 81, 1, 0, () => herald(n, cream, gold))
      word('G U I L D    R O O M S', 326, 41, 16, 324, gold, 'sans-serif', 700, 3.1)
      word(h.name, 326, 86, 55, 356, pale, 'serif', 500, 1.3)
      word(h.guild.toUpperCase(), 326, 124, 17, 268, cream, 'sans-serif', 700, 4.2)
      for (let k of [-1, 1]) {
        rect(326 + k * 132 - 39, 121, 78, 2, gold)
        wheel(326 + k * 91, 122, 4, 5, 3, 0, gold)
      }
      paper(544, 160, ink, 7, 0.074)
    })
  }
  for (let i = 0; i < 40; i++) {
    mask(1632 + 83 * (i % 5), 1024 + Math.floor(i / 5) * 80, 83, 80, () => {
      rect(0, 0, 83, 80, black)
      word(i === 0 ? 'G' : String(i), 42, 44, 57, 68, pale, 'serif', 600)
    })
  }
  // Music sleeves and the lettering carried in the lift.
  for (let k of [0, 1]) {
    mask(384 * k, 1664, 384, 384, () => {
      if (k === 0) {
        rect(0, 0, 384, 384, ink)
        for (let j = 0; j < 21; j++) {
          const u = 28 + j * 15,
            y = 207 + 57 * sin(j * 0.29) * cos(0.4 * j)
          rect(u, y, 14, 284, j % 2 ? blue : lagoon)
          rect(u, y, 13, 9, cream)
          rect(u, y, 2, 251, gold)
          if (j % 2) rect(u, y + 14, 6, 126, leaf)
        }
        word('LAKE', 118, 66, 59, 188, pale, 'serif', 700, 3)
        word('QUARTET', 156, 122, 53, 259, gold, 'serif', 400, 1.6)
        word('THE CROSSING', 273, 342, 22, 178, cream, 'sans-serif', 600, 3)
      } else {
        rect(0, 0, 384, 384, plum)
        ellipse(154, 200, 119, 119, cream)
        for (let i = 0; i < 19; i++) {
          let points = [
            [0, 388],
            [0, 219 + 12 * i],
          ]
          for (let j = -1; j <= 101; j++)
            points.push([3.84 * j, 203 + 11 * i + sin(j * 0.092 + i * 0.24) * 41])
          points.push([390, 385])
          poly(points, [leaf, lagoon, ink, blue][i % 4])
        }
        crane(253, 153, -0.78, 1.814)
        word('FIRST BLOOM', 181, 55, 43, 314, cream, 'serif', 400, 3)
        word('M A R A    F I E L D', 204, 333, 21, 304, pale, 'sans-serif', 600, 4)
      }
      paper(384, 384, black, 36, 0.078)
    })
  }
  const signs = [
    ['G U I L D     R O O M S', 'B E L L W E T H E R', 'EXPRESS LIFT'],
    ['C O U R T Y A R D', 'G R O U N D   L E V E L', 'WORKSHOPS'],
    ['R E S I D E N C E', 'U P P E R    L E V E L', 'PASSENGER  LIFT'],
    ['M E R I D I A N', 'T H E    C I T Y    L I N E', 'BELLWETHER'],
  ]
  for (let i = 0; i < 4; i++) {
    mask(768 + (i % 2) * 640, 1664 + Math.floor(i / 2) * 192, 640, 192, () => {
      rect(0, 0, 640, 192, ink)
      frame(7, 7, 626, 178, gold, 4)
      frame(14, 14, 612, 164, cream, 1)
      for (let x of [46, 594]) for (let y of [43, 149]) wheel(x, y, 4, 14, 4, 0, gold)
      word(signs[i][1], 320, 46, 21, 422, gold, 'sans-serif', 600, 3)
      word(signs[i][0], 320, 99, 47, 529, pale, 'serif', 600, 1)
      word(signs[i][2], 320, 148, 20, 332, gold, 'sans-serif', 500, 5)
      for (let j of [-1, 1]) rect(320 + 203 * j - 40, 147, 80, 2, cream)
      paper(640, 192, ink, 9, 0.043)
    })
  }
  return c.toDataURL('image/webp', 0.884).split(',')[1]
}
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const asset = Buffer.from(await page.evaluate(loom, { houses }), 'base64')
  writeFileSync(process.argv[2] || 'assets/loom.webp', asset)
  console.log(asset.length, 'bytes of original textile and printed art')
} finally {
  await browser.close()
}
