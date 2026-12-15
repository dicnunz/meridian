import { inks } from './palette.js'
// All plates use the same paper coordinate system. Draw at the native
// size of the final print, including when the studio runs without a net.
export function impression(g, number, side = 640, set = 0) {
  g.save()
  g.scale(side / 640, side / 640)
  const [K, W, R, B, A, G] = inks(number, set)
  const cos = Math.cos,
    sin = Math.sin,
    pi = Math.PI,
    turn = 2 * pi
  let seed = 2376 + number * 8369
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const book = '"URW Bookman", "Bookman Old Style",Georgia,serif'
  const roman = 'P052,"Palatino Linotype","Palatino","Times New Roman",serif'
  const narrow = '"Nimbus Sans Narrow","Avenir Next Condensed","Arial Narrow",Impact,sans-serif'
  const sans = '"URW Gothic","Avenir Next","Arial",sans-serif'
  const print = (ink, x, y, w, h, r = 0) => {
    g.fillStyle = ink
    if (!r) g.fillRect(x, y, w, h)
    else {
      g.beginPath()
      g.roundRect(x, y, w, h, r)
      g.fill()
    }
  }
  const press = (ink, d, width = 0) => {
    if (!width) {
      g.fillStyle = ink
      g.fill(d)
    } else {
      g.strokeStyle = ink
      g.lineWidth = width
      g.stroke(d)
    }
  }
  const line = (ink, w, ...a) => {
    const p = new Path2D()
    p.moveTo(a[0], a[1])
    for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1])
    press(ink, p, w)
  }
  const poly = (ink, ...a) => {
    const p = new Path2D()
    p.moveTo(a[0], a[1])
    for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1])
    p.closePath()
    press(ink, p)
  }
  const oval = (ink, x, y, w, h = w, r = 0, stroke = 0) => {
    const p = new Path2D()
    p.ellipse(x, y, w, h, r, 0, turn)
    press(ink, p, stroke)
  }
  const path = (ink, d, w = 0) => press(ink, new Path2D(d), w)
  const move = (x, y, angle, draw, sx = 1, sy = sx) => {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.scale(sx, sy)
    draw()
    g.restore()
  }
  const star = (ink, x, y, r, n = 4, a = 0, ratio = 0.211) => {
    let q = []
    for (let k = 0; k < 2 * n; k++) {
      const l = k % 2 ? r * ratio : r,
        t = (k * pi) / n + a
      q.push(x + sin(t) * l, y - cos(t) * l)
    }
    poly(ink, ...q)
  }
  // Fit the width independently of the size of the capital letters.
  function type(text, x, y, w, h, ink = W, face = narrow, space = 0, style = 'bold', shadow = null) {
    g.save()
    g.translate(x, y)
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    g.font = style + ' 100px ' + face
    if ('letterSpacing' in g) g.letterSpacing = space + 'px'
    const m = g.measureText(text)
    const cap = g.measureText('H')
    g.scale(w / m.width, h / (cap.actualBoundingBoxAscent || 76))
    if (shadow) {
      g.fillStyle = shadow
      g.fillText(text, 3.3, 4.4)
    }
    g.fillStyle = ink
    g.fillText(text, 0, 0)
    g.restore()
  }
  const bands = (ink, y, x, h = 2) => {
    print(ink, 42, y, 278 - x, h)
    print(ink, 320 + x, y, 278 - x, h)
  }
  const double = (ink, y, x) => {
    bands(ink, y, x, 2)
    bands(ink, y + 6, x, 2)
  }
  const rule = (ink, x = 19, t = 4) => {
    print(ink, x, x, 640 - 2 * x, t)
    print(ink, x, x, t, 640 - 2 * x)
    print(ink, 640 - x - t, x, t, 640 - 2 * x)
    print(ink, x, 640 - x - t, 640 - 2 * x, t)
  }
  const frame = (bg, line = W) => {
    print(bg, 0, 0, 640, 640)
    rule(line, 15, 3)
    rule(line, 23, 1)
  }
  const windowFrame = (x, y, w, h, fn) => {
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    fn()
    g.restore()
  }
  const rayon = (x, y, col, n = 16, a = 0, width = 0.38) => {
    for (let i = 0; i < n; i++) {
      let r = a + (i * turn) / n,
        t = r + (width * turn) / n
      poly(col, x, y, x + sin(r) * 1024, y + cos(r) * 1024, x + sin(t) * 1024, y + cos(t) * 1024)
    }
  }
  const bar = (y, ink, text, width, col = W) => {
    print(ink, 23, y, 594, 44)
    type(text, 320, y + 31, width, 18, col, sans, 14)
  }
  const sun = (x, y, size) => {
    oval(G, x, y, size)
    for (let i = 0; i < 6; i++) {
      const t = 0.11 + i * 0.143
      const u = size * Math.sqrt(1 - t * t)
      print(W, x - u, y + t * size, 2 * u, 1.6 + i * 1.24)
    }
  }
  const water = (y, tone, foam, lines = 6) => {
    print(tone, 0, y, 640, 640 - y)
    for (let j = 0; j < lines; j++) {
      const t = y + j * 23
      for (let i = -1; i < 9; i++) {
        let x = i * 80 - (j % 2) * 35
        path(foam, `M${x} ${t}q20 -14 40 0t40 0`, 4 + j * 0.67)
      }
    }
  }
  const clouds = (x, y, w, ink) => {
    move(
      x,
      y,
      0,
      () =>
        path(ink, 'M-100 0H100Q95 -15 57 -14Q42 -31 13 -23Q-12 -51 -46 -21Q-64 -26 -76 -9Q-93 -9 -100 0'),
      w / 200,
    )
  }
  const skyline = (x, y, w, s, lit = K, win = A) => {
    for (let a = x; a < x + w;) {
      const u = s * (0.128 + 0.305 * rand()),
        h = s * (0.192 + rand() * 0.744)
      print(lit, a, y - h, u + 2, h + 2)
      if (rand() > 0.51) {
        print(lit, a + u * 0.175, y - h - u * 0.243, u * 0.65, u * 0.31)
        line(lit, 1, a + u * 0.41, y - h - u * 0.237, a + u * 0.41, y - h - u * 0.99)
      }
      for (let j = 0; j <= 1; j++)
        for (let i = 0; i < 5; i++)
          if (rand() > 0.56)
            print(win, a + u * (0.198 + j * 0.34), y - h * (0.9 - i * 0.153), u * 0.18, h * 0.069)
      a += u
    }
  }
  const leaf = (x, y, a, l, w, col, vein) => {
    move(x, y, a, () => {
      path(col, `M0 0Q${-w * 1.8} ${-l * 0.65} 0 ${-l}Q${2 * w} ${-l * 0.52} 0 0`)
      if (vein) {
        line(vein, 2, 0, 0, 0, -l * 0.84)
        for (let j = 1; j <= 4; j++)
          for (let f of [-1, 1])
            line(
              vein,
              1.45,
              0,
              -l * (0.063 + 0.154 * j),
              f * w * (0.888 - 0.079 * j),
              -l * (0.23 + 0.154 * j),
            )
      }
    })
  }
  const orbit = (x, y, r, n = 33) => {
    for (let j = 0; j < n; j++) oval(W, x + r * cos((j * turn) / n), y + r * sin((j * turn) / n), 2.66)
  }
  const spark = (ink, x, y, len, step = 7) => {
    for (let i = 0; i < len; i++) line(ink, 1.53, x + i * step, y, x + 24 + i * step, y - 22)
  }
  const curveType = (copy, x, y, r, sweep, h, ink, face = sans) => {
    const chars = Array.from(copy)
    for (let i = 0; i < chars.length; i++) {
      let a = -sweep / 2 + (sweep * (i + 0.5)) / chars.length
      move(x + sin(a) * r, y - cos(a) * r, a, () => {
        if (chars[i] !== ' ') type(chars[i], 0, 0, (0.806 * r * sweep) / chars.length, h, ink, face)
      })
    }
  }
  const medallion = (x, y, n) => {
    oval(K, x, y, 42)
    oval(W, x, y, 37, 37, 0, 1.8)
    type('EDITION', x, y - 11, 48, 8, W, sans, 4)
    type(n, x, y + 19, 41, 24, G, roman, 0, 'bold')
  }
  g.lineJoin = 'round'
  g.lineCap = 'round'
  if (number === 0) {
    frame(K, G)
    print(W, 32, 31, 576, 571)
    print(G, 32, 31, 576, 13)
    print(R, 32, 435, 576, 167)
    print(K, 32, 558, 576, 44)
    oval(R, 323, 268, 187)
    oval(G, 323, 268, 179)
    oval(W, 323, 268, 166, 166, 0, 3)
    curveType('BELLWETHER  PRESERVES', 320, 278, 201, 2.327, 29, K, book)
    for (let side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        let x = 320 + side * (213 - i * 24),
          y = 405 - i * 12
        leaf(x, y, side * (0.94 - i * 0.21), 126 + i * 10, 30 + i * 1.34, i % 2 ? B : K, A)
      }
    }
    path(K, 'M302 209Q314 143 347 108L361 121Q331 165 329 211Z')
    leaf(328, 164, -1.24, 113, 33, B, K)
    path(
      K,
      'M322 173C245 144 254 239 212 289C141 381 227 464 303 431C394 479 498 376 414 279C380 234 401 174 322 173',
    )
    path(
      W,
      'M321 182C254 159 268 232 222 297C164 382 242 435 305 423C393 450 478 375 408 288C371 240 385 178 321 182',
    )
    path(
      G,
      'M345 187C328 246 400 325 322 414Q281 415 246 382C327 455 470 377 402 292C368 241 384 206 345 187',
    )
    path(R, 'M398 300C414 370 378 408 324 414Q455 418 398 300')
    for (let i = 0; i < 126; i++) {
      let x = 237 + 153 * rand(),
        y = 309 + 79 * rand()
      oval(i % 5 ? B : R, x, y, rand() * 1.17 + 0.17)
    }
    for (let a of [-1, 1]) star(R, 320 + a * 240, 132, 13, 5)
    type('Meadowgold', 320, 519, 530, 57, W, book, -3, 'bold italic', K)
    type('PEAR  •  HONEY  •  LEMON', 320, 588, 402, 17, G, sans, 13)
  } else if (number === 1) {
    frame(K, W)
    windowFrame(24, 24, 592, 531, () => {
      print(A, 23, 23, 594, 548)
      rayon(457, 373, W, 16, 0.08, 0.246)
      skyline(0, 418, 638, 172, B, A)
      poly(K, 0, 383, 640, 424, 640, 610, 0, 610)
      for (let x of [12, 179, 497, 597]) line(G, 8, x, 590, 352, 391)
      for (let i = 0; i < 5; i++) line(W, 4, 0, 441 + i * 24, 640, 432 + i * 20)
      line(K, 3, 31, 159, 213, 198, 625, 86)
      poly(B, 105, 222, 509, 246, 509, 424, 105, 476)
      poly(K, 114, 225, 509, 240, 509, 265, 114, 251)
      for (let i = 0; i < 5; i++) {
        let x = 279 + i * 45
        poly(W, x, 264, x + 34, 266, x + 34, 339, x, 341)
        poly(K, x + 6, 273, x + 27, 274, x + 27, 331, x + 6, 332)
        line(A, 4, x + 22, 275, x + 10, 318)
      }
      poly(R, 246, 348, 517, 339, 517, 409, 246, 449)
      for (let i = 0; i < 4; i++) line(G, i === 0 ? 8 : 2, 244, 365 + i * 9, 510, 354 + i * 5)
      print(K, 88, 217, 204, 252, 26)
      print(G, 99, 227, 182, 229, 17)
      print(R, 105, 239, 170, 210, 13)
      print(W, 99, 212, 183, 39, 10)
      print(K, 125, 217, 130, 32, 6)
      type('BASIN', 190, 242, 104, 18, W, narrow, 12)
      for (let j of [113, 197]) {
        print(K, j, 261, 71, 85, 5)
        print(A, j + 5, 268, 59, 23, 2)
        line(W, 4, j + 18, 332, j + 51, 302)
      }
      print(K, 92, 430, 196, 23)
      print(G, 112, 428, 151, 4)
      for (let i = 0; i < 7; i++) line(K, 8, 116 + i * 24, 441, 91 + i * 31, 488)
      line(K, 11, 87, 488, 286, 488)
      oval(K, 190, 381, 30)
      oval(G, 190, 381, 24)
      oval(W, 190, 381, 15)
      type('12', 142, 413, 23, 16, W)
      star(W, 190, 381, 53)
      line(K, 5, 222, 209, 277, 175, 196, 165, 235, 209)
      move(310, 49, -0.107, () => type('THE FLYER', 0, 92, 515, 91, R, narrow, -2, 'bold', K))
    })
    type('CENTRAL  TO  THE  QUAYS', 320, 598, 524, 23, W, sans, 9)
  } else if (number === 2) {
    frame(W, K)
    windowFrame(26, 26, 588, 583, () => {
      print(B, 26, 26, 591, 474)
      sun(200, 279, 140)
      clouds(471, 263, 339, A)
      water(429, K, A, 4)
      poly(K, 320, 102, 340, 411, 306, 411)
      path(W, 'M313 120L294 381L106 382Q269 281 313 120')
      path(W, 'M339 164Q438 238 521 367L352 382Z')
      poly(R, 339, 164, 455, 324, 350, 328)
      line(K, 4, 309, 129, 86, 404)
      line(W, 4, 357, 346, 466, 343)
      line(R, 6, 149, 365, 278, 365)
      print(K, 291, 377, 59, 37)
      poly(W, 81, 401, 546, 393, 458, 452, 136, 452)
      poly(R, 106, 427, 494, 422, 460, 453, 133, 453)
      path(W, 'M44 465Q140 444 249 466T553 449', 7)
      type('02', 255, 330, 37, 36, K, roman)
      for (let i = 0; i < 4; i++)
        path(W, `M${430 + i * 31} ${141 + (i % 3) * 25}q9 -10 19 0q5 -10 16 -7`, 3.1)
      print(W, 26, 487, 592, 133)
      type('ROWING BASIN', 320, 552, 536, 52, K, sans, -4)
      type('SATURDAY    •    THE  OPEN  REGATTA', 320, 590, 496, 17, R, sans, 6)
      type('COME  SAILING', 320, 81, 440, 29, W, roman, 8, 'bold italic')
    })
  } else if (number === 3) {
    frame(K, A)
    for (let i = 0; i < 169; i++) {
      let x = 47 + rand() * 546,
        y = 68 + rand() * 411
      if (i % 11 === 0) star(G, x, y, 4 + rand() * 11)
      else oval(W, x, y, 1.32 * rand() + 0.19)
    }
    move(413, 208, -0.422, () => {
      oval(B, 0, 0, 117)
      oval(A, 0, 0, 115, 115, 0, 3)
      oval(W, 0, 0, 203, 37, 0, 8)
      oval(G, 0, 0, 181, 25, 0, 4)
      path(A, 'M-115 -11A117 117 0 0 1 115 -11Z')
      path(W, 'M-94 -67Q0 -49 97 -67L107 -47Q0 -34 -108 -47Z')
      path(G, 'M-116 -24Q0 -7 116 -24L116 -11Q0 1 -116 -11Z')
      path(W, 'M-98 59Q0 67 97 58M-56 96H54', 2.5)
      oval(G, -171, -87, 19)
    })
    star(W, 123, 147, 61)
    star(G, 123, 147, 36, 4, 0.76, 0.08)
    line(A, 2, 104, 343, 153, 388, 98, 438, 70, 374, 61, 281)
    for (let p of [
      [104, 343],
      [153, 388],
      [98, 438],
      [70, 374],
      [61, 281],
    ])
      oval(W, ...p, 4)
    for (let x of [190, 295, 379]) line(A, 11, 295, 318, x, 463)
    move(287, 316, -0.63, () => {
      print(R, -114, -34, 244, 63, 6)
      print(W, -126, -21, 31, 37, 3)
      print(B, -155, -13, 38, 23)
      print(K, -54, -36, 35, 68)
      print(G, -41, -36, 7, 68)
      print(W, 95, -44, 41, 88, 4)
      print(R, 107, -44, 8, 88)
      oval(A, 136, 0, 7, 40)
    })
    oval(G, 295, 318, 19)
    oval(K, 295, 318, 12)
    print(K, 34, 466, 572, 132)
    type('POLAR  STAR', 320, 530, 524, 53, W, roman, 0, 'bold', B)
    type('OBSERVATORY     •     OPEN  NIGHTLY', 320, 581, 499, 17, G, sans, 8)
    double(A, 558, 261)
  } else if (number === 4) {
    frame(W, K)
    print(B, 31, 31, 578, 127)
    type('Morning Bell', 320, 105, 525, 60, W, book, -2, 'bold italic', K)
    type('TEA   •   BLENDED  IN  THE  GLASS  QUARTER', 320, 145, 476, 14, G, sans, 4)
    oval(G, 331, 352, 166)
    for (let s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        let x = 320 + s * (225 - 22 * j),
          y = 381 + 28 * j
        leaf(x, y, s * (0.72 + j * 0.11), 81 + 7 * j, 17, j % 2 ? A : B, K)
      }
    path(R, 'M213 327C106 317 190 406 83 433L74 411C140 377 61 260 222 290Z')
    path(K, 'M92 408C125 366 89 295 185 303', 4)
    path(K, 'M262 301C235 148 485 154 439 314', 24)
    path(B, 'M262 295C246 162 467 160 439 310', 8)
    path(R, 'M220 276H431C514 369 477 474 425 483H231C169 456 156 361 220 276')
    path(B, 'M186 339Q174 422 228 474Q240 493 420 482Q460 467 470 396Q292 512 186 339')
    path(W, 'M249 312Q208 341 220 379', 12)
    path(K, 'M190 276Q311 204 460 276Z')
    print(G, 204, 269, 243, 9, 3)
    oval(B, 328, 234, 21, 19)
    oval(K, 328, 376, 55)
    oval(W, 328, 376, 47, 47, 0, 2)
    path(G, 'M294 394Q303 389 303 370Q303 337 328 337Q354 337 353 367Q353 385 362 394Z')
    oval(W, 328, 397, 8)
    for (let a of [0.87, 1.051, 1.151]) path(B, `M${139 - 65 * a} 401q-20 -29 3 -59t14 -61`, 4)
    print(R, 31, 512, 578, 97)
    type('FIVE  O’CLOCK', 320, 580, 489, 40, W, sans, 4)
    for (let x of [56, 584]) star(G, x, 561, 12)
  } else if (number === 5) {
    frame(G, K)
    windowFrame(27, 27, 586, 586, () => {
      rayon(309, 328, W, 37, 0.076, 0.21)
      oval(R, 318, 282, 228)
      oval(K, 318, 282, 193)
      orbit(318, 282, 180, 57)
      move(296, 301, 0.325, () => {
        print(B, -88, -152, 176, 282)
        for (let i = 0; i < 29; i++) line(i % 7 === 0 ? R : W, 3, -83, -131 + 8.61 * i, 83, -122 + 8.61 * i)
        for (let y of [-146, 125]) {
          print(K, -125, y - 14, 250, 32, 8)
          print(A, -114, y - 8, 228, 18, 7)
          print(G, -112, y - 8, 219, 5)
        }
      })
      path(
        R,
        'M261 386C82 389 68 236 135 242C174 260 124 377 427 399C610 411 562 287 509 311C454 334 575 461 427 474',
        8,
      )
      move(373, 302, 0.551, () => {
        path(W, 'M-17 -174L11 154H20L11 -144Z')
        oval(W, 8, -139, 15, 37, -0.056)
        oval(K, 8, -139, 7, 24, -0.056)
        path(G, 'M-47 -143Q-14 -138 10 -146Q55 -162 49 -123', 4)
      })
      print(K, 24, 459, 592, 153)
      type('SAFFRON', 320, 551, 517, 71, G, roman, -2, 'bold', R)
      type('THE  SPINNERS’  CO-OPERATIVE', 320, 593, 471, 18, W, sans, 9)
    })
    medallion(523, 102, '06')
  } else if (number === 6) {
    frame(B, G)
    windowFrame(25, 25, 590, 590, () => {
      print(K, 26, 26, 591, 590)
      for (let i = 0; i < 14; i++) {
        const x = 68 + i * 42
        print(i % 4 === 0 ? R : B, x, 31, 14, 524)
      }
      oval(R, 311, 323, 235)
      for (let i = 0; i < 18; i++) oval(A, 311, 323, 178 + i * 2.46, 178 + i * 2.46, 0, 1.6)
      line(W, 6, 84, 207, 580, 207)
      print(K, 18, 34, 604, 164)
      type('The Violet Hour', 320, 144, 543, 71, W, book, -3, 'bold italic', B)
      type('EVERY  FRIDAY   /   SUNSET  TO  LATE', 290, 181, 421, 17, G, sans, 11)
      move(320, 324, -0.361, () => {
        path(G, 'M-171 0H96Q166 0 216 -83V79Q163 0 96 16H-171Z')
        oval(K, 215, -3, 28, 84)
        oval(A, 213, -1, 21, 71, 0.0, 3)
        path(G, 'M-169 5H43C111 5 128 101 46 106H-111C-179 106 -192 39 -151 19', 17)
        path(K, 'M-142 56Q-152 84 -110 85H26Q93 85 83 34', 8)
        print(W, -217, -10, 55, 26, 5)
        for (let i = 0; i < 3; i++) {
          let x = -82 + i * 51
          print(K, x - 13, -17, 31, 91, 7)
          print(G, x - 8, -13, 21, 82, 4)
          line(W, 5, x, -49, x, 48)
          print(K, x - 17, -57, 37, 13, 4)
          print(W, x - 14, -59, 31, 6, 2)
        }
        star(W, 124, -9, 37)
      })
      for (let a of [
        [159, 266],
        [489, 407],
        [405, 456],
        [292, 254],
      ])
        star(W, ...a, 14)
      print(G, 24, 525, 592, 79)
      type('BASIN  GARDENS', 320, 581, 499, 35, K, sans, 3)
    })
  } else if (number === 7) {
    frame(K, G)
    for (let w of [220, 236, 246]) oval(A, 320, 268, w, w, 0, w === 236 ? 4 : 1)
    oval(B, 320, 269, 216)
    oval(G, 320, 245, 133)
    for (let s of [-1, 1]) {
      path(A, `M${320 + s * 108} 478Q${320 + s * 306} 453 ${320 + s * 263} 111`, 4.3)
      for (let i = 0; i < 9; i++) {
        let a = 0.201 * i
        leaf(
          320 + s * (238 * cos(a) + 27),
          153 + 307 * sin(a),
          s * (1.11 - a * 0.783),
          48 + 18 * (i % 2),
          10,
          i % 2 ? G : A,
        )
      }
      move(
        320,
        272,
        0,
        () => {
          path(K, 'M-4 18Q-91 -128 -204 -126C-241 -58 -175 26 -119 37C-174 125 -63 201 -9 53Z')
          path(R, 'M-21 -2Q-111 -122 -194 -114Q-213 -3 -117 20L-23 33Z')
          path(G, 'M-19 52L-104 44C-142 83 -81 166 -27 89Z')
          for (let p of [
            [-106, 17, -144, -51, -204, -51],
            [-44, 27, -98, -66, -190, -97],
            [-60, 44, -82, 85, -72, 135],
            [-92, 91, -63, 73, -24, 52],
          ]) {
            line(K, 5, ...p)
          }
          for (let i = 0; i < 9; i++) {
            let f = i / 9
            oval(W, -185 + 119 * f, -98 + 62 * f + 11 * sin(4 * f), 6 - i * 0.309, 3.73, 0.61)
          }
          for (let i = 0; i < 7; i++) oval(W, -113 + i * 13, 80 + 38 * sin(i * 0.535), 3)
          path(K, 'M-5 -15Q-19 -64 -53 -83', 4)
          oval(W, -54, -84, 4.3)
        },
        s,
        1,
      )
    }
    oval(K, 320, 304, 13, 65)
    oval(W, 320, 248, 4)
    print(K, 33, 476, 574, 124)
    for (let j = 0; j < 2; j++) line(G, 3, 46, 475 + j * 129, 594, 475 + j * 129)
    type('GLASS  GARDENS', 320, 545, 547, 48, W, roman, -1, 'bold')
    type('THE  BUTTERFLY  COLLECTION', 320, 585, 452, 16, G, sans, 16)
  } else if (number === 8) {
    frame(W, K)
    windowFrame(26, 26, 588, 588, () => {
      poly(K, 27, 26, 613, 26, 613, 139, 27, 246)
      poly(R, 27, 512, 613, 399, 613, 616, 27, 616)
      poly(A, 27, 258, 613, 151, 613, 389, 27, 498)
      move(320, 310, -0.187, () => {
        type('BRIGHTON', 22, -155, 481, 68, W, narrow, 1, 'bold', B)
        print(K, -212, -116, 421, 239, 12)
        print(W, -207, -105, 410, 202, 12)
        print(K, -207, -53, 411, 161, 6)
        print(R, -208, 69, 412, 5)
        print(B, -191, -125, 81, 15, 4)
        print(B, 130, -135, 43, 20, 2)
        print(K, 55, -146, 64, 37, 6)
        print(A, 73, -138, 34, 21, 4)
        print(K, -104, -141, 113, 37, 6)
        for (let i = 0; i < 12; i++) print(G, -95 + i * 8, -138, 3, 19)
        for (let i = 0; i < 21; i++) line(B, 2, -189, -38 + i * 4.7, -115, -38 + i * 4.7)
        for (let i = 0; i < 4; i++) print(K, 126 + i * 16, -93, 11, 28, 2)
        oval(R, -172, -81, 13)
        oval(K, 0, 3, 117)
        oval(W, 0, 3, 107, 107, 0, 5)
        oval(G, 0, 3, 93, 93, 0, 4)
        oval(B, 0, 3, 84)
        for (let i = 0; i < 8; i++) move(0, 3, (i * pi) / 4, () => poly(K, 0, -81, 39, -69, 41, 0, 18, -32))
        oval(K, 0, 3, 45)
        oval(A, -12, -11, 21)
        star(W, 17, -27, 43)
        oval(A, 173, -12, 16)
        oval(W, 173, -12, 9)
        type('FRAME No. 9', 0, 207, 518, 46, W, sans, -1, 'bold', K)
      })
      type('LENSES   •   FILM   •   REPAIRS', 320, 590, 479, 17, W, sans, 7)
    })
  } else if (number === 9) {
    frame(K, G)
    type('NORTH PIER', 320, 119, 554, 76, W, narrow, 4, 'bold', R)
    windowFrame(42, 146, 556, 376, () => {
      print(A, 42, 146, 556, 376)
      clouds(411, 243, 262, W)
      clouds(237, 189, 194, W)
      sun(414, 258, 98)
      skyline(20, 417, 591, 76, B, W)
      water(416, B, A)
      // Raking boom, sheave, cab and hanging sling.
      poly(R, 40, 140, 103, 140, 174, 231, 308, 140, 385, 140, 135, 286, 49, 314)
      poly(K, 51, 148, 99, 148, 175, 244, 326, 142, 361, 142, 136, 276, 49, 302)
      poly(W, 135, 140, 305, 140, 173, 225)
      print(K, 113, 234, 22, 222)
      print(R, 111, 232, 7, 224)
      line(K, 13, 85, 453, 128, 311, 196, 456)
      line(K, 6, 81, 341, 146, 396, 108, 416, 162, 442)
      line(K, 3, 326, 147, 326, 254, 313, 279)
      line(K, 3, 332, 144, 332, 254, 346, 279)
      print(K, 321, 246, 16, 9)
      print(K, 299, 273, 60, 36)
      print(G, 302, 276, 53, 29)
      for (let i = 0; i < 3; i++) print(R, 308 + 20 * i, 276, 3, 29)
      print(K, 47, 222, 98, 86)
      print(R, 50, 225, 92, 77)
      print(K, 56, 233, 78, 33)
      for (let i = 0; i < 3; i++) print(A, 60 + i * 25, 236, 20, 25)
      poly(K, 42, 436, 202, 436, 228, 520, 42, 527)
      line(W, 3, 50, 445, 194, 445)
      // Bow and swept-back funnels.
      for (let i = 0; i < 2; i++)
        move(247 + i * 53, 337, -0.19, () => {
          print(K, -4, -57, 39, 56)
          print(R, -4, -40, 39, 39)
          print(G, -4, -33, 39, 5)
        })
      print(W, 207, 315, 190, 45)
      line(K, 7, 203, 315, 398, 315)
      print(W, 190, 359, 250, 39)
      line(K, 7, 185, 357, 444, 357)
      for (let i = 0; i < 12; i++) print(B, 215 + 15 * i, 326, 10, 22)
      for (let i = 0; i < 13; i++) print(K, 212 + 17 * i, 368, 10, 18)
      line(K, 4, 425, 392, 425, 250, 425, 298, 548, 360)
      poly(R, 425, 251, 473, 261, 425, 269)
      poly(K, 172, 392, 410, 385, 583, 335, 505, 474, 204, 474)
      poly(R, 414, 395, 582, 335, 511, 457, 472, 455)
      line(W, 5, 170, 404, 414, 397, 576, 349)
      for (let i = 0; i < 12; i++) oval(G, 210 + 17 * i, 418 - i * 0.48, 4.5)
      oval(K, 510, 388, 15)
      oval(W, 513, 384, 7)
      poly(B, 188, 472, 321, 455, 461, 462, 532, 421, 587, 454, 624, 449, 626, 544, 184, 553)
      path(
        W,
        'M149 465Q404 464 490 425L532 396Q530 445 606 452L609 466Q557 451 533 457Q495 473 457 473Q349 493 149 465',
      )
      path(A, 'M296 503Q476 474 513 467Q548 469 592 485Q565 481 520 488Q432 519 296 503')
    })
    type('THE DOCKS NEVER SLEEP', 320, 591, 555, 43, G, narrow, 7)
  } else if (number === 10) {
    frame(B, W)
    windowFrame(24, 24, 592, 592, () => {
      rayon(273, 299, A, 30, 0, 0.21)
      print(K, 22, 450, 596, 169)
      // Net in three quarter view.
      for (let i = 0; i < 12; i++) {
        line(W, 2, 29, 144 + i * 26, 482, 221 + i * 17, 609, 322 + i * 11)
        line(W, 2, i * 39 + 51, 149 + i * 6.6, i * 39 + 51, 426)
      }
      line(K, 31, 27, 141, 489, 219, 489, 427)
      line(W, 18, 27, 141, 489, 219, 489, 427)
      // Club scarf in the wind.
      path(K, 'M40 260Q143 186 309 288Q451 352 578 232L652 332Q487 493 267 375Q117 287 -17 410Z')
      path(R, 'M41 252Q142 173 307 278Q456 340 578 217L639 305Q481 459 268 356Q117 265 -17 392Z')
      for (let i = 0; i < 3; i++)
        move(454 + 54 * i, 334 - i * (19 + i * 3), -0.24 - i * 0.21, () => {
          print(W, -9, -54, 24, 103)
        })
      for (let i = 0; i < 2; i++)
        move(55 + i * 52, 299 - 21 * i, 0.37 - i * 0.16, () => print(W, -14, -49, 21, 105))
      for (let i = 0; i < 7; i++) line(G, 6, 36, 256 + i * 17, -8, 253 + i * 16)
      oval(K, 271, 303, 161)
      oval(W, 271, 297, 154)
      move(271, 297, -0.32, () => {
        const hex = (r, i) => [sin((i * turn) / 5) * r, -cos((i * turn) / 5) * r]
        let p = []
        for (let i = 0; i < 5; i++) p.push(...hex(62, i))
        poly(K, ...p)
        for (let i = 0; i < 5; i++)
          move(0, 0, (i * turn) / 5, () => {
            line(K, 5, 0, -50, 0, -100, -44, -137)
            poly(K, 0, -94, -44, -134, -24, -151, 26, -151, 43, -133)
            line(K, 5, 37, -133, 82, -112, 122, -76)
            poly(K, 38, -134, 51, -144, 120, -93, 116, -79, 78, -109)
          })
      })
      star(G, 526, 123, 53, 5, 0.06, 0.49)
      star(G, 84, 101, 53, 5, -0.06, 0.49)
      type('CITY  CUP', 310, 113, 286, 55, W, book, 0, 'bold', K)
      type('HOME LEAGUE', 320, 553, 547, 65, W, narrow, 4, 'bold', R)
      type('N O R T H   C O M M O N', 320, 593, 413, 18, G, sans, 9)
    })
  } else if (number === 11) {
    frame(W, R)
    type('SOUTHBOUND', 320, 135, 547, 94, K, narrow, 1, 'bold', G)
    windowFrame(42, 157, 556, 360, () => {
      print(A, 25, 156, 590, 374)
      rayon(427, 382, B, 21, -0.7, 0.609)
      sun(435, 364, 154)
      clouds(463, 410, 290, W)
      clouds(145, 245, 257, W)
      clouds(135, 341, 129, W)
      // Monoplane. Stars on the wing and an enamel propeller.
      move(327, 340, -0.302, () => {
        line(W, 6, -368, -6, -96, -6)
        line(G, 6, -403, 12, -122, 12)
        poly(K, -227, 5, -221, -74, -187, -80, -131, -14)
        poly(R, -220, -13, -215, -68, -190, -72, -146, -16)
        star(W, -198, -45, 17, 5, 0, 0.51)
        poly(K, -51, 1, -92, -153, -22, -153, 119, -8)
        poly(R, -57, -15, -82, -146, -27, -146, 70, -17)
        path(K, 'M-235 -6Q-120 -22 51 -39L93 -60H133L154 -42Q227 -44 227 -7Q226 34 115 42Q-26 50 -205 12Z')
        path(W, 'M-223 -4Q-120 -18 51 -36L96 -54H129L150 -36Q216 -40 219 -7Q213 12 110 13Q-21 18 -223 -4')
        path(R, 'M-204 3Q-44 14 216 -9Q207 12 140 17L-10 27Z')
        poly(A, 67, -35, 95, -51, 109, -51, 109, -35)
        poly(B, 118, -51, 126, -51, 145, -35, 118, -35)
        print(K, 190, -36, 31, 55, 9)
        print(R, 187, -36, 9, 58, 4)
        for (let j = 0; j < 9; j++) oval(B, -51 + j * 21, -15 - j * 1.24, 6)
        oval(K, 223, -9, 16)
        oval(G, 230, -11, 8)
        oval(W, 221, -9, 27, 123, -0.051, 2)
        oval(W, 222, -9, 20, 129, -0.15, 1)
        oval(K, 223, -9, 5, 120, -0.06)
        poly(K, -96, 11, 98, 9, -58, 140, -152, 133)
        poly(W, -88, 11, 85, 11, -59, 132, -138, 126)
        poly(R, -131, 119, -119, 88, -18, 98, -58, 132)
        star(B, -59, 55, 34, 5, 0.47, 0.545)
      })
      skyline(16, 520, 636, 79, K, W)
    })
    print(R, 42, 516, 556, 81)
    type('AIR LETTERS', 246, 575, 334, 39, W, book, 1)
    move(510, 556, 0, () => {
      print(W, -55, -26, 110, 52)
      line(R, 4, -59, -28, 0, 4, 59, -28)
      line(R, 4, -59, 28, -10, 0)
      line(R, 4, 59, 28, 10, 0)
    })
  } else if (number === 12) {
    frame(W, K)
    type('MORNING LOAF', 320, 120, 545, 74, K, narrow, 1, 'bold', G)
    print(K, 51, 141, 538, 4)
    windowFrame(51, 161, 538, 352, () => {
      print(A, 41, 152, 560, 377)
      sun(210, 283, 113)
      clouds(409, 261, 322, W)
      clouds(146, 200, 247, W)
      poly(B, 22, 418, 22, 307, 234, 371, 570, 292, 609, 333, 609, 469)
      poly(G, 324, 387, 576, 318, 595, 411, 595, 459)
      // Mill house. Slats, gables and a turning wheel.
      poly(W, 31, 266, 101, 239, 204, 280, 203, 425, 31, 425)
      poly(R, 203, 265, 317, 276, 317, 444, 203, 444)
      poly(K, 10, 280, 100, 193, 253, 206, 337, 285, 201, 281, 100, 211, 20, 292)
      poly(R, 120, 200, 245, 212, 319, 277, 203, 272)
      for (let i = 0; i < 6; i++) line(W, 2, 126 + i * 20, 204 + i * 1.9, 206 + i * 20, 273 + i * 1.15)
      print(K, 87, 239, 36, 44)
      print(R, 91, 243, 28, 36)
      line(W, 3, 91, 268, 120, 268)
      line(W, 3, 105, 243, 105, 281)
      print(K, 134, 302, 52, 118)
      print(K, 70, 318, 35, 53)
      water(415, K, A, 6)
      oval(K, 243, 365, 97)
      oval(R, 235, 364, 93)
      oval(K, 235, 364, 79)
      for (let i = 0; i < 14; i++)
        move(235, 364, (pi * i) / 7, () => {
          print(G, -4, -80, 8, 62)
          print(K, -17, -99, 34, 6)
        })
      oval(G, 235, 364, 24)
      oval(K, 235, 364, 13)
      // Plant the stalks through the right edge of the block.
      for (let j = 0; j < 4; j++)
        move(
          480 + j * 12,
          463,
          j * 0.264 - 0.503,
          () => {
            line(K, 7, 0, 2, 0, -245)
            for (let i = 0; i < 6; i++)
              for (let d of [-1, 1]) {
                const y = -118 - 25 * i
                line(K, 3, d * 19, y - 33, d * 27, y - 74)
                oval(K, d * 14, y - 19, 12, 27, d * 0.577)
                oval(G, d * 14, y - 19, 8, 23, d * 0.577)
              }
            oval(K, 0, -279, 11, 29)
            oval(G, 0, -279, 7, 24)
          },
          j === 1 ? 1 : 0.84,
        )
      move(325, 463, -0.055, () => {
        path(K, 'M-160 28Q-210 2 -148 -48Q-78 -105 92 -81Q186 -69 195 -12Q199 25 142 31Z')
        path(A, 'M-151 25Q-204 0 -143 -43Q-72 -96 89 -76Q181 -65 187 -6Q188 16 139 25Z')
        path(G, 'M-162 12Q-194 -10 -143 -43Q-72 -96 89 -76Q174 -63 182 -21Q92 5 -162 12')
        for (let i = 0; i < 4; i++) oval(W, i * 56 - 98, -38 - sin(i * 1.04) * 19, 11, 24, 0.8)
      })
    })
    type('FRESH FROM THE MILL', 320, 584, 523, 38, R, roman, 1)
  } else if (number === 13) {
    frame(K, G)
    windowFrame(27, 27, 586, 585, () => {
      print(R, 27, 27, 586, 585)
      poly(B, 55, 28, 585, 28, 654, 506, -14, 506)
      for (let i = 0; i < 4; i++) {
        const k = i < 2 ? -1 : 1
        line(W, 7, 320 + k * (i % 2 === 0 ? 221 : 266), 20, 320 + k * (i % 2 === 0 ? 277 : 337), 495)
      }
      line(W, 7, 321, 30, 321, 494)
      line(W, 7, 14, 232, 623, 232)
      print(W, 26, 41, 592, 97)
      type('MATCH POINT', 320, 125, 538, 70, K, narrow, 4)
      const racket = () => {
        path(
          K,
          'M-89 -38Q-56 65 -17 160L-14 312Q0 325 14 312L17 160Q56 65 89 -38L52 -18Q26 95 0 137Q-27 95 -52 -18',
        )
        path(
          G,
          'M-80 -48Q-48 72 -10 159L-11 317L11 317L10 159Q48 68 80 -48L67 -32Q28 82 0 144Q-28 82 -67 -32',
        )
        print(K, -17, 198, 34, 124, 5)
        print(W, -14, 201, 28, 118, 3)
        for (let i = 0; i < 11; i++) line(K, 3, -14, 206 + 10 * i, 14, 216 + 10 * i)
        oval(K, 0, -18, 97, 125)
        oval(G, 0, -18, 92, 120)
        oval(K, 0, -18, 83, 112)
        oval(A, 0, -18, 78, 107)
        g.save()
        g.beginPath()
        g.ellipse(0, -18, 78, 107, 0, 0, turn)
        g.clip()
        for (let i = -8; i <= 8; i++) line(W, 2, 11 * i, -140, 11 * i, 109)
        for (let i = -11; i <= 11; i++) line(W, 2, -88, 11 * i - 18, 88, 11 * i - 18)
        g.restore()
        oval(K, 0, -18, 78, 107, 0, 3)
      }
      move(207, 271, -0.837, racket, 0.94)
      move(433, 271, 0.837, racket, 0.94)
      move(322, 219, 0.51, () => {
        oval(K, 0, 0, 54)
        oval(G, 0, 0, 49)
        path(W, 'M-42 -24Q12 -35 -8 -10Q-39 28 23 42M22 -42Q-35 -30 15 -9Q32 -2 42 25', 6)
      })
      print(K, 28, 486, 585, 131)
      type('FAIRFIELD', 320, 559, 489, 51, G, roman, 8)
      type('LAWN  TENNIS  CLUB', 320, 591, 357, 16, W, sans, 17)
    })
  } else if (number === 14) {
    frame(W, B)
    windowFrame(31, 31, 578, 578, () => {
      print(A, 31, 31, 578, 576)
      rayon(326, 382, W, 25, 0.23, 0.245)
      move(322, 322, 0, () => {
        oval(K, 0, 0, 249)
        for (let i = 1; i < 42; i++) oval(B, 0, 0, 87 + 3.7 * i, 87 + 3.7 * i, 0, i % 10 === 0 ? 5 : 0.86)
        for (let a of [1.026, 4.15])
          move(0, 0, a, () => {
            for (let j = 0; j < 8; j++)
              move(0, 0, j * 0.042, () => {
                line(A, j * 0.575, 0, -102, 0, -236)
              })
          })
        oval(G, 0, 0, 99)
        oval(R, 0, 0, 82)
        oval(W, 0, 0, 14)
        oval(K, 0, 0, 7)
        for (let i = 0; i < 42; i++) move(0, 0, (turn * i) / 42, () => print(K, -1, -94, 2, 7))
      })
      // Rising pendant of flight feathers.
      move(307, 344, 0.36, () => {
        path(
          K,
          'M-133 88L-214 125L-152 68Q-91 16 -87 -25Q-131 -108 -68 -207Q-64 -136 7 -103Q60 -71 63 -10Q130 -59 163 -14L202 1L155 20Q110 116 -49 88L-188 168L-156 109L-233 169Z',
        )
        path(B, 'M-88 29Q-58 -49 83 -31Q134 -58 156 -5L123 41L43 67L-65 46L-175 125Z')
        path(W, 'M-69 57Q77 81 114 -10Q132 5 148 9Q100 105 -58 77')
        path(G, 'M30 61Q88 43 105 3Q117 15 132 17Q76 69 30 61')
        poly(G, 147, -12, 188, 0, 148, 6)
        oval(K, 117, -19, 12)
        oval(W, 120, -20, 6)
        path(A, 'M-53 32Q-146 -66 -73 -189Q-69 -145 26 -91Q69 -58 29 25')
        path(W, 'M-27 31Q-102 -51 -75 -167Q-60 -119 6 -88Q55 -59 35 0')
        for (let i = 0; i < 5; i++)
          move(
            4 + i * 8,
            13 - i * 11,
            -0.546 + i * 0.045,
            () => {
              path(B, 'M0 0Q-14 -23 -8 -113Q11 -42 0 0')
            },
            (5 - i) * 0.173 + 0.3,
          )
      })
      print(B, 31, 30, 578, 89)
      type('BLUEBIRD', 320, 103, 534, 57, W, book, 0, 'bold', K)
      print(B, 31, 529, 578, 80)
      type('RECORDS', 320, 587, 389, 37, W, sans, 23)
      star(G, 82, 566, 31, 8, 0, 0.44)
      star(G, 557, 566, 31, 8, 0, 0.44)
    })
  } else {
    frame(K, W)
    type('HORIZON', 320, 130, 542, 90, W, sans, -3, 'bold', R)
    windowFrame(42, 163, 556, 356, () => {
      print(G, 25, 144, 577, 375)
      rayon(504, 371, R, 21, 0.152, 0.397)
      oval(W, 504, 371, 143)
      clouds(520, 240, 136, G)
      skyline(10, 411, 614, 118, B, A)
      skyline(18, 470, 587, 74, K, B)
      // Piers under the line.
      poly(K, 35, 398, 641, 383, 641, 425, 35, 508)
      for (let i = 0; i < 7; i++) print(K, 63 + i * 121 - i * i * 6, 398, 56 - i * 7, 175)
      poly(W, 42, 477, 605, 399, 605, 406, 42, 502)
      poly(R, 42, 486, 608, 406, 608, 410, 42, 499)
      // Streamlined electric multiple unit. The tractive magnets trace
      // a long taper that connects the leading car to the vanishing point.
      path(K, 'M-27 175L239 215Q317 223 365 285L545 337L563 387L-27 478Z')
      path(A, 'M-23 189L241 222Q307 232 355 289L545 346L559 385L-27 453Z')
      poly(B, 320, 285, 536, 341, 564, 387, 323, 407)
      for (let i = 0; i < 7; i++)
        poly(
          K,
          353 + i * 27,
          307 + i * 6,
          374 + i * 27,
          312 + i * 6,
          386 + i * 27,
          353 + i * 1.42,
          364 + i * 27,
          351 + i * 1.42,
        )
      path(K, 'M214 221Q309 221 365 284Q418 340 401 411L90 451L-18 460L-18 214Z')
      path(W, 'M173 224Q314 227 352 283Q401 341 394 402L178 424L-18 443L-18 230Z')
      path(A, 'M173 279Q285 250 349 292Q383 331 388 375L192 390L-17 410L-17 278Z')
      poly(B, -26, 214, 178, 224, 206, 416, -25, 441)
      path(K, 'M223 265Q284 249 334 277L355 313L228 326Z')
      poly(A, 232, 274, 272, 267, 279, 312, 236, 316)
      poly(B, 283, 266, 327, 281, 341, 308, 289, 312)
      poly(K, -17, 236, 178, 248, 193, 330, -17, 349)
      for (let i = 0; i < 4; i++)
        poly(A, 6 + 46 * i, 252, 41 + 46 * i, 253, 48 + 46 * i, 323 - 3 * i, 14 + 46 * i, 325 - 3 * i)
      path(R, 'M-27 363L190 341Q300 316 377 345L385 363Q317 347 243 364L-27 402Z')
      for (let i = 0; i < 4; i++) line(K, 3, 6, 416 + i * 7, 220, 387 + i * 7, 384, 372 + i * 6)
      oval(K, 297, 351, 32)
      oval(G, 297, 349, 27)
      oval(W, 297, 349, 20)
      star(W, 297, 349, 65)
    })
    type('COAST   •   CITY   •   HILLS', 320, 581, 488, 32, G, roman, 3)
  }
  g.restore()
}
