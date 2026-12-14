// Paint inside the 244 by 54 unit trimming frame. Each job is
// rasterised oversize and converted to a signed-distance engraving.
export function studio(g) {
  let white = '#fff',
    black = '#000'
  const serif = '"C059", "Latin Modern Roman", serif',
    antique = '"Bitstream Charter", serif',
    face = '"Nimbus Roman",serif',
    book = '"URW Bookman",serif',
    rounded = '"URW Gothic", sans-serif',
    light = '"Latin Modern Roman Demi",serif',
    bold = '"DejaVu Sans Condensed",sans-serif',
    sans = '"Nimbus Sans",sans-serif',
    narrow = '"Nimbus Sans Narrow","DejaVu Sans Condensed",sans-serif',
    human = '"Noto Sans",sans-serif',
    small = '"P052",serif',
    mono = '"DejaVu Sans Mono",monospace'
  function at(x, y, a, paint) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    paint()
    g.restore()
  }
  function oval(x, y, w, h, r = 0, c = white) {
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    if (r) {
      g.lineWidth = r
      g.strokeStyle = c
      g.stroke()
    } else {
      g.fillStyle = c
      g.fill()
    }
  }
  function dot(x, y, r, c = white) {
    oval(x, y, r, r, 0, c)
  }
  function ring(x, y, r, t = 1.3, c = white) {
    oval(x, y, r, r, t, c)
  }
  function line(w, ...pts) {
    let c = white
    if (typeof pts.at(-1) === 'string') c = pts.pop()
    g.beginPath()
    for (let p of pts) g.lineTo(...p)
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke()
  }
  function rect(x, y, w, h, c = white, r = 0, t = 0) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    if (t) {
      g.lineWidth = t
      g.strokeStyle = c
      g.stroke()
    } else {
      g.fillStyle = c
      g.fill()
    }
  }
  function poly(...pts) {
    let c = white
    if (typeof pts.at(-1) === 'string') c = pts.pop()
    g.beginPath()
    for (let p of pts) g.lineTo(...p)
    g.closePath()
    g.fillStyle = c
    g.fill()
  }
  function rays(x, y, n, inner, outer, thick = 1, base = 0, arc = Math.PI * 2) {
    for (let i = 0; i < n; i++) at(x, y, base + (arc * i) / n, () => line(thick, [0, inner], [0, outer]))
  }
  function star(x, y, r, n = 4, k = 0.32, a = 0, c = white) {
    let p = []
    for (let i = 0; i < n * 2; i++) {
      const t = (Math.PI * i) / n + a,
        m = i % 2 ? r * k : r
      p.push([x + Math.cos(t) * m, y + Math.sin(t) * m])
    }
    poly(...p, c)
  }
  function rule(x, y, w, r = 1, c = white) {
    if (w > 0) rect(x - 0.5 * w, y - 0.5 * r, w, r, c)
  }
  function type(
    text,
    x,
    y,
    size,
    family = sans,
    width = 240,
    weight = 700,
    spacing = 0,
    italic = false,
    t = 0.135,
    colour = white,
    height = 60,
  ) {
    g.save()
    g.textBaseline = 'alphabetic'
    g.textAlign = 'left'
    g.font = (italic ? 'italic ' : '') + weight + ' ' + size + 'px ' + family
    g.letterSpacing = spacing + 'px'
    g.fillStyle = colour
    g.strokeStyle = colour
    const m = g.measureText(text)
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
    const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    let sx = Math.min(1.17, width / Math.max(1, w))
    let sy = Math.min(1, height / Math.max(1, h))
    let u = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * 0.5,
      v = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5
    g.translate(x, y)
    g.scale(sx, sy)
    if (t > 0) {
      g.lineWidth = t
      g.strokeText(text, u, v)
    }
    g.fillText(text, u, v)
    g.restore()
    return w * sx
  }
  function surrounds(w, y, t = 1) {
    let gap = (232 - w) / 2 - 6
    if (gap > 3) for (let s of [-1, 1]) rule(122 + s * (w / 2 + 6 + gap * 0.5), y, gap, t)
  }
  function wing(x, y, s, n = 3) {
    at(x, y, 0, () => {
      g.scale(s, 1)
      for (let i = 0; i < n; i++)
        poly([0, i * 3.6], [2, i * 3.6 - 2.19], [19 - i * 4, i * 3.6 - 2.19], [15 - i * 4, i * 3.6])
    })
  }
  function sprig(x, y, s) {
    at(x, y, 0, () => {
      g.scale(s, 1)
      const u = (i) => i * 2.56 - 0.751 * Math.sin(i * 1.187)
      for (let i = 0; i < 8; i++) {
        line(0.861, [u(i), -3.166 * i], [u(i + 1), -3.166 * (i + 1)])
        for (let t of [-1, 1])
          if (i % 2 === 0 || t > 0)
            at(u(i) + 3.351 * t, -3.166 * i - 2.718, t * 0.791, () => oval(0, 0, 1.642, 4.625))
      }
      poly([u(8) - 0.68, -24], [u(8) + 2.19, -31], [u(8) + 1.976, -26])
    })
  }
  function key(x, y, w, h, r = 1) {
    rect(x, y, w, h, white, Math.min(1, h * 0.4), r)
    for (let s of [-1, 1]) {
      let q = s < 0 ? x : x + w
      for (let t of [-1, 1]) {
        let v = t < 0 ? y : y + h
        line(
          1.35,
          [q - 12 * s, v - 2.31 * t],
          [q - 6 * s, v - 2.31 * t],
          [q - 6 * s, v - 6 * t],
          [q - 2.31 * s, v - 6 * t],
          [q - 2.31 * s, v - 10 * t],
        )
      }
    }
  }
  function bridge(text, y = 45, s = 1.25) {
    let w = type(text, 122, y, 10.3, human, 188, 700, s, false, 0.161, white, 9.1)
    surrounds(w, y, 1.011)
  }
  function circlet(x, y, initial) {
    ring(x, y, 19.36, 1.451)
    ring(x, y, 16.17, 0.845)
    type(initial, x, y, 32, small, 21, 700, 0, false, 0.113, white, 22.765)
    for (let s of [-1, 1]) dot(x + s * 17.89, y, 1.016)
  }
  function first(name) {
    return name.replace(/^The /, '').charAt(0).toUpperCase()
  }
  function nameBoard(job) {
    const { name, line: tag, style, code } = job
    const cap = name.toUpperCase(),
      initial = first(name)
    const main = (
      y,
      family,
      size,
      width = 237,
      tracking = 0,
      heavy = 700,
      italic = false,
      stroke = 0.17,
      h = 31,
    ) => type(italic ? name : cap, 122, y, size, family, width, heavy, tracking, italic, stroke, white, h)
    if (style === 0) {
      key(1.05, 1.1, 241.9, 51.8, 1.019)
      main(20, small, 34, 213, 1.62, 700, false, 0.39, 23.2)
      type(tag, 122, 40.25, 10.27, human, 198, 700, 1.061, false, 0.224, white, 8.481)
      for (let x of [16, 228]) star(x, 40.5, 3.148, 4)
    } else if (style === 1) {
      let w = main(27.4, bold, 49, 231, 1.736, 900, false, 0.251, 31.8)
      if (w < 198) for (let s of [-1, 1]) dot(122 + s * (w * 0.5 + 10.9), 27, 3.428)
      for (let v of [4, 49.5]) rule(122, v, 232, 1.872)
    } else if (style === 2) {
      for (let s of [-1, 1]) sprig(122 - 114 * s, 39, s)
      type(name, 122, 19.315, 35, face, 169, 700, 0.019, true, 0.28, white, 28.581)
      type(tag, 122, 42.621, 9.716, antique, 178, 700, 1.481, false, 0.272, white, 8.91)
    } else if (style === 3) {
      let w = type(cap, 122, 27, 45, light, 231, 600, 2.191, false, 0.461, white, 36.21)
      if (w < 179) for (let s of [-1, 1]) wing(122 + s * (w * 0.5 + 7), 25, s)
    } else if (style === 4) {
      circlet(23.426, 27.29, initial)
      type(cap, 145, 20.6, 32, narrow, 186, 700, 1.077, false, 0.043, white, 24.21)
      type(tag, 145, 41.433, 9.471, sans, 184, 600, 1.092, false, 0.071, white, 8.251)
    } else if (style === 5) {
      type(name, 122, 27.128, 44, book, 231, 700, -0.531, false, 0.134, white, 34.629)
      for (let v of [2.871, 50.967]) {
        rule(122, v, 211, 1.067)
        for (let s of [-1, 1]) star(122 + s * 111.432, v, 3.046, 4, 0.341)
      }
    } else if (style === 6) {
      const w = type(tag, 122, 8.431, 10.055, mono, 155, 700, 1.05, false, 0.19, white, 8.831)
      surrounds(w, 8.431, 1.191)
      type(name, 122, 32.065, 35, book, 228, 700, 0.226, true, 0.121, white, 30.891)
    } else if (style === 7) {
      for (let s of [-1, 1]) {
        star(122 + s * 109, 22.57, 9.55, 4, 0.294)
        dot(122 + s * 109, 9.582, 1.61)
        dot(122 + s * 109, 35.577, 1.624)
      }
      type(name, 122, 20.8, 39.167, small, 191, 700, 0.101, true, 0.33, white, 30.281)
      bridge(tag, 44.817, 1.338)
    } else if (style === 8) {
      let w = main(18.46, sans, 40, 227, 1.31, 700, false, 0.224, 26.318)
      bridge(tag, 43.447, 1.72)
      if (w < 204)
        for (let t of [-1, 1]) star(122 + t * (w * 0.5 + 9.872), 19.347, 6.239, 5, 0.491, -Math.PI * 0.5)
    } else if (style === 9) {
      type(cap, 122, 27.014, 51.434, narrow, 224, 700, 3.419, false, 0.498, white, 34.689)
      for (let s of [-1, 1])
        for (let i = 0; i < 2; i++)
          rule(122, 27 + s * (21.729 + i * 3.156), 228 - i * 16, 1.791 - i * 0.662)
    } else if (style === 10) {
      let w = main(20.91, serif, 35.314, 215, 1.094, 700, false, 0.289, 25.691)
      for (let s of [-1, 1]) {
        let x = 122 + s * Math.max(116.14, w * 0.5 + 6)
        star(x, 20.168, 4.523, 4, 0.326)
        for (let v of [8.761, 31.748]) dot(x, v, 1.513)
      }
      bridge(tag, 42.883, 1.384)
    } else if (style === 11) {
      let w = type(cap, 122, 21.394, 37.751, antique, 228, 700, 0.588, false, 0.364, white, 26.588)
      type(tag, 122, 44.229, 10.481, narrow, 185, 700, 1.724, false, 0.145, white, 8.846)
      if (w < 172) for (let s of [-1, 1]) wing(122 + s * (w * 0.5 + 8), 18.443, s, 4)
    } else if (style === 12) {
      let w = type(cap, 122, 26.681, 36.151, rounded, 236, 500, 2.604, false, 0.189, white, 34)
      if (w < 184)
        for (let s of [-1, 1]) {
          let x = 122 + s * (w * 0.5 + 13.52)
          ring(x, 26.71, 6.249, 1.092)
          dot(x, 26.71, 2.717)
        }
    } else if (style === 13) {
      const w = type(name, 122, 19.419, 33.158, human, 234, 800, -0.486, false, 0.069, white, 29.451)
      if (w < 186) for (let s of [-1, 1]) rule(122 + s * (w * 0.5 + 14.3), 20.117, 16.7, 3.68)
      type(tag, 122, 43.127, 10.254, sans, 211, 700, 2.244, false, 0.226, white, 8.761)
    } else if (style === 14) {
      type(cap, 122, 19.783, 34.682, face, 226, 700, 2.355, false, 0.414, white, 24.27)
      let w = type(tag, 122, 43.683, 11.141, narrow, 158, 700, 0.867, false, 0.149, white, 8.861)
      for (let s of [-1, 1]) {
        const x = 122 + s * (w * 0.5 + 8.19),
          p = 122 + 111.314 * s
        star(x, 43.74, 3.786, 4, 0.441)
        rule((x + p) * 0.5 + s * 2.93, 43.769, Math.abs(x - p) - 6.04, 1.387)
      }
    } else {
      type(cap, 142.413, 26.8, 33.694, sans, 190, 700, 1.297, false, 0.185, white, 31.863)
      at(22.279, 26.712, 0, () => device(code, 1))
      line(1.217, [42, 7.381], [42, 46.611])
    }
  }
  function device(code, k = 0) {
    // Each emblem fits a radius of 19. Designed as a single cut mask.
    if (code === 0) {
      const u = (x, y, t) => [x * t, y]
      for (let t of [-1, 1]) {
        line(1.66, u(0, 11, t), u(6, 9, t), u(17, 9, t), u(17, -11, t), u(15, -11, t))
        poly(
          u(0.92, 7.663, t),
          u(6, 5, t),
          u(13.856, 5, t),
          u(13.856, -13, t),
          u(7.419, -13, t),
          u(0.96, -9.847, t),
        )
        for (let i = 0; i < 3; i++)
          line(
            1.13,
            u(3.53, -5.727 + i * 3.296, t),
            u(6.614, -7.184 + i * 3.296, t),
            u(11.542, -7.184 + i * 3.296, t),
            black,
          )
      }
      if (k !== 1) star(0, -14.93, 3.925)
    } else if (code === 1) {
      rect(-4.41, -13, 8.82, 3.4, white, 0.868)
      rect(-3.361, -9.9, 6.722, 6.781)
      poly([-3.36, -3.35], [3.36, -3.35], [7.834, 1.56], [7.834, 14.59], [-7.834, 14.59], [-7.834, 1.56])
      rect(-6.16, 3.14, 12.32, 8.911, black, 1.17)
      star(0, 7.296, 3.466, 4, 0.393)
      for (let s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          let x = (12.46 + (i % 2 ? 0.89 : -0.38)) * s
          dot(x, 2 + i * 4.3, 1.9)
        }
    } else if (code === 2) {
      for (let i = 0; i < 8; i++) at(0, 0, i * Math.PI * 0.25, () => oval(0, -10.16, 3.652, 6.23))
      dot(0, 0, 5.62, black)
      dot(0, 0, 4.358)
      if (k === 1) ring(0, 0, 18.7, 1.1)
    } else if (code === 3) {
      for (let s of [-1, 1]) {
        at(0, 0, s * 0.662, () => {
          ring(0, 12.12, 4.368, 2.183)
          poly([-1.851, 8.23], [-1.18, -16.87], [1.286, -13.457], [1.853, 8.23])
        })
      }
      dot(0, 0, 2.76)
      dot(0, 0, 1.041, black)
    } else if (code === 4) {
      g.beginPath()
      g.moveTo(-16.215, 4.6)
      g.bezierCurveTo(-14.73, -14.85, 14.288, -14.262, 16.25, 4.595)
      g.lineTo(12.527, 8.464)
      g.lineTo(-12.213, 8.521)
      g.closePath()
      g.fillStyle = white
      g.fill()
      for (let i = -1; i < 2; i++)
        poly(
          [i * 7.046 - 4.356, -11.873],
          [i * 7.046 + 1.726, 1.326],
          [i * 7.046 + 1.682, -2.166],
          [i * 7.046 - 1.106, -13.591],
          black,
        )
      rule(0, 11.613, 26.845, 1.573)
      for (let i = -1; i <= 1; i++) at(6.116 * i, -14.196, i * 0.367, () => oval(0, 0, 1.123, 2.85))
    } else if (code === 5) {
      line(1.662, [0, -17.273], [0, -9.211])
      dot(0, -9.217, 2.873)
      poly([-6.213, -6.927], [6.214, -6.927], [13.243, 4.074], [-13.245, 4.074])
      oval(0, 7.482, 3.621, 2.461)
      for (let i = -2; i <= 2; i++) at(0, 4.013, i * 0.538, () => line(1.569, [0, 8.326], [0, 13.473]))
    } else if (code === 6) {
      ring(0, 0, 15.333, 2.017)
      rays(0, 0, 12, 10.9, 13.331, 1.338)
      line(2.19, [-7.267, -4.422], [0, 0], [5.648, -8.334])
      dot(0, 0, 2.559)
      line(1.026, [0, 0], [3.114, 9.451])
    } else if (code === 7) {
      ring(0, 0, 14.5, 2.156)
      dot(0, 0, 11.41)
      for (let i of [-1, 1]) for (let j of [-1, 1]) dot(i * 3.882, j * 3.882, 2.332, black)
      at(11.121, -9.657, 0.81, () => {
        rect(-0.879, -8.398, 1.758, 22.384, white, 0.879)
        dot(0, -6.545, 1.812)
      })
    } else if (code === 8) {
      const edges = [
        [4, 14.265],
        [6.834, 13.171],
        [11.634, 6.509],
        [12.655, 0.612],
        [8.09, -5.181],
        [5.246, -7.584],
        [5, -11.326],
        [8, -13.376],
        [8, -15],
      ]
      poly(
        ...edges,
        ...edges
          .slice()
          .reverse()
          .map(([x, y]) => [-x, y]),
      )
      rule(0, -1.178, 23, 1.605, black)
      rule(0, 7.226, 21.349, 1.624, black)
      for (let i = -1; i <= 1; i++) star(i * 6.329, 3.114, 3.676, 4, 0.492, 0, black)
    } else if (code === 9) {
      ring(10.307, 2.462, 5.072, 2.771)
      poly(
        [-12.686, -4.361],
        [10.277, -4.361],
        [9.682, 4.198],
        [6.228, 9.117],
        [-7.632, 9.117],
        [-11.648, 5.079],
      )
      rule(-0.773, 12.173, 27.973, 2.196)
      for (let i = 0; i < 3; i++) {
        const x = -6.939 + i * 6.048
        line(1.756, [x, -7.127], [x + 1.06, -9.363], [x - 0.62, -12.337], [x + 0.742, -15.188])
      }
    } else if (code === 10) {
      rect(-16.042, -8.536, 32.084, 20.918, white, 3.113)
      poly([-7.7, -8.41], [-5.467, -12.296], [5.247, -12.296], [7.126, -8.41])
      dot(0, 1.315, 9.311, black)
      ring(0, 1.315, 6.72, 1.462)
      dot(2.992, -0.636, 1.982)
      rect(-13.847, -6.473, 5, 2.69, black, 0.54)
    } else {
      rect(-16.913, -12.461, 33.827, 25.284, white, 0.633, 2.03)
      dot(-6.657, -5.283, 3.824)
      poly(
        [-13.837, 9.447],
        [-4.017, -2.266],
        [-0.342, 1.864],
        [5.778, -6.105],
        [13.85, 5.163],
        [13.837, 9.447],
      )
    }
  }
  const trade = [
    'BOOKSELLER',
    'THE CELLAR',
    'FLORIST',
    'FABRICS',
    'BAKERY',
    'LIGHTING',
    'CLOCKS',
    'TAILOR',
    'POTTERY',
    'COFFEE',
    'PHOTO LAB',
    'GALLERY',
  ]
  const service = [
    'RARE EDITIONS',
    'TASTING ROOM',
    'CUT FLOWERS',
    'SILK & WOOL',
    'FRESH BREAD',
    'LAMP REPAIR',
    'WATCH REPAIR',
    'ALTERATIONS',
    'HAND THROWN',
    'ROASTED HERE',
    'DEVELOPING',
    'EXHIBITION',
  ]
  const offer = [
    'BOOKS BOUGHT & SOLD',
    'BY THE GLASS',
    'ORDER A BOUQUET',
    'FABRICS BY THE YARD',
    'TODAY’S BAKES',
    'FINE LAMP SHADES',
    'CLOCKS RESTORED',
    'MADE TO MEASURE',
    'POTS & PLANTERS',
    'TAKEAWAY COFFEE',
    'SAME DAY PRINTS',
    'ORIGINAL PAINTINGS',
  ]
  const civic = [
    'SEAT OF THE COUNCIL',
    'CITY ELECTRIC',
    'THE SURVEY OFFICE',
    'QUAYSIDE MILLS',
    'BELLWETHER BANK',
    'FOUNDRY STORES',
    'UNION TRUST',
    'CIVIC RECORDS',
    'FREIGHT OFFICE',
    'THE WORKSHOP',
    'LIGHT & WATER',
    'COLD STORAGE',
    'CANAL WAREHOUSE',
    'SCHOOL OF DESIGN',
    'THE PRESS',
    'COMMERCIAL BANK',
  ]
  const placards = ['COME IN', 'OPEN', 'DELIVERIES', 'PUSH', 'PULL', 'STUDIO', 'PLEASE KNOCK', 'BELLWETHER']
  function extras(id) {
    if (id < 944) {
      let text = ['RESIDENTS', 'BICYCLES', 'ORDER DESK', 'PUBLIC ENTRANCE', 'PRIVATE'][id - 939]
      type(text, 122, 26.92, 37, narrow, 223, 700, 1.634)
      return
    }
    if (id < 956) {
      for (let j = 0; j < 4; j++) {
        at(26 + 64 * j, 27, 0, () => {
          if (j === 1) ring(0, 0, 21.678, 1.242)
          if (j === 2) {
            rays(0, 0, 16, 19.021, 22.798, 1.612)
            ring(0, 0, 18.671, 1.171)
          }
          if (j === 3) {
            g.scale(1.106, 1.106)
            g.rotate(-0.168)
          }
          if (j === 2) g.scale(0.835, 0.835)
          if (j === 1) g.scale(0.932, 0.932)
          device(id - 944, j)
        })
      }
      return
    }
    if (id < 968) {
      let code = id - 956
      at(24, 27.361, 0, () => device(code, 0))
      line(1.58, [46.436, 8.126], [46.436, 46.473])
      type(trade[code], 144.61, 27.435, 36.274, narrow, 182, 700, 1.206, false, 0.352, white, 32.173)
    } else if (id < 980) {
      let code = id - 968
      type(service[code], 122, 27.339, 36.162, serif, 228, 700, 1.711, false, 0.278, white, 31.137)
      for (let t of [-1, 1]) rule(122, 27 + t * 21.568, 224, 1.557)
    } else if (id < 992) {
      let code = id - 980
      type(offer[code], 122, 27.351, 30.083, human, 238, 800, 1.275, false, 0.081, white, 30.527)
    } else if (id < 1000) {
      type(placards[id - 992], 122, 26.935, 44.553, bold, 229, 800, 1.491, false, 0.076, white, 31.741)
    } else if (id < 1004) {
      for (let j = 0; j < 4; j++) {
        let t = (id - 1000) * 4 + j
        type(
          '0123456789ABC№•&'[t],
          26 + j * 64,
          27,
          56.69,
          narrow,
          34.147,
          700,
          0,
          false,
          0.782,
          white,
          44.361,
        )
      }
    } else if (id < 1020) {
      let code = id - 1004
      type(
        civic[code],
        122,
        26.586,
        36.227,
        code % 2 ? bold : small,
        234,
        700,
        1.231,
        false,
        0.357,
        white,
        29.683,
      )
    } else {
      const t = ['FLATS', 'BELLWETHER', 'THE EXCHANGE', 'RECEIVING'][id - 1020]
      type(t, 122, 26.673, 39.831, antique, 226, 700, 1.572, false, 0.331, white, 32.216)
    }
  }
  return { nameBoard, extras }
}
