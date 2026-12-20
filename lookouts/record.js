// Make a set of mono loops at known directions. The generator runs in a
// worker and has no dependencies or network access. Different periods let
// the individual sounds move in and out of coincidence on a long visit.
function fieldRecordings(slug) {
  const rate = 24000,
    tau = 2 * Math.PI
  const { cos, sin, sqrt, exp, abs, PI } = Math
  let state = 271821
  for (const letter of slug) state = (Math.imul(state, 1664525) + letter.charCodeAt(0)) >>> 0
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const white = () => random() * 2 - 1
  const bank = []
  function track(azimuth, elevation, duration) {
    return {
      azimuth: (azimuth * PI) / 180,
      elevation: (elevation * PI) / 180,
      rate,
      samples: new Float32Array(Math.round(rate * duration)),
    }
  }
  function master(track, db, ceiling = 0.16) {
    const v = track.samples
    let p = 0,
      power = 0
    for (let i = 0; i < v.length; i++) {
      p = Math.max(p, abs(v[i]))
      power += v[i] * v[i]
    }
    const gain = Math.min(ceiling / (p || 1), 10 ** (db / 20) / sqrt(power / v.length || 1))
    for (let i = 0; i < v.length; i++) v[i] *= gain
    bank.push(track)
  }
  function band(low, high) {
    const l = 1 - exp((-tau * low) / rate),
      h = 1 - exp((-tau * high) / rate)
    let a = 0,
      b = 0,
      c = 0,
      d = 0
    return () => {
      const x = white()
      a += l * (x - a)
      const upper = x - a
      b += l * (upper - b)
      c += h * (upper - b - c)
      d += h * (c - d)
      return d
    }
  }
  // Start with a warm filter. Fade between equivalent heads with
  // constant power, avoiding an audible cut in wind and rain.
  function bed(heading, el, seconds, low, high, db, rough = 0.29, swell = 0.095, tone = 0) {
    const layer = track(heading, el, seconds)
    const v = layer.samples,
      n = v.length
    const overlap = Math.round(0.547 * rate),
      noise = band(low, high)
    const a = random() * tau,
      b = random() * tau,
      c = random() * tau
    for (let j = -850; j < n + overlap; j++) {
      const t = j / rate
      const wave =
        0.65 * sin(t * tau * swell + a) +
        0.48 * sin(t * tau * swell * 1.641 + b) +
        0.201 * cos(t * tau * swell * 4.236 + c)
      let value = noise() * (1 + wave * rough)
      if (tone) {
        const motor = tau * tone * t + 0.26 * wave + 0.119 * sin(t * 7.34)
        value +=
          0.038 *
          (sin(motor) + 0.32 * sin(motor * 2 + 0.91) + 0.19 * cos(motor * 4 - 0.28)) *
          (1 + rough * 0.54 * wave)
      }
      if (j < 0) continue
      if (j < n) v[j] = value
      else {
        const i = j - n
        const f = ((i / (overlap - 1)) * PI) / 2
        v[i] = v[i] * sin(f) + value * cos(f)
      }
    }
    master(layer, db)
  }
  function stroke(layer, time, length, timbre) {
    const k = Math.round(time * rate),
      count = Math.round(length * rate)
    const s = layer.samples
    for (let i = 0; i < count; i++) {
      const f = i / count,
        t = i / rate
      const fade = Math.min(1, t * 790, (length - t) * 64)
      s[(k + i) % s.length] += timbre(t, f) * fade
    }
  }
  function strike(layer, time, frequency, tail, amount = 1, sharp = 0.09) {
    const r = frequency * tau
    const noise = band(700, 6400)
    stroke(
      layer,
      time,
      tail * 6,
      (t) =>
        amount *
        ((sin(r * t) + 0.46 * sin(r * 2.671 * t) + 0.18 * sin(r * 4.138 * t)) * exp(-t / tail) +
          sharp * noise() * exp(-t * 87)),
    )
  }
  function calls(heading, period, hz, offset) {
    const song = track(heading, 19, period)
    for (let turn = 0; turn < 4; turn++) {
      const base = offset + (turn * period) / 4 + 0.71 * random()
      const root = hz * (0.91 + 0.12 * random())
      const phrase = turn === 1 ? 5 : turn === 2 ? 2 : 3
      let gap = 0
      for (let i = 0; i < phrase; i++) {
        const dur = 0.091 + 0.151 * random()
        let cycle = 0
        const start = root * (0.92 + 0.21 * random())
        const character = i % 2 ? 0.22 : -0.19
        stroke(song, base + gap, dur, (t, f) => {
          const freq =
            start * (1 + character * sin(PI * f) + 0.061 * sin(f * 8) + 0.039 * sin(t * 241) - 0.086 * f)
          cycle += (tau * freq) / rate
          return (sin(cycle) + 0.073 * sin(2 * cycle + 0.18)) * sin(PI * f) ** 2 * (1 - 0.42 * f)
        })
        gap += dur + 0.056 + 0.13 * random()
      }
    }
    master(song, -47, 0.04)
  }
  // The passing tyre moves between two emitters. Retard the harmonics by
  // propagation time and pan with the angle subtended by the moving car.
  function traffic(angle, seconds, wet = false) {
    const a = track(angle, 0, seconds),
      b = track(angle + 180, 0, seconds)
    const tyres = band(wet ? 670 : 220, wet ? 9100 : 4180)
    const body = band(60, 510)
    for (const [start, side, speed, pitch] of [
      [1, 1, 14.3, 73.6],
      [seconds * 0.516, -1, 20.2, 84.3],
    ]) {
      const near = side > 0 ? 6.79 : 11.31
      const ratio = wet ? 0.47 : 0.31
      const len = 7.45
      const begin = Math.floor(start * rate)
      for (let j = 0; j < Math.floor(rate * len); j++) {
        const v = j / rate
        const x = (v - len / 2) * speed
        const d = sqrt(x * x + near * near)
        const rise = tau * pitch * (v - d / 343)
        const rove = sin(rise) + 0.46 * sin(rise * 1.5) + 0.24 * sin(3 * rise)
        const power =
          (near / d) ** 1.21 * sin((PI * v) / len) * (ratio * tyres() + 1.42 * body() + 0.05 * rove)
        const pan = (x / d) * side
        a.samples[begin + j] += sqrt((1 - pan) * 0.5) * power
        b.samples[begin + j] += sqrt((1 + pan) * 0.5) * power
      }
    }
    master(a, -38, 0.115)
    master(b, -38, 0.115)
  }
  function rain(az, secs) {
    const layer = track(az, 39, secs)
    for (let i = 0; i < 88; i++) {
      const t = random() * secs
      const f = 510 + random() ** 2 * 1690
      strike(layer, t, f, 0.009 + 0.012 * random(), 0.15 + random() ** 3, 3.54)
    }
    master(layer, -43, 0.067)
  }
  function ripples(az, secs) {
    const layer = track(az, -21, secs)
    const foam = band(420, 6800)
    for (let j = 0; j < 14; j++) {
      const count = 7 + random() * 21
      const t = (j * secs) / 14 + random() * 0.47
      for (let i = 0; i < count; i++) {
        const f = (380 + 2140 * random()) * tau
        const weight = 0.2 + 0.8 * random()
        stroke(
          layer,
          t + random() * 0.61,
          0.036 + 0.048 * random(),
          (t, x) => weight * (sin(f * t * (1 + x * 0.155)) + 0.78 * foam()) * exp(-6 * x),
        )
      }
    }
    master(layer, -43, 0.077)
  }
  // Each side of the street gets its own timing and reflections. Leave
  // room between these gestures for the soft continuous bed underneath.
  function brass(angle, el, period, notes, level = -44) {
    const layer = track(angle, el, period)
    const steam = band(900, 3100)
    for (const [t, hz, d, v = 1] of notes) {
      const tone = hz * tau,
        phase = random() * 4
      stroke(layer, t, d, (s, f) => {
        const breath = Math.min(1, s * 11, (d - s) * 6)
        const h = s * tone + 0.93 * sin(5 * s + phase) + 0.03 * sin(s * 36) - 0.13 * sin(f * 21)
        const reed =
          sin(h) +
          0.412 * sin(2 * h + 0.13) +
          0.183 * sin(3 * h + phase) +
          0.069 * sin(h * 5.01) +
          0.071 * steam()
        return v * breath * (0.86 + 0.14 * sin(f * PI)) * reed
      })
    }
    master(layer, level, 0.091)
  }
  function steps(angle, duration, period, level = -45) {
    const street = track(angle, -15, duration)
    const grit = band(1430, 9180),
      sole = band(62, 683)
    for (let i = 0; i < 21; i++) {
      const v = i / 21,
        t = 1.38 + i * period + 0.021 * white()
      const power = (0.53 + 0.14 * white()) / (1 + 13 * (v - 0.5) ** 2)
      stroke(street, t, 0.19, (s) => power * (0.437 * grit() + 3.62 * sole()) * exp(-31 * s))
      stroke(
        street,
        t + 0.124,
        0.213,
        (s, f) => power * (0.4 * grit() + 0.753 * sole()) * exp(-17 * s) * sin(f * PI * 1.25),
      )
    }
    master(street, level, 0.082)
  }
  function chime(angle, el, duration, notes, level = -43) {
    const tower = track(angle, el, duration)
    const wall = track(angle + 128, el * 0.4, duration)
    for (const [t, f, k = 0.36, v = 1] of notes) {
      strike(tower, t, f, k, v, 0.162)
      strike(tower, t + 0.004, f * 1.00276, k * 0.94, v * 0.39, 0.045)
      strike(wall, t + 0.123, f, k * 1.267, v * 0.37, 0.03)
      strike(wall, t + 0.245, f * 0.9997, k * 1.57, v * 0.22, 0.05)
    }
    master(tower, level, 0.081)
    master(wall, level - 9, 0.044)
  }
  function awning(angle) {
    // Cloth in the wind and a few cutlery taps from the stalls.
    bed(angle, 29, 12.586, 717, 5400, -42, 0.56, 0.328)
    const dishes = track(angle + 81, -4, 18.761)
    for (let i = 0; i < 16; i++) {
      const t = 0.6 + random() * 17.2
      const h = 870 + random() * 653
      strike(dishes, t, h, 0.11, 0.51 + random() * 0.38, 0.571)
      strike(dishes, t + 0.071, 428 + h * 0.42, 0.073, 0.29, 0.817)
    }
    master(dishes, -45, 0.057)
  }
  if (slug === 'court') {
    bed(302, 21, 15.32, 92, 1230, -36, 0.214)
    bed(73, 12, 11.161, 330, 1816, -38, 0.316)
    // Fountain ahead. A tram bell behind the left arcade.
    bed(4, -1, 10.136, 738, 6730, -38, 0.41, 0.13)
    ripples(7, 18.18)
    chime(278, 4, 27.161, [
      [2.25, 486, 0.314],
      [2.618, 486, 0.356],
      [16.3, 603, 0.32, 0.52],
    ])
    steps(69, 18.097, 0.442, -41)
    steps(206, 23.931, 0.57)
  } else if (slug === 'green') {
    bed(72, 8, 15.28, 110, 1236, -34, 0.246)
    bed(201, 20, 12.408, 700, 3610, -39, 0.52)
    bed(132, -10, 11.815, 98, 385, -39, 0.47, 0.14, 118)
    chime(
      128,
      3,
      22.814,
      [
        [1.79, 486],
        [2.14, 486],
        [15.26, 486, 0.37, 0.6],
      ],
      -41,
    )
    traffic(37, 23.81)
    steps(254, 21, 0.384, -42)
  } else if (slug === 'glass' || slug === 'citrine') {
    const quay = slug === 'citrine'
    bed(63, 0, 10.396, 86, 976, -34, 0.22)
    bed(222, 19, 15.349, 362, 1828, -37, 0.41)
    steps(115, 17.218, 0.401, -42)
    steps(287, 19.121, 0.5, -44)
    awning(154)
    if (quay) {
      ripples(0, 20.954)
      brass(
        7,
        1,
        25.781,
        [
          [8.21, 219, 0.82],
          [8.264, 275.3, 0.763, 0.661],
        ],
        -46,
      )
    } else calls(82, 27.12, 1810, 0.571)
  } else if (slug === 'dawn') {
    bed(97, -8, 10.42, 68, 980, -35, 0.414)
    bed(270, 4, 13.664, 322, 2380, -37, 0.37)
    bed(91, -69, 12.939, 50, 543, -37, 0.493, 0.174, 62.4)
    chime(
      132,
      -27,
      28.561,
      [
        [4.1, 392, 1.3],
        [5.854, 329.62, 1.1],
        [7.51, 261.63, 1.512],
      ],
      -48,
    )
  } else if (slug === 'whale') {
    bed(296, 3, 13.91, 95, 1230, -35, 0.48)
    bed(80, 54, 14.113, 180, 1397, -38, 0.45, 0.11, 117.87)
    bed(128, 4, 11.195, 723, 3217, -39, 0.43)
    // Three slow exchanges with the lamps above the arch.
    brass(
      3,
      56,
      39.12,
      [
        [0.71, 196, 3.97],
        [1.826, 293.66, 2.845, 0.51],
        [10.1, 164.81, 3.71],
        [10.815, 246.94, 2.769, 0.52],
        [23.118, 220, 5.43],
        [24.086, 329.62, 4.284, 0.645],
      ],
      -40,
    )
    chime(
      19,
      64,
      39.12,
      [
        [2.813, 587, 0.89],
        [11.236, 494, 0.71],
        [26.738, 659, 0.666],
        [28.819, 494, 1.11],
      ],
      -46,
    )
    steps(129, 24.623, 0.493, -48)
  } else if (slug === 'buoy' || slug === 'watch') {
    const beam = slug === 'watch'
    bed(95, 6, 11.309, 66, 890, -36, 0.266)
    bed(272, 12, 16.778, 258, 3387, -38, 0.42)
    bed(beam ? 204 : 115, -7, 14.511, 70, 480, -39, 0.217, 0.223, beam ? 68 : 89.13)
    ripples(233, 16.243)
    ripples(103, 17.187)
    brass(
      beam ? 166 : 117,
      -5,
      27.921,
      [
        [2.174, 219.21, 0.86],
        [2.2, 275.71, 0.84, 0.613],
        [3.763, 219.21, 0.571],
        [3.78, 275.71, 0.53, 0.61],
      ],
      beam ? -45 : -41,
    )
    if (beam)
      chime(
        18,
        -17,
        21.621,
        [
          [7.611, 373, 0.61],
          [8.918, 373, 0.59],
          [10.19, 373, 0.543],
        ],
        -41,
      )
    else steps(172, 18.949, 0.456)
  } else if (slug === 'luna') {
    bed(256, 4, 10.459, 185, 917, -36, 0.33)
    bed(84, 11, 12.96, 283, 3126, -39, 0.35)
    bed(48, 0, 10.323, 529, 6121, -35, 0.28, 0.127)
    ripples(36, 14.264)
    ripples(115, 17.783)
    awning(161)
    steps(258, 23.593, 0.53)
  } else if (slug === 'parade' || slug === 'mill') {
    const works = slug === 'mill'
    bed(1, 10, 13.641, 95, 915, -35, 0.336)
    bed(186, 4, 10.192, 286, 3525, -37, 0.449)
    traffic(90, 23.207)
    calls(53, 28.768, 1780, 0.612)
    steps(320, 15.891, 0.521)
    if (works) bed(211, 12, 13.621, 61, 654, -39, 0.26, 0.27, 54.91)
    else awning(-36)
  } else if (slug === 'sunwheel') {
    bed(28, 11, 11.792, 132, 1390, -34, 0.396)
    bed(196, -2, 13.937, 634, 2389, -39, 0.35)
    const song = [
      0, 4, 7, 12, 9, 7, 4, 2, -3, 0, 5, 9, 7, 5, 4, 0, 2, 5, 9, 14, 12, 11, 9, 5, 7, 4, 2, -1, 0,
    ]
    const bars = song.map((k, i) => [
      0.365 + i * 0.352,
      261.63 * 2 ** (k / 12),
      i === 28 ? 1.12 : 0.321,
      i % 4 ? 0.69 : 1,
    ])
    for (let i = 0; i < 7; i++)
      bars.push([0.31 + i * 1.408, 130.81 * 2 ** ([0, 4, 5, 0, 2, 5, 7][i] / 12), 0.51, 0.621])
    brass(63, 1, 15.997, bars, -40)
    chime(
      -36,
      0,
      14.359,
      [
        [3.283, 786, 0.153],
        [5.916, 589, 0.294],
        [9.14, 719, 0.261],
      ],
      -46,
    )
    steps(301, 19.3, 0.411)
  } else if (slug === 'ridge') {
    bed(304, 0, 11.127, 90, 1520, -36, 0.52)
    bed(110, 5, 13.64, 430, 4850, -39, 0.51)
    calls(298, 24.562, 1970, 0.44)
    const mill = track(16, 8, 15.331)
    for (let i = 0; i < 6; i++) {
      const t = 0.11 + i * 2.519
      strike(mill, t, 379, 0.092, 0.71, 1.2)
      strike(mill, t + 0.138, 168, 0.069, 0.37, 1.3)
      stroke(
        mill,
        t + 1.41,
        0.29,
        (s, f) => 0.33 * sin(tau * s * (648 + 27 * sin(f * 3.1) + 0.44 * sin(58 * s))) * sin(PI * f),
      )
    }
    master(mill, -46, 0.043)
    traffic(-1, 22.671)
  } else if (slug === 'dock') {
    bed(346, -3, 11.825, 87, 1411, -36, 0.61, 0.248)
    bed(170, -19, 15.492, 463, 3679, -37, 0.58, 0.263)
    ripples(32, 21.418)
    ripples(231, 16.143)
    const rope = track(78, 1, 17.722)
    for (let i = 0; i < 9; i++) {
      const t = random() * 17.722
      strike(rope, t, 690, 0.106, 0.38, 0.3)
      strike(rope, t + 0.075, 472, 0.148, 0.56, 0.2)
    }
    master(rope, -45, 0.041)
    calls(257, 26.577, 1530, 1.381)
  } else if (slug === 'hart') {
    bed(71, 39, 12.411, 256, 4540, -37, 0.553, 0.146)
    bed(267, 56, 14.212, 83, 2151, -36, 0.476, 0.134)
    calls(68, 22.354, 2241, 0.71)
    calls(232, 30.119, 1458, 3.24)
    const twigs = track(176, -23, 21.612)
    const crunch = band(785, 5845)
    for (let i = 0; i < 9; i++) {
      const start = random() * 21.61
      stroke(twigs, start, 0.46, (s, f) => crunch() * sin(PI * f) ** 2 * (0.68 + 0.32 * sin(49 * s)))
      strike(twigs, start + 0.16, 161, 0.05, 0.39, 1.38)
    }
    master(twigs, -41, 0.045)
  } else if (slug === 'cabin') {
    bed(0, -23, 12.017, 78, 608, -34, 0.215, 0.127, 71.2)
    bed(180, 24, 9.591, 71, 750, -36, 0.233, 0.152, 106.74)
    bed(87, 5, 10.732, 489, 3112, -42, 0.15)
    const trackway = track(266, 56, 8.922)
    for (let i = 0; i < 5; i++) {
      const t = 0.17 + i * 1.778
      strike(trackway, t, 109, 0.093, 0.881, 2.91)
      strike(trackway, t + 0.092, 124, 0.063, 0.538, 2.73)
    }
    master(trackway, -39, 0.113)
    const bell = track(161, 36, 31.84)
    strike(bell, 8.8, 658.67, 0.372, 0.85, 0.21)
    strike(bell, 9.174, 493.44, 0.5, 0.971, 0.219)
    master(bell, -48, 0.03)
  } else if (slug === 'lake') {
    bed(176, 18, 14.683, 106, 1751, -35, 0.483, 0.158)
    bed(-10, -11, 13.962, 226, 3755, -37, 0.393, 0.153)
    bed(89, 29, 17.313, 94, 420, -44, 0.58, 0.141, 116.57)
    traffic(90, 18.59)
    ripples(309, 19.17)
  } else if (slug === 'rain') {
    bed(222, 53, 12.397, 1934, 9410, -34, 0.128, 0.123)
    bed(6, 43, 11.244, 542, 6736, -36, 0.27, 0.094)
    bed(18, -1, 9.748, 100, 1192, -35, 0.33, 0.127)
    rain(241, 15.944)
    rain(41, 13.445)
    traffic(91, 20.416, true)
  } else if (slug === 'flight') {
    bed(336, 8, 13.654, 49, 864, -33, 0.359, 0.126)
    bed(166, 0, 17.014, 82, 1326, -36, 0.444, 0.079)
    bed(76, 28, 14.612, 486, 3617, -41, 0.397, 0.083)
    bed(287, -47, 19.343, 84, 281, -42, 0.374, 0.161, 73.12)
  } else if (slug === 'north') {
    bed(324, 21, 17.641, 44, 379, -35, 0.216, 0.059, 47.82)
    bed(86, 27, 12.678, 57, 577, -39, 0.189, 0.061, 95.55)
    bed(201, -19, 15.464, 233, 2612, -43, 0.27, 0.157)
    const support = track(127, -17, 29.954)
    for (const t of [3.486, 4.042, 16.62, 27.044]) strike(support, t, 89, 0.39, 0.741, 2.25)
    master(support, -46, 0.04)
  }
  return bank
}
