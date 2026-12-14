import { C, L, N, clamp, elevation, noise, smooth, homeZ } from '../src/land.js'
const p = Buffer.alloc(N * N * 3)
for (let j = 0; j < N; j++)
  for (let i = 0; i < N; i++) {
    const x = (i / N - 0.5) * C,
      z = (j / N - 0.5) * L,
      k = (j * N + i) * 3
    let y = elevation(x, z)
    if (y > 540) y = 540 + 216 * (1 - Math.exp(-(y - 540) / 216))
    let h = Math.round(clamp(y + 256, 0, 1023) * 64)
    p[k] = h >> 8
    p[k + 1] = h & 255
    p[k + 2] = Math.round(
      255 *
        clamp(
          (0.7 * noise(x, z, 53, 457) + 0.3 * noise(x, z, 215, 782)) *
            smooth(300, 1000, Math.hypot(x, z - homeZ)),
        ),
    )
  }
process.stdout.write(p)
