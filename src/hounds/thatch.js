import { clamp, rng } from '../land.js'

// One repeatable texture. R and G store light and dried stems at ground level.
// B is pre-multiplied blade luminance; A is blade coverage. The latter pair
// contains sixteen small sprays of cut grass for the spaces between ribbons.
const { cos, sin, floor, ceil, abs, min, max, sqrt, PI } = Math
const size = 512,
  mask = size - 1,
  N = size / 4
const layers = 128
export function thatch(seed = 27174) {
  const roll = rng(seed)
  const pixels = new Uint8ClampedArray(size * size * 4)
  let k = 0

  function daub(x, y, r, value, dry, spray, shade = false) {
    const pad = r + 0.51
    const cut = pad * pad
    const left = ceil(x - pad),
      right = floor(x + pad)
    const bottom = floor(y + pad)
    for (let j = ceil(y - pad); j <= bottom; ++j) {
      const t = (j - y) * (j - y)
      for (let i = left; i <= right; ++i) {
        const d = (i - x) * (i - x) + t
        if (d >= cut) continue
        const weight = min(1, pad - sqrt(d))
        const q = ((j & mask) * size + (i & mask)) << 2
        if (shade) {
          pixels[q] *= 1 - weight * 0.118
        } else if (spray) {
          pixels[q + 2] += (value - pixels[q + 2]) * weight
          pixels[q + 3] += (255 - pixels[q + 3]) * weight
        } else {
          pixels[q] += (value - pixels[q]) * weight
          pixels[q + 1] += (dry - pixels[q + 1]) * weight
        }
      }
    }
  }

  function straw(n) {
    const x = roll() * size,
      y = roll() * size
    const long = n > 116
    const angle =
      1.3 * sin(x * 0.07363) +
      0.74 * cos(y * 0.15953) +
      0.63 * (roll() - 0.5) +
      (roll() < 0.53 ? PI : 0) +
      0.92 * (roll() - 0.5)
    const len = long ? 14 + roll() * 28 : 3 + roll() * 14
    const width = long ? 0.34 + 0.32 * roll() : 0.32 + 0.64 * roll()
    const c = cos(angle) * len,
      s = sin(angle) * len,
      bend = (roll() - 0.5) * 0.87
    const dried = (long && roll() < 0.265) || roll() < 0.016
    const dry = dried ? 74 + roll() * 158 : roll() * 19
    const lumen = (dried ? 123 : 64) + roll() * (dried ? 86 : 103)
    const pieces = ceil(len * 1.21)
    for (let i = 0; i <= pieces; ++i) {
      const t = i / pieces,
        f = bend * t * t
      const cx = x + c * t - s * f,
        cz = y + s * t + c * f
      const radius = width * (1 - 0.73 * t * t)
      if (n > 34) daub(cx + 1.3, cz + 0.9, radius + 0.29, 0, 0, false, true)
      daub(cx, cz, radius, lumen * (0.74 + t * 0.689), dry, false)
    }
  }

  function* spray(index) {
    const x0 = (index % 4) * N,
      y0 = floor(index / 4) * N
    const bend = roll() - 0.5
    const count = 67 + floor(roll() * 57)
    for (let i = 0; i < count; i++) {
      if ((i & 3) === 3) yield
      const start = 0.111 + 0.778 * roll()
      const len = 0.22 + 0.723 * roll() * (1 - 0.52 * abs(start - 0.5))
      const arc = (roll() - 0.5) * 0.232
      const reach = clamp(start + (roll() - 0.5) * 0.442 + bend * 0.164, 0.041, 0.959)
      const width = 0.52 + 1.282 * roll()
      const light = (0.586 + 0.477 * roll()) * (1.13 - (0.237 * i) / count)
      const steps = ceil(len * N * 1.37)
      for (let j = 0; j <= steps; ++j) {
        const t = j / steps
        const x = clamp(start + t * (reach - start) + 4 * t * (1 - t) * arc, 0.032, 0.968)
        const y = 0.019 + t * len
        const tone = light * (71 + 143 * t)
        daub(x0 + x * N, y0 + y * N, width * (1 - 0.855 * t * t), tone, 0, true)
      }
    }
  }

  function* paint() {
    for (; k < layers; k++) {
      if (k < 16) {
        let start = (k * size * size) / 16
        for (let j = start; j < start + (size * size) / 16; j++) {
          if ((j & 2047) === 2047) yield
          pixels[j * 4] = 61 + roll() * 51
        }
      } else if (k < 112) {
        for (let j = 0; j < 197; j++) {
          if ((j & 7) === 7) yield
          straw(k + 7)
        }
      } else yield* spray(k - 112)
    }
  }
  const task = paint()
  function slice() {
    return task.next().done
  }
  function step(limit = 1) {
    const end = min(layers, k + limit)
    while (k < end && !slice()) {}
    return k === layers
  }
  return {
    pixels,
    size,
    step,
    slice,
    get ready() {
      return k === layers
    },
  }
}
