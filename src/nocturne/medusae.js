// Moon jellies over Selene Steps. Each animal has a ribbed bell, four
// inner coils, ruffled oral arms and a much longer fringe. The pulses
// contract the rim first. A travelling wake follows down the filaments.
import { formation, spacing, fade, tau, lap } from './fleet.js'
const { sin, cos, round, ceil, PI, abs, max, min } = Math

// The same breathing motion advances every latitude on the translucent
// bell. Use a shared transform down the fringe, so neighbouring strands
// drift together instead of crossing as the bell turns.
function jelly(index, ox, oy, oz, r, phase, bank, lean) {
  return (add, rand) => {
    const hero = index === 0
    const avoid = spacing(hero ? 1.47 : 1.31)
    const step = hero ? 2.531 : 1.995
    const dots = []
    const lobes = hero ? 16 : 12
    function lamp(x, y, z, ink, glow, tag = 0) {
      if (!avoid(x, y, z)) return
      const w = fade(0, -2.88 * r, y)
      const key = (y / r + 3) / 3.9
      add(min(1, max(0, 0.22 * (ox / 144 + 0.84) + 0.676 * key)), ink, glow * (0.941 + 0.115 * rand()))
      dots.push(x, y, z, w, tag)
    }
    const cap = round((r * 1.36) / step)
    for (let i = 0; i <= cap; i++) {
      const f = i / cap
      const angle = f * 1.617
      const radius = r * sin(angle)
      const n = max(1, round((radius * tau) / step))
      for (let k = 0; k < n; k++) {
        const a = (tau * (k + i * 0.034)) / n
        const lobe = 0.5 + 0.5 * cos(a * lobes)
        const ring = radius * (1 - 0.0185 * lobe * f * f)
        const y = r * (0.702 * cos(angle) + (0.073 * lobe - 0.033) * f ** 5)
        const rib = lobe ** 4
        const power = i === cap ? 1.45 : 0.399 + 0.847 * rib
        const ink = 0.151 + 0.287 * (1 - f) + 0.23 * rand() + 0.321 * fade(0.61, 0.98, f) + 0.118 * rib
        lamp(ring * cos(a), y, ring * sin(a), i === cap ? 1.03 : ink, power)
      }
    }
    // The four arcs above the mouth are visible through the transparent
    // umbrella. Each has a small gap on the inside.
    for (let i = 0; i < 4; i++) {
      const heading = i * PI * 0.5 + phase
      for (let j = 0, n = ceil((0.68 * r) / step); j <= n; j++) {
        const a = (j / n - 0.5) * 4.96
        const u = 0.18 + 0.152 * cos(a)
        const v = 0.117 * sin(a)
        lamp(
          r * (cos(heading) * u + sin(heading) * v),
          r * (0.323 - 0.054 * cos(a)),
          r * (sin(heading) * u - cos(heading) * v),
          1.29,
          1.14,
        )
      }
    }
    // Crimped inner arms. The low ridges catch a warmer light than
    // the outer tentacles.
    const arms = hero ? 8 : 6
    for (let j = 0; j < arms; j++) {
      const h = (j * tau) / arms + phase
      const len = r * (1.43 + 0.26 * cos(h * 3.02))
      for (let k = 0, n = ceil((len + r * 0.2) / step); k <= n; k++) {
        const t = k / n
        const y = r * 0.202 - t * (len + r * 0.202)
        const a = h + 2.03 * t
        const rho = r * (0.23 + 0.094 * sin(t * PI) + 0.062 * sin(18.37 * t + h * 2))
        const thickness = hero ? 2 : 1
        for (let i = 0; i < thickness; i++) {
          const rad = rho + i * r * 0.103
          const theta = a + i * 0.105 * cos(13 * t)
          lamp(rad * cos(theta), y, rad * sin(theta), 0.555 + 0.402 * (1 - t), i ? 0.631 : 0.888, 1)
        }
      }
    }
    for (let j = 0; j < lobes; j++) {
      const a = ((j + 0.434) * tau) / lobes
      const len = r * (1.69 + 1.019 * rand())
      const lean = 0.24 * sin(a * 3.1 + phase)
      for (let k = 0, n = ceil(len / (1.065 * step)); k <= n; k++) {
        const t = k / n
        const angle = a - 0.246 * cos(4 * t + a) * t + lean * t
        const rho = r * (0.948 - 0.284 * t + 0.075 * sin(10.37 * t + 2 * a) * t)
        const y = -len * t - r * 0.112
        const end = k === n
        lamp(
          rho * cos(angle),
          y,
          rho * sin(angle),
          end ? 1.27 : 0.246 + 0.224 * (cos(16 * t + a) + 1),
          end ? 1.72 : 0.69,
          2,
        )
      }
    }
    const samples = new Float32Array(dots)
    return (out, start, time) => {
      const turn = lap(time)
      const wave = phase + turn * (23 + index)
      const spin = 0.28 * phase + turn * round((23 + index) * 0.28)
      const curl = 0.763 * phase + turn * round((23 + index) * 0.763)
      const stream = 0.83 * phase + turn * round((23 + index) * 0.83)
      const rise = sin(wave - 0.46)
      const x0 = ox + 5.7 * cos(6 * turn + phase) + 2.4 * sin(wave)
      const y0 = oy + 5.55 * rise + 2.67 * sin(phase * 0.561 + turn * round((23 + index) * 0.561))
      const z0 = oz + 6.38 * cos(7 * turn - phase)
      const swing = bank + 0.116 * sin(9 * turn + phase)
      const tilt = lean + 0.123 * cos(10 * turn + phase * 0.92)
      const cx = cos(tilt),
        sx = sin(tilt)
      const cy = cos(spin),
        sy = sin(spin)
      const cz = cos(swing),
        sz = sin(swing)
      const swell = sin(wave)
      let i = start
      for (let j = 0; j < samples.length; j += 5) {
        const y = samples[j + 1],
          t = samples[j + 3]
        const fringe = samples[j + 4]
        const f = fringe === 0 ? swell : sin(wave - 2.747 * t)
        const stretch = 1 + 0.113 * f * (1 - 0.452 * t)
        const x = samples[j] * stretch,
          z = samples[j + 2] * stretch
        const h = y * (1 - 0.087 * f * (1 - 0.981 * t))
        const a = x * cy + z * sy + t * r * 0.283 * sin(curl - 5.471 * t)
        const b = -x * sy + z * cy + t * r * 0.266 * cos(stream - 4.2 * t)
        const v = h * cx - b * sx
        out[i++] = x0 + a * cz - v * sz
        out[i++] = y0 + a * sz + v * cz
        out[i++] = z0 + h * sx + b * cx
      }
    }
  }
}

export function medusae() {
  const arrangement = formation(61198)
  const group = [
    [0, 26, 7, 36, 0.73, -0.087, 0.234],
    [-89, 6, -5, 20.4, 3.071, 0.213, -0.18],
    [88, 12, -4, 20.2, 1.764, -0.327, 0.218],
    [-69, 64, -43, 11.71, 4.976, -0.351, 0.512],
    [64, 61, -44, 9.1, 2.621, 0.251, -0.062],
  ]
  group.forEach((args, i) => arrangement.cast('Medusa ' + (i + 1), jelly(i, ...args)))
  return arrangement.rig()
}
