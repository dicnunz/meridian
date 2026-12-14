import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { species } from '../src/bell/species.js'
import fs from 'node:fs'

function botanicalArt(species) {
  const S = 2048,
    scale = 2,
    can = document.createElement('canvas')
  can.width = can.height = scale * S
  const ctx = can.getContext('2d', { willReadFrequently: true })
  ctx.scale(scale, scale)
  ctx.lineCap = 'round'
  let state = 8473054
  const rng = () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0
    return (state >>> 0) / 4294967296
  }
  const s = () => 2 * rng() - 1
  const tau = Math.PI * 2
  const min = Math.min,
    max = Math.max,
    sin = Math.sin,
    cos = Math.cos
  const group = (name, paint) => {
    const [x, y, w, h] = species[name]
    ctx.save()
    ctx.translate(x + 0.5 * w, y + h - 9)
    ctx.beginPath()
    ctx.rect(5 - w / 2, -h + 12, w - 10, h - 10)
    ctx.clip()
    paint(w - 16, h - 17)
    ctx.restore()
  }
  const rgb = (h, k = 1) =>
    'rgb(' + [16, 8, 0].map((t) => min(255, max(0, Math.round(((h >> t) & 255) * k)))).join(',') + ')'
  function grad(p, q, colours) {
    const g = ctx.createLinearGradient(...p, ...q)
    colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c))
    return g
  }
  function poly(fill, ...points) {
    ctx.beginPath()
    for (let p of points) ctx.lineTo(...p)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  function line(w, c, ...points) {
    ctx.beginPath()
    for (let p of points) ctx.lineTo(...p)
    ctx.lineWidth = w
    ctx.strokeStyle = c
    ctx.stroke()
  }
  function oval(x, y, a, b, t, fill) {
    ctx.beginPath()
    ctx.ellipse(x, y, a, b, t, 0, tau)
    ctx.fillStyle = fill
    ctx.fill()
  }
  function curve(a, b, c, t) {
    return [0, 1].map((j) => a[j] * (1 - t) * (1 - t) + 2 * t * (1 - t) * b[j] + c[j] * t * t)
  }
  // Fold a leaflet along the midrib. The two halves have individual
  // gradients, a cast edge, slightly asymmetric curling and a dry tip.
  function blade(o, p, q, w, col, strength, detail = 0) {
    const t0 = rng() * tau,
      k = s() * 0.151
    let n = detail ? 48 : 17
    const path = [],
      segments = []
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = curve(o, p, q, t),
        b = curve(o, p, q, t + 0.012)
      const x = b[0] - a[0],
        y = b[1] - a[1],
        l = Math.sqrt(x * x + y * y) || 1
      const width =
        (0.032 + Math.pow(sin(Math.PI * t ** (0.77 + k)), detail ? 0.811 : 0.557)) *
        (1 + 0.062 * cos(t * 17 + t0) + 0.021 * s())
      path.push(a)
      segments.push([(y / l) * width * w, (-x / l) * width * w])
    }
    function at(i, amount) {
      return [0, 1].map((k) => path[i][k] + segments[i][k] * amount)
    }
    for (let side of [-1, 1]) {
      const dry = rng() < 0.216
      const u = strength * (1 - side * 0.151)
      let color = grad(o, q, [
        rgb(col, 0.65 * u),
        rgb(col, 0.876 * u),
        rgb(col, 1.09 * u),
        rgb(col, 1.341 * u),
        dry ? rgb(0xc29a53, u) : rgb(col, 1.261 * u),
      ])
      poly(color, ...path, ...segments.map((_, i) => at(i, side * (1 + s() * 0.036))).reverse())
      if (detail) {
        for (let i = 4; i < n - 3; i += 3) {
          const f = (1 - 0.141 * rng()) * side
          line(0.794, '#daed9749', path[i - 3], at(i - 1, 0.57 * side), at(i, f))
          line(0.761, '#112c196c', path[i - 3], at(i, 0.51 * side), at(i + 1, f * 0.973))
        }
        line(0.821, '#d5df5e73', ...segments.map((_, i) => at(i, side * 0.984)))
      } else {
        line(0.71, '#e8cb662a', ...segments.map((_, i) => at(i, side * 0.58)))
      }
    }
    line(detail ? 1.96 : 0.918, '#e3ec8976', ...path)
    line(detail ? 0.881 : 0.679, '#06291982', ...segments.map((_, i) => at(i, 0.079)))
  }
  function palm(w, h, variety) {
    const points = [],
      arch = sin(rng() * tau) * 8
    const c = (t) => [arch * (1 - t) * sin(t * 6), -t * h]
    for (let j = 0; j < 40; j++) points.push(c(j / 39))
    const lots = variety ? 93 : 80
    for (let u = 0; u < 2; u++)
      for (let j = 0; j < lots; j++) {
        let dir = u === 0 ? -1 : 1
        let t = 0.047 + (0.921 * (j + 0.5 * s())) / lots
        let base = c(t),
          length =
            (0.11 + 0.89 * Math.pow(sin(Math.PI * (0.14 + t * 0.868) ** 0.931), 0.694)) *
            0.485 *
            w *
            (0.766 + rng() * 0.275)
        if (rng() < 0.052) length *= 0.56
        const streak = 0.717 + 0.611 * rng(),
          delta = (1 - t) * h
        const pitch = (variety ? 0.926 : 0.497) + 0.311 * s() + 0.151 * t
        const tip = [
          dir * length,
          min(-0.96 * length + 121 + base[1], max(-h + 4, base[1] - pitch * length)),
        ]
        tip[1] = max(-h + 4, tip[1])
        const stem = [
          dir * length * (0.314 + 0.196 * rng()),
          base[1] - pitch * length * (0.861 + 0.228 * s()),
        ]
        stem[1] = max(-h + 4, stem[1])
        let tone = variety ? 0x61923f : 0x537d31
        if (rng() < 0.05) tone = 0xb09544
        blade(base, stem, tip, (8.3 + rng() * 4.39) * (0.467 + 0.534 * min(1, delta / 211)), tone, streak)
      }
    for (let u = 0; u < 39; u++) {
      line(1 + 13 * (1 - u / 39), '#516e27', points[u], points[u + 1])
      line(0.56 + 5.3 * (1 - u / 39), '#c1bc5f', points[u], points[u + 1])
    }
  }
  group('feather', (w, h) => palm(w, h, false))
  group('date', (w, h) => palm(w, h, true))
  group('fern', (w, h) => {
    for (let side of [-1, 1])
      for (let i = 0; i < 29; i++) {
        const t = 0.071 + i * 0.0311 + rng() * 0.009,
          p = [0, -h * t]
        const length = w * (0.44 + 0.05 * rng()) * (1 - 0.29 * t) * (1 - t ** 4)
        const q = [length * side, max(-h, p[1] - length * (0.35 + 0.61 * t + 0.18 * s()))]
        const a = [q[0] * 0.576, p[1] - length * (0.166 + 0.18 * t)]
        const col = rng() < 0.3 ? 0x648d37 : 0x729846
        let strength = 0.831 + 0.37 * rng()
        for (let j = 1; j < 12; j++) {
          const site = curve(p, a, q, j / 13)
          const l = (17 + rng() * 6) * (1 - 0.47 * t * t) * (1 - (j / 13) ** 2)
          for (let k of [-1, 1]) {
            const z = [site[0] + 0.853 * l * side, site[1] + (k - 0.703) * l]
            blade(site, [z[0], site[1] + k * l * 0.592], z, l * 0.353, col, strength + 0.088 * k)
          }
        }
        blade(p, a, q, 6.1, col, strength)
      }
    poly('#a6af58', [-5, 0], [5, 0], [0, -h])
    line(1.7, '#d1ce7a', [0, 0], [0, -h])
  })
  group('banana', (w, h) => {
    // Aged splits develop along the veins, never across the whole blade.
    for (let k of [-1, 1]) {
      const base = k === 1 ? 0x567c32 : 0x698d37
      let rows = 251
      const at = (u, v) => {
        const edge = w * 0.471 * (0.092 + Math.pow(sin(Math.PI * u ** 1.06), 0.556))
        return [k * edge * v, -h * u - (1 - u) * v * (177 + 63 * u)]
      }
      let broken = -1
      for (let j = 0; j < rows; j++) {
        let t = j / rows
        if (rng() < 0.049) broken = j + 1 + rng() * 4.51
        let frac = (0.966 + rng() * 0.024) * (j < broken ? 0.19 + rng() * 0.652 : 1)
        const tint = 0.707 + 0.384 * sin(2 * t + 0.19) + 0.17 * s()
        const colors = [
          rgb(base, tint * 0.781),
          rgb(base, tint),
          rgb(base, tint * 0.813),
          rgb(base, 1.17 * tint),
          rgb(base, 0.953 * tint),
        ]
        let a = at(t + 0.002, frac),
          b = at(t, 0)
        if (Math.abs(a[0] - b[0]) < 1) continue
        const g = grad(b, a, colors)
        poly(g, at(t, 0), at(t, frac), at(t + 0.00441, frac), at(t + 0.00441, 0))
        line(1.17, '#d1dc724f', at(t, 0), at(t, frac))
        line(0.806, '#3a5a2549', at(t + 0.00391, 0), at(t + 0.00391, frac))
        if (j >= broken && rng() < 0.226) {
          const spot = at(t, 0.7 + 0.23 * rng())
          oval(...spot, 3, 1.53, 0.2, '#74612b')
        }
      }
    }
    poly(grad([-11, 0], [11, 0], ['#526b31', '#d1d17d', '#5f8838']), [-11, 0], [10, 0], [1, -h], [-2, -h])
  })
  group('heart', (w, h) => {
    const lobe = [0, -0.394 * h]
    const base = 0x417a37
    for (let k of [-1, 1]) {
      const rim = (t) => {
        let a = t * Math.PI
        return [
          k * w * 0.483 * sin(a) ** 0.72 * (1 - 0.093 * Math.cos(3 * a)),
          h * (-0.014 - (t - 0.213) ** 2 * 1.594 - 0.302 * Math.exp(-t * t * 131)),
        ]
      }
      for (let j = 0; j < 126; j++) {
        let t = j / 126,
          q = rim(t),
          r = rim(t + 0.00876)
        const f = 0.808 + 0.263 * sin(t * 44) + 0.176 * rng() - 0.016 * k
        let o = [0, -h * (0.271 + 0.698 * t * t)]
        let color = grad(o, q, [rgb(base, 0.723 * f), rgb(base, f), rgb(base, f * 1.39)])
        poly(color, [o[0], o[1] + 11], q, r, [o[0], o[1] - 14])
        if (j % 9 === 1) {
          const x = k * 37 * Math.pow(sin(Math.PI * t), 0.541)
          line(2.23, '#c8d787a6', o, [x, 0.71 * o[1] + 0.29 * q[1]], q)
        }
      }
    }
    poly('#b6bb71', [-5, 0], [6, 0], [1, -h], [-1, -h])
  })
  group('citrus', (w, h) => {
    blade([0, 0], [-21, -h * 0.61], [13, -h], 0.49 * w, 0x4c893e, 1.076, 1)
    for (let i = 0; i < 1627; i++) {
      let x = s(),
        y = rng()
      if (Math.abs(x) < 0.76 * Math.pow(sin(y * Math.PI), 0.51))
        oval(x * w * 0.5, -y * h, 0.716 + rng(), 0.56, rng(), rng() < 0.5 ? '#ffea7a48' : '#00331934')
    }
  })
  group('twig', (w, h) => {
    const rows = 8
    for (let i = 0; i < rows; i++) {
      const t = 0.034 + (i / rows) * 0.964,
        y = -h * t
      let k = i % 2 === 0 ? 1 : -1
      const tip = [
        (0.441 + 0.047 * rng()) * w * k * (1 - 0.67 * t ** 3),
        max(-h + 7, y - h * (0.41 + 0.193 * s())),
      ]
      const m = [0.47 * tip[0], y + 0.43 * (tip[1] - y)]
      line((1 - t) * 6.9 + 2, '#665332', [0, y], m, tip)
      for (let r = 1; r < 6; r++) {
        let p = curve([0, y], m, tip, r / 6.4)
        for (let side of [-1, 1]) {
          let l = 0.1 * h * (1.26 + rng() * 0.536)
          let q = [p[0] + k * l * (0.41 - side * 0.543), max(-h + 3, p[1] - (side + 0.22) * l)]
          blade(
            p,
            [q[0] - 0.3 * k * l, p[1] - 0.47 * side * l],
            q,
            l * 0.305,
            0x498335,
            0.737 + rng() * 0.677,
            1,
          )
        }
      }
    }
    poly('#805b2c', [-6, 0], [6, 0], [0, -h * 0.923])
  })
  group('ivy', (w, h) => {
    const end = [24, -h * 0.896]
    for (let i = 0; i < 11; i++) {
      const y = (0.037 + i / 15) * -h,
        o = [35 * sin(i * 1.26), y],
        k = i % 2 ? 1 : -1
      let p = [(0.196 + 0.211 * rng()) * k * w, max(-h + 108, y - (69 + 236 * rng()))]
      const u = [o[0] + 42 * k, y - 76]
      line(4, '#405423', o, u, p)
      for (let j = 0; j < 11; j++) {
        let a = curve(o, u, p, j / 11),
          r = 33 + 27 * rng(),
          f = j % 2 === 0 ? 1 : -1
        const b = [a[0] + (f * 0.71 + 0.241) * r, max(-h + 3, a[1] - 1.698 * r)]
        blade(a, [a[0] + f * r, a[1] - 0.56 * r], b, r * 0.694, 0x55943d, 0.7 + 0.669 * rng(), 1)
      }
    }
    line(
      5,
      '#4a5832',
      [0, 0],
      ...Array.from({ length: 11 }, (_, i) => [35 * sin(i * 1.26), (0.037 + i / 15) * -h]),
    )
  })
  group('flower', (w, h) => {
    for (let i = 0; i < 31; i++) {
      const x = s() * 0.393 * w,
        y = -0.19 * h - rng() * 0.674 * h
      const o = [s() * 68, 0],
        p = [x, y]
      line(3.9, '#809037', o, p)
      for (let j = 1; j < 6; j++) {
        const m = j * 0.15
        let a = [x * m + o[0] * (1 - m), y * m]
        for (let k of [-1, 1])
          blade(
            a,
            [a[0] + k * 31, a[1] - 42],
            [a[0] + k * 69, a[1] - 68],
            18,
            0x629638,
            0.71 + 0.52 * rng(),
          )
      }
      let r = 21 + rng() * 31
      for (let j = 0; j < 16; j++) {
        let t = (tau * j) / 16 + 0.038 * s()
        let q = [x + r * sin(t), y + r * 0.806 * cos(t)]
        blade(
          p,
          [x + (q[0] - x) * 0.386, y + (0.5 * r * cos(t) - r * 0.236)],
          q,
          r * 0.196,
          0xe9d7ba,
          0.827 + 0.206 * rng(),
        )
      }
      oval(x, y, r * 0.264, r * 0.21, 0, '#b75822')
      oval(x, y, r * 0.204, r * 0.18, 0, '#ffbb21')
    }
  })
  group('spray', (w, h) => {
    for (let i = 0; i < 81; i++) {
      let a = rng() * 0.91,
        k = s(),
        p = [s() * 30, 0],
        x = k * w * 0.491,
        y = -h * (0.17 + 0.719 * a)
      blade(p, [x * 0.59, -h * (0.45 + 0.571 * a)], [x, y], 5 + 8 * rng(), 0x7f9b39, 0.562 + rng() * 0.781)
    }
  })
  group('lance', (w, h) => {
    for (let i = 0; i < 9; i++) {
      let x = s() * w * 0.483,
        y = -h * (0.39 + 0.586 * rng())
      blade(
        [0, 0],
        [x * 0.193, -h * (0.56 + 0.3 * rng())],
        [x, y],
        25 + rng() * 22,
        0x6e9643,
        0.61 + 0.57 * rng(),
        1,
      )
    }
  })
  const dst = document.createElement('canvas')
  dst.width = dst.height = S
  const ctx2 = dst.getContext('2d', { willReadFrequently: true })
  ctx2.imageSmoothingQuality = 'high'
  ctx2.drawImage(can, 0, 0, S, S)
  const pix = ctx2.getImageData(0, 0, S, S)
  const data = pix.data
  for (let n = 0; n < data.length; n += 4)
    if (data[n + 3] > 0) {
      let q = (s() + s()) * 7.1
      if (rng() < 0.028) q += rng() < 0.5 ? 26 : -19
      for (let i = n; i < n + 3; i++) data[i] += q
    }
  ctx2.putImageData(pix, 0, 0)
  return dst.toDataURL('image/webp', 0.894).split(',')[1]
}
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const file = Buffer.from(await page.evaluate(botanicalArt, species), 'base64')
  fs.writeFileSync(process.argv[2] || 'assets/hothouse.webp', file)
  console.log('Botanical glass plates', file.length)
} finally {
  await browser.close()
}
