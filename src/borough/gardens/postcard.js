import { freeChoice, prizes, product, tableNames } from './supper.js'
import { pitches, names } from './fair.js'
import { rng } from '../../land.js'
const { sin, cos, PI, abs, max, min, floor, sqrt } = Math
const tau = PI * 2
const paper = '#f6ecd0',
  green = '#163e35',
  leaf = '#356448',
  honey = '#bf914f',
  ink = '#172f2a',
  milk = '#fff7de',
  seed = '#59332b'
const serif = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Liberation Serif",serif'
const figures = '"Helvetica Neue",Arial,sans-serif'
const pad = (n) => String(n).padStart(2, '0')
function engraving(g) {
  function oval(x, y, w, h, c, line = null, width = 1, a = 0) {
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, tau)
    if (c) {
      g.fillStyle = c
      g.fill()
    }
    if (line) {
      g.strokeStyle = line
      g.lineWidth = width
      g.stroke()
    }
  }
  function path(s, c, line = null, width = 1) {
    const d = new Path2D(s)
    if (c) {
      g.fillStyle = c
      g.fill(d)
    }
    if (line) {
      g.strokeStyle = line
      g.lineWidth = width
      g.stroke(d)
    }
  }
  function at(x, y, a, r, draw) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.scale(r, r)
    draw()
    g.restore()
  }
  function word(s, x, y, face, size, c, weight, wide, track = 0, align = 'center', slant = false) {
    g.textAlign = align
    g.font = (slant ? 'italic ' : '') + weight + ' ' + size + 'px ' + face
    g.letterSpacing = track + 'px'
    g.fillStyle = c
    g.fillText(s, x, y, wide)
  }
  function line(x, y, u, v, c, w = 1) {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
  }
  function shade(x, y, r, ...colors) {
    const grad = g.createRadialGradient(x, y, r * 0.04, x, y, r)
    colors.forEach((t, i) => grad.addColorStop(i / (colors.length - 1), t))
    return grad
  }
  function frame(x, y, w, h, r, c, t) {
    g.strokeStyle = c
    g.lineWidth = t
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.stroke()
  }
  function sprout(x, y, a, r, hue = leaf) {
    at(x, y, a, r, () => {
      path('M0 0 Q-2 -30 49 -19 Q40 -4 28 2 Q12 9 0 0', hue, green, 1.17)
      path('M1 0 Q18 -9 45 -17 L28 2 Q14 9 1 0', '#192f2859')
      path('M-4 1 Q19 -11 45 -17', null, '#e0c981', 0.94)
      for (let i = 0; i < 5; i++) {
        line(8 + i * 6, -3 - i * 2, 10 + i * 6, -13 - i * 0.98, '#fdf4cd92', 0.71)
        line(8 + i * 6, -2.5 - i * 2, 13 + i * 6, 3 - i * 1.93, '#f8dc8a83', 0.59)
      }
    })
  }
  function branch(x, y) {
    path('M0 11 Q-6 -9 8 -31 L12 -29 Q1 -13 4 12 Z', '#6a4a2f', seed, 0.8)
    line(4, -18, 8, -28, '#dbbc70', 1.17)
    sprout(5, -23, 0.6, 1.07, '#537635')
    sprout(4, -21, -2.428, 0.682)
  }
  function fleck(x, y, w, h, dice, count, c) {
    g.fillStyle = c
    for (let i = 0; i < count; i++) {
      const m = dice() * tau,
        r = sqrt(dice()) * 0.98
      const dx = x + cos(m) * w * r,
        dy = y + sin(m) * h * r
      const k = 0.39 + dice() * 0.86
      g.fillRect(dx, dy, k * 0.867, k * 1.135)
    }
  }
  function rose(x, y, r, color, kind, dice) {
    at(x, y, 0, r, () => {
      const n = kind === 0 ? 17 : kind === 1 ? 5 : 6
      const t =
        kind === 0
          ? 'M0 0 Q-7 -12 -6 -31 L-3 -37 L0 -34 L3 -39 Q10 -23 0 0'
          : 'M0 0 C-14 0 -26 -13 -16 -26 Q-8 -36 1 -31 Q15 -34 18 -23 Q21 -15 0 0'
      for (let i = 0; i < n; i++) {
        at(0, 0, (i * tau) / n + 0.096, 0.941 + 0.147 * dice(), () => {
          path(t, shade(-3, -23, 24, ...color), '#693f39aa', 0.934)
          path('M0 0 Q-3 -9 -2 -28 Q0 -16 3 -6 Z', '#fff7f166')
          line(-1, -9, -4, -23, '#79351666', 0.79)
          line(2, -6, 3, -22, '#79351666', 0.63)
        })
      }
      oval(0, 0, kind === 0 ? 13 : 8, kind === 0 ? 13 : 8, kind === 0 ? '#6b3826' : '#ce722b', '#754229')
      for (let j = 0; j < 31; j++) {
        const a = j * 2.398,
          m = sqrt(j) * (kind === 0 ? 2.008 : 1.225)
        oval(m * sin(a), m * cos(a), 1.218, 1.67, j % 3 ? '#f5ba49' : creamTone)
      }
    })
  }
  const creamTone = '#ffe5aa'
  function drawing(key) {
    const dice = rng(8937 + names.indexOf(key))
    oval(-1, 62, 65, 7.4, '#ad803826')
    for (let j = 0; j < 9; j++) {
      let y = 59.6 + j * 1.128
      const w = 35 + dice() * 17
      line(-w, y, w + 3, y - 0.6, '#6c422c26', 0.61)
    }
    if (key === 'apple' || key === 'pear' || key === 'pomegranate') {
      if (key === 'pear') {
        sprout(-3, -48, -2.7, 0.928)
        path('M-3 -37 Q3 -60 18 -80 L22 -77 Q7 -55 4 -35 Z', '#845330', seed)
        path(
          'M-3 -49 C-26 -50 -22 -20 -34 -4 C-61 34 -46 63 -10 64 C39 68 61 38 36 3 C17 -22 22 -49 -3 -49',
          shade(-21, -13, 72, '#e3d692', '#c4bf54', '#808a38', '#61662c'),
          green,
          1.11,
        )
        fleck(-1, 26, 41, 34, dice, 137, '#673d239a')
        fleck(-1, -9, 22, 35, dice, 99, '#7b403c9e')
        path('M-14 -28 Q-24 -7 -26 -6 Q-29 5 -30 9 Q-25 5 -21 -3 Q-17 -11 -14 -28', '#fbf3b566')
        path('M-5 58 Q1 64 6 58 L2 63 L-4 63 Z', seed)
        for (let i = 0; i < 8; i++) path('M' + (32 - i) + ' 8 q25 38 -17 48', null, '#603d2451', 0.65)
      } else if (key === 'apple') {
        path(
          'M1 -37 C-34 -57 -70 -32 -56 20 Q-44 73 -9 60 Q-2 57 6 61 C35 70 59 34 58 -5 C57 -41 25 -48 1 -37',
          shade(-23, -17, 78, '#e98242', '#c64b32', '#ab3225', '#79231d'),
          seed,
          1.41,
        )
        fleck(2, 8, 52, 42, dice, 126, '#ffe39173')
        for (let j = 0; j < 11; j++) {
          const x = 41 - j * 1.5
          path('M' + x + ' -34 Q' + (x + 31) + ' 6 ' + (x - 9) + ' 54', null, '#41182a48', 0.72)
        }
        path('M-46 -7 Q-46 -34 -21 -30 Q-32 -24 -40 -5 Z', '#ffe49788')
        path('M-17 -36 Q14 -18 25 -35 Q5 -26 -17 -36', '#6a2617')
        at(0, -36, -0.058, 0.958, branch)
      } else {
        sprout(-9, -12, -1.812, 1.317)
        path('M-26 -43 Q-42 -44 -47 -65 L-27 -58 L-21 -75 L-12 -56 L2 -57 L-11 -36 Z', '#b15330', seed)
        oval(-4, 4, 58, 57, shade(-29, -26, 83, '#ec8950', '#ab292d', '#902927', '#732029'), seed, 1.5)
        oval(20, 21, 48, 44, '#df8661', seed, 1)
        oval(20, 21, 45, 40, creamTone)
        for (let j = 0; j < 46; j++) {
          let a = 2.4 * j,
            r = sqrt(j) * 5.36
          let x = 20 + r * cos(a),
            y = 21 + r * 0.946 * sin(a)
          oval(x, y, 5, 5.235, shade(x - 1, y - 2, 7, '#eb7349', '#aa1432', '#7e122a'), '#852024', 0.63, a)
          line(x - 1.8, y - 2, x + 0.1, y - 2.4, '#ffd0bb', 1.19)
        }
        for (let j = 0; j < 5; j++) {
          let a = (j * tau) / 5
          line(20, 21, 20 + 43 * sin(a), 21 + 38 * cos(a), '#ffda99', 2.31)
        }
      }
      return
    }
    if (key === 'lime' || key === 'lemon' || key === 'kiwi' || key === 'avocado') {
      const kiwi = key === 'kiwi',
        avo = key === 'avocado',
        yellow = key === 'lemon'
      const black = kiwi ? '#8b5733' : '#354733',
        edges = yellow ? '#c18329' : black
      const skin = kiwi
        ? ['#c9a66a', '#865033']
        : avo
          ? ['#707f42', '#193b2e']
          : yellow
            ? ['#f8df62', '#e78d1b']
            : ['#aac947', '#4f7634']
      sprout(3, -31, -0.261, 1.071)
      sprout(-8, -27, -2.112, 0.748)
      at(-16, 4, kiwi ? -0.585 : avo ? 0.294 : -0.986, 1, () => {
        if (avo)
          path(
            'M-19 -40 Q-8 -78 12 -59 Q21 -42 32 -8 Q54 51 7 59 Q-50 57 -33 2 Z',
            shade(-16, -23, 72, ...skin),
            black,
            1.5,
          )
        else if (yellow)
          path(
            'M-8 -51 Q-6 -63 3 -59 L12 -49 Q47 -37 45 4 Q39 41 15 48 Q4 60 -7 57 Q-10 50 -16 48 C-54 36 -60 -42 -8 -51',
            shade(-8, -19, 66, ...skin),
            edges,
            1.45,
          )
        else oval(0, 0, 46, 54, shade(-13, -16, 76, ...skin), edges, 1.24)
        fleck(-2, 0, avo ? 29 : 45, 49, dice, 344, kiwi ? '#4329198a' : '#372b1d57')
        fleck(-11, -7, avo ? 15 : 28, 39, dice, 132, '#fff6a757')
        if (kiwi)
          for (let i = 0; i < 79; i++) {
            const a = i * 2.3
            line(44 * cos(a), 53 * sin(a), 48 * cos(a) - 3, 56 * sin(a), '#75472f', 0.5)
          }
      })
      if (avo) {
        at(22, 10, 0.423, 1, () => {
          const a = 'M-19 -40 Q-8 -78 12 -59 Q21 -42 32 -8 Q54 51 7 59 Q-50 57 -33 2 Z'
          path(a, shade(0, 20, 63, '#fbe299', '#d8d87a', '#7e9f48'), black, 4.7)
          oval(0, 21, 23, 26, shade(-8, 11, 37, '#d79956', '#a96a3b', '#78412b'), seed, 1.335)
          path('M-14 6 Q-20 11 -16 23 Q-11 19 -9 8', '#fadb9979')
        })
      } else {
        const x = 23,
          y = 24
        oval(x, y, 44, 44, creamTone, edges, 4.4)
        if (kiwi) {
          oval(x, y, 41, 41, shade(x, y, 49, '#faf2b4', '#aac354', '#81a441'))
          for (let i = 0; i < 42; i++) {
            let a = (tau * i) / 42,
              u = cos(a),
              v = sin(a)
            line(x + 7 * u, y + 7 * v, x + 39 * u, y + 38 * v, '#f8e9a481', 1.15)
            let d = 14 + dice() * 8
            oval(x + d * u, y + d * v, 1.63, 0.917, ink, null, 0, a)
          }
          oval(x, y, 12, 11, '#edf0b9')
        } else {
          for (let j = 0; j < 10; j++) {
            g.fillStyle = shade(x, y, 41, ...skin)
            g.beginPath()
            g.arc(x, y, 39, j * PI * 0.2 + 0.019, (j + 1) * PI * 0.2 - 0.023)
            g.lineTo(x, y)
            g.fill()
            for (let i = 0; i < 8; i++) {
              let a = (j + dice()) * PI * 0.2,
                r = 8 + dice() * 21
              line(
                x + r * cos(a),
                y + r * sin(a),
                x + (r + 9) * cos(a),
                y + (r + 9) * sin(a),
                '#fff3b561',
                1.33,
              )
            }
          }
          oval(x, y, 5.4, 5, creamTone)
        }
      }
      return
    }
    if (key === 'onion') {
      path('M-18 -41 Q-3 -63 -8 -80 L0 -61 L8 -78 L12 -54 L17 -34 Z', '#a85e3b', seed)
      path(
        'M-3 -58 C-4 -40 -62 -26 -60 19 Q-56 67 4 64 Q61 60 57 4 C52 -27 13 -27 -3 -58',
        shade(-19, -19, 78, '#ffe0a3', '#d98b4a', '#9a4427'),
        seed,
        1.27,
      )
      for (let i = -5; i <= 5; i++) {
        let q = i * 9.79
        path('M-2 -49 C' + q + ' 1 ' + 1.611 * q + ' 28 1 63', null, '#9e36279a', 1.32)
        path('M-1 -48 C' + (q + 3) + ' 1 ' + (1.611 * q + 3) + ' 28 0 63', null, '#fdf3bc9d', 1.33)
        line(i, 62, i * 1.54, 67 + dice() * 6, seed, 0.78)
      }
      return
    }
    if (key === 'yam' || key === 'ginger') {
      const root = (x, y, a, r, c) =>
        at(x, y, a, r, () => {
          path(
            'M-20 -47 Q-11 -74 8 -57 Q29 -36 21 -6 Q18 33 22 56 Q10 70 -6 50 Q-29 24 -22 3 Z',
            shade(-11, -14, 64, ...c),
            seed,
            1.3,
          )
          fleck(1, 0, 21, 48, dice, 162, '#351b1f5a')
          for (let j = -3; j <= 3; j++) {
            path('M-20 ' + j * 12 + ' q12 -6 27 -2', null, '#5133216b', 0.713)
            path('M-16 ' + (j * 12 + 2) + ' q9 -5 19 -2', null, '#f5d481b8', 1.12)
          }
        })
      if (key === 'yam') {
        root(-26, -4, 0.757, 1, ['#d4774a', '#952933'])
        root(17, 8, 1.132, 0.918, ['#bc5746', '#84362b'])
        oval(49, 1, 17, 20, '#f4a940', '#9a491f', 2.81, -0.4)
      } else {
        const c = ['#f3d08a', '#b3733f']
        for (let j of [
          [-41, 0, -1.162, 0.611],
          [16, -29, 0.557, 0.743],
          [-14, -18, -0.217, 0.876],
          [2, 22, 1.437, 1.14],
          [34, 38, 0.277, 0.642],
        ])
          root(...j, c)
        oval(37, 38, 19, 17, '#edcf90', '#995431', 3.1)
      }
      return
    }
    if (key === 'lychee') {
      for (let i = 0; i < 4; i++) sprout(0, -51, 0.412 + i * 1.131, 0.936)
      for (let [x, y] of [
        [-33, -14],
        [4, -19],
        [33, 4],
        [-43, 18],
        [-7, 14],
        [-13, 47],
        [28, 41],
      ]) {
        oval(x, y, 24, 22, shade(x - 8, y - 7, 31, '#ef9468', '#ba3a37', '#84212a'), seed, 1)
        for (let i = 0; i < 93; i++) {
          const a = i * 2.381,
            r = 2.188 * sqrt(i)
          oval(x + r * sin(a), y + 0.94 * r * cos(a), 1.47, 1.48, i % 3 ? '#7623266e' : '#fdbf809c')
        }
      }
      oval(29, 41, 17, 18, shade(23, 37, 26, '#fffbee', '#ebdab8', '#b7b29a'), seed, 0.86)
      return
    }
    if (key === 'buns') {
      for (let [x, y, a] of [
        [-25, -16, -0.771],
        [31, -9, 1.127],
        [-6, 25, 0.22],
      ])
        at(x, y, a, 1, () => {
          oval(0, 4, 45, 33, shade(-11, -17, 53, '#fbd886', '#cb7d3c', '#894023'), seed, 1.4)
          for (let j = -1; j <= 1; j++)
            at(j * 18, -2, -0.44, 0.87, () =>
              path('M-3 -21 Q-9 1 4 17 Q4 6 7 -14 Z', creamTone, '#ae5e28', 0.941),
            )
          fleck(1, 1, 40, 29, dice, 47, '#ffe8ac96')
          fleck(0, 2, 39, 27, dice, 87, '#49260d52')
        })
      return
    }
    if (key === 'chocolate' || key === 'carrot') {
      const dark = key === 'chocolate'
      oval(0, 29, 75, 34, '#f7e9d8', green, 1.58)
      oval(0, 29, 70, 30, null, honey, 1.3)
      for (let j = 0; j < 4; j++) {
        let v = 40 - j * 17
        const h = j % 2 ? (dark ? '#591d1b' : '#c2632f') : dark ? '#743926' : '#d68033'
        at(0, v, 0, 1, () => {
          path('M-53 0 Q-16 27 53 3 L53 -14 L-53 -15 Z', h, seed, 1.142)
          for (let t = -47; t <= 48; t += 3) line(t, -12, t - 2, -2 + dice() * 6, '#58261e49', 0.86)
          oval(0, -13, 53, 21, creamTone, seed, 1.09)
        })
      }
      if (dark)
        for (let j = 0; j < 12; j++) {
          const x = 36 * sin((j * tau) / 12),
            y = -29 + 12 * cos((j * tau) / 12)
          oval(x, y, 9, 11, shade(x - 3, y - 6, 15, '#fc7a54', '#c13328', '#741f20'), seed, 0.61)
        }
      else
        for (let i = -1; i <= 1; i++) {
          at(i * 22, -28, 0.52 * i, 0.69, () => {
            sprout(0, -18, -0.744, 0.51)
            path('M0 7 L-9 -17 Q0 -24 9 -17 Z', '#de792a', '#8a4f25', 1.2)
          })
        }
      return
    }
    if (['periwinkle', 'heliophila', 'gazania'].includes(key)) {
      const i = key === 'gazania' ? 0 : key === 'heliophila' ? 2 : 1
      const colors = [
        ['#f8ce42', '#eb8b24'],
        ['#f4bdb9', '#b84575'],
        ['#a2bfeb', '#4044a0'],
      ][i]
      for (let j = -3; j <= 3; j++) {
        const x = j * 15,
          y = -34 + 9 * sin(j)
        path('M3 65 Q' + (-12 - j * 7) + ' 12 ' + x + ' ' + y, null, leaf, 2)
        sprout(0, 18, (j < 0 ? -1.997 : 0.58) + j * 0.467, 0.872, j % 2 ? '#678245' : leaf)
      }
      rose(-11, -43, 0.941, colors, i, dice)
      rose(31, -27, 0.917, colors, i, dice)
      rose(-36, -14, 0.892, colors, i, dice)
      rose(3, -8, 0.994, colors, i, dice)
      path('M-15 27 Q3 23 15 26 L16 32 L-12 37 Z', '#c65940', seed)
      return
    }
    if (key === 'pitcher' || key === 'glaze') {
      const jug = key === 'pitcher'
      if (jug) {
        path('M18 -46 C100 -77 53 31 32 32 L29 21 C50 23 89 -61 24 -36 Z', '#b97a42', seed, 1.8)
      }
      const base = jug ? ['#f7cd74', '#d39358', '#7b4b29'] : ['#e3efe7', '#8ea9ae', '#3b5c75']
      const body = jug
        ? 'M-42 -59 Q-18 -47 24 -55 Q13 -28 19 -14 C55 15 36 56 17 61 L-17 61 C-41 38 -40 7 -24 -12 Q-14 -36 -42 -59'
        : 'M-24 -61 L24 -61 Q8 -42 26 -15 C57 18 34 49 22 61 H-22 C-46 36 -43 8 -26 -15 Q-9 -41 -24 -61'
      path(body, shade(-27, -21, 83, ...base), green, 1.246)
      oval(jug ? -8 : 0, -59, jug ? 32 : 23, 6, seed, jug ? honey : '#aec9cd', 2.1, jug ? 0.05 : 0)
      path('M-35 6 Q-4 18 35 6 L35 29 Q-8 41 -35 29 Z', jug ? '#995433' : '#224865', null, 1)
      for (let j = -3; j <= 3; j++) {
        let y = 23 - j * j * 0.562
        oval(j * 9.7, y, 3.482, 6, creamTone, null, 0, -0.417)
      }
      path('M-18 0 Q-29 14 -23 34', null, '#ffffff69', 4.97)
      return
    }
    if (key === 'succulent')
      for (let i = 0; i < 17; i++) {
        let t = -PI * (i % 2) + 0.741 - (i % 8) * 0.489
        sprout(0, -8, t, 1.268 - i * 0.022, i % 3 ? '#3b7371' : '#829747')
      }
    if (key === 'pot') oval(0, -20, 58, 18, seed, green, 1.51)
    path(
      'M-55 -20 Q-14 -4 55 -20 L38 57 Q-3 69 -38 57 Z',
      shade(-33, 7, 92, '#ea9f58', '#b76540', '#7e3325'),
      seed,
      1.28,
    )
    path('M-62 -23 Q0 -3 62 -23 L56 1 Q0 15 -56 1 Z', '#c7784b', seed, 1.22)
    for (let j = 0; j < 3; j++) path('M-42 ' + (22 + j * 5) + ' q44 11 84 0', null, creamTone, 1.43)
  }
  return { oval, line, path, at, word, shade, frame, sprout, drawing }
}

let press
function fibres() {
  if (press) return press
  const a = document.createElement('canvas')
  a.width = a.height = 256
  const g = a.getContext('2d')
  const pixel = g.createImageData(256, 256)
  const bits = pixel.data,
    dice = rng(70098)
  for (let i = 0; i < bits.length; i += 4) {
    const q = dice() > 0.56
    bits[i] = q ? 25 : 255
    bits[i + 1] = q ? 14 : 242
    bits[i + 2] = q ? 1 : 212
    bits[i + 3] = dice() * 24
  }
  g.putImageData(pixel, 0, 0)
  for (let j = 0; j < 121; j++) {
    const x = dice() * 256,
      y = dice() * 256
    g.strokeStyle = j % 2 ? '#d8b98142' : '#805d3121'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x - 9 + dice() * 13, y - 6 + dice() * 12)
    g.stroke()
  }
  return (press = a)
}
export function card(canvas, which, saved, photo = null, exporting = false) {
  const d = prizes[which] ?? freeChoice
  const code = saved ? pad(saved.table + 1) : pad(which + 1)
  const size = exporting ? 3 : 1.5
  canvas.width = 900 * size
  canvas.height = 616 * size
  const g = canvas.getContext('2d')
  g.scale(size, size)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const { oval, line, path, at, word, shade, frame, sprout, drawing } = engraving(g)
  const color = d.ink
  g.fillStyle = shade(513, 243, 806, '#fff9e9', paper, '#e4c799')
  g.fillRect(0, 0, 900, 616)
  frame(18, 18, 864, 580, 4, color, 1.77)
  frame(22, 22, 856, 572, 2, color, 0.73)
  for (let x of [39, 861])
    for (let y of [39, 577]) {
      oval(x, y, 6, 6, null, color, 1.036)
      oval(x, y, 3, 3, color)
      for (let j = 0; j < 8; j++) {
        let a = j * PI * 0.25
        oval(x + 9 * sin(a), y + 9 * cos(a), 1.538, 1.538, color)
      }
    }
  word('BELLWETHER     /     THE  SATURDAY  TABLE', 450, 63, figures, 15, color, 700, 581, 3.637)
  const x0 = 166,
    x1 = 734
  for (let x of [x0, x1]) {
    line(x - 47, 58, x + 47, 58, color, 0.92)
    for (let j = -2; j <= 2; j++) oval(x + 7 * j, 58, j ? 1.715 : 3.811, j ? 1.715 : 3.811, color)
  }
  word(d.title, 450, 135, serif, 67, green, 500, 722, -1.361)
  const products = saved ? saved.list.map((row) => row.model) : d.n
  if (photo) {
    const box = [62, 159, 776, 293]
    const [x, y, w, h] = box
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    const f = max(w / photo.width, h / photo.height)
    g.drawImage(
      photo,
      x + (w - photo.width * f) * 0.5,
      y + (h - photo.height * f) * 0.52,
      photo.width * f,
      photo.height * f,
    )
    g.restore()
    frame(x - 4, y - 4, w + 8, h + 8, 2, color, 1.24)
    word(products.map(product).join('    •    '), 450, 493, serif, 23, green, 500, 731, 0.236)
  } else {
    products.forEach((name, i) => {
      const x = 450 + (i - 1) * 247,
        y = 282
      oval(x, y + 5, 108, 112, '#c69a5119')
      oval(x, y, 108, 112, milk, color, 1.08)
      oval(x, y, 102, 106, null, honey, 0.61)
      for (let j = 0; j < 96; j++) {
        let u = (j * tau) / 96
        const delta = j % 6 === 0 ? 4 : 1
        line(
          x + 101 * sin(u),
          y + 105 * cos(u),
          x + (101 - delta) * sin(u),
          y + (105 - delta) * cos(u),
          honey,
          0.65,
        )
      }
      at(x, y, 0, 1.203, () => drawing(name))
      word(product(name), x, 433, serif, 27, green, 500, 221, 0.072, 'center', true)
      let lower
      if (saved) lower = pitches[saved.list[i].pitch][0]
      else lower = pitches.find((q) => q[3].includes(name))?.[0] || ''
      word(lower.toUpperCase(), x, 456, figures, 11, color, 600, 209, 2.137)
    })
    at(450, 485, 0, 0.641, () => {
      for (let s of [-1, 1])
        for (let n = 0; n < 3; n++) {
          sprout(s * (7 + n * 39), 0, s < 0 ? PI + 0.243 : 0.242, 0.722, green)
        }
      oval(0, 0, 6, 6, honey)
    })
  }
  line(62, 514, 838, 514, color, 1.13)
  const minutes = saved ? floor(saved.hour * 60) : 0
  const clock = pad(floor(minutes / 60) % 24) + ':' + pad(minutes % 60)
  const left = saved ? tableNames[saved.square] : 'Market invitation'
  const right = saved
    ? 'Table ' + code + '   •   ' + clock
    : 'No. ' + code + '    /    ' + pad(prizes.length)
  word(left.toUpperCase(), 73, 559, figures, 15, color, 700, 302, 2.016, 'left')
  word(right.toUpperCase(), 827, 559, figures, 15, color, 700, 302, 2.016, 'right')
  line(327, 554, 373, 554, color, 1)
  line(527, 554, 573, 554, color, 1)
  word('Meridian', 450, 563, serif, 29, green, 500, 139, 0.433, 'center', true)
  g.save()
  g.resetTransform()
  g.fillStyle = g.createPattern(fibres(), 'repeat')
  g.globalAlpha = photo ? 0.451 : 0.718
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.restore()
  return canvas
}
