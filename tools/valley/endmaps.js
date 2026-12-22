// Draw the *actual* openings, lamps and castings from each of the eight
// cars on to the moving low detail mesh. The three channels are paint,
// neutral trim and diode radiance, not a photograph or a lit impostor.
// The licence number remains a separate plate on every moving instance.
import { axle } from '../../src/motors/alloy.js'
import { Panels } from '../../src/vehicles.js'
import { stamp } from '../../src/motors/press.js'
import { surround } from '../../src/motors/glazing.js'
import { nosePanel } from '../../src/motors/nose.js'
import { rearPanel } from '../../src/motors/stern.js'
import { tailgate } from '../../src/motors/cargo.js'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { statSync, readFileSync } from 'node:fs'
const { min, max, round, floor, ceil, abs, sin, pow, sqrt } = Math
const w = 192,
  h = 128,
  s = 4,
  ux = w * s,
  vy = h * s,
  scale = 81,
  ascend = 97
const atlas = new Uint8Array(2048 * h * 2 * 3)
const byte = (x) => round(min(255, max(0, x * 255)))
function draw(geometry, variant, e) {
  const tiles = ux * vy
  const depth = new Float32Array(tiles)
  const field = new Uint8Array(tiles * 3)
  const index = geometry.index.array
  const { position: p, tint: k, normal: n } = geometry.attributes
  const a = field.length
  for (let j = 0; j < a; j += 3) field[j] = 255
  let tris = 0
  for (let j = 0; j < index.length; j += 3) {
    const i = index[j],
      b = index[j + 1],
      c = index[j + 2]
    const z0 = p.getZ(i) * e,
      z1 = p.getZ(b) * e,
      z2 = p.getZ(c) * e
    if (max(z0, z1, z2) < 1.92) continue
    const id = round(k.getW(i))
    // Paint between the inserts comes from the 3D curvature. Skip the
    // licence, reflector cover and the silhouette of the actual car.
    if (id === 50 || id === 56 || id === 51 || id === 124 || id === 127 || (id >= 136 && id <= 143))
      continue
    const x = (w * 0.5 + scale * p.getX(i)) * s - 0.5,
      y = (4 + ascend * p.getY(i)) * s - 0.5
    const dx = (p.getX(b) - p.getX(i)) * scale * s,
      dy = (p.getY(b) - p.getY(i)) * ascend * s
    const ex = (p.getX(c) - p.getX(i)) * scale * s,
      ey = (p.getY(c) - p.getY(i)) * ascend * s
    const det = dx * ey - ex * dy
    if (abs(det) < 1e-7) continue
    const sx = max(0, ceil(x + min(dx, ex, 0))),
      sy = max(0, ceil(y + min(dy, ey, 0)))
    const lx = min(ux - 1, floor(x + max(dx, ex, 0))),
      ly = min(vy - 1, floor(y + max(dy, ey, 0)))
    if (sx > lx || sy > ly) continue
    const silver = id === 53 || id === 121 || id === 132,
      dark = id === 60 || id === 120
    const bulbs = id === 126 || id === 128 || id === 52 || id === 54
    const power = bulbs ? 1 : id === 129 ? 0.716 : id === 130 ? 0.476 : id === 57 ? 0.359 : 0
    const spectrum = power
      ? e > 0
        ? 0.533
        : 0.157
      : 0.246 * k.getX(i) + 0.613 * k.getY(i) + 0.141 * k.getZ(i)
    const diffuse = k.getX(i) < 0.147 ? 0.78 : 0.956
    const base = pow(spectrum, 1.024) * diffuse
    const light = (k) => (n.getZ(k) * e >= 0 ? n.getY(k) : -n.getY(k))
    const ny = light(i),
      ny1 = light(b) - ny,
      ny2 = light(c) - ny
    tris++
    for (let py = sy; py <= ly; py++)
      for (let px = sx; px <= lx; px++) {
        const u = ((px - x) * ey - (py - y) * ex) / det
        if (u < 0 || u > 1) continue
        const v = ((py - y) * dx - (px - x) * dy) / det
        if (v < 0 || u + v > 1) continue
        const slot = py * ux + px,
          z = z0 + u * (z1 - z0) + v * (z2 - z0)
        if (z < depth[slot]) continue
        depth[slot] = z
        const tone = ny + ny1 * u + ny2 * v
        const bright = silver
          ? 0.49 + 0.28 * tone + 0.124 * sin(py * 0.057) + 0.093 * abs(tone)
          : base * (0.841 + 0.31 * tone)
        const t = 3 * slot
        field[t] = 0
        field[t + 1] = byte(dark ? bright * 0.868 : bright)
        field[t + 2] = byte(power)
      }
  }
  let covered = 0
  for (let py = 0; py < h; py++) {
    const row = 2 * h - 1 - (py + (e < 0 ? h : 0))
    for (let px = 0; px < w; px++) {
      const to = (row * 2048 + variant * w + px) * 3
      let shell = 0,
        trim = 0,
        diodes = 0
      for (let y = 0; y < s; y++)
        for (let x = 0; x < s; x++) {
          const from = ((py * s + y) * ux + px * s + x) * 3
          shell += field[from]
          trim += field[from + 1]
          diodes += field[from + 2]
        }
      atlas[to] = round(shell / (s * s))
      atlas[to + 1] = round(trim / (s * s))
      atlas[to + 2] = round(diodes / (s * s))
      if (atlas[to] < 255) covered++
    }
  }
  if (covered < 500 || tris < 100) throw Error('Missing fascia ' + variant + ' ' + e)
}
// The other 512 columns store eight reductions of the front wheels.
// R is greyscale albedo, GB are the tangent components of the normal.
// The stationary caliper and mounting yoke must not follow the spindle.
function wheel(variant, wheelSpan) {
  const B = new Panels()
  axle(B, 1, 1, wheelSpan - 0.011, variant, variant === 5 ? 3 : 2)
  const g = B.build(),
    idx = g.index.array
  const { position: p, tint: k, normal: a } = g.attributes
  const n = 128 * s,
    r = 155 * s,
    N = n * n
  const raw = new Float32Array(N * 3)
  const z = new Float32Array(N)
  const surface = []
  for (let j = 0; j < p.count; j++) {
    const facing = a.getX(j) < 0 ? -1 : 1
    const id = k.getW(j)
    const mn = 0.252 * k.getX(j) + 0.598 * k.getY(j) + 0.15 * k.getZ(j)
    const value =
      id === 113
        ? 0.286
        : id === 115
          ? 0.144
          : id === 118
            ? 0.774
            : id === 112
              ? 0.817
              : id === 116
                ? min(0.811, mn + 0.091)
                : mn * 0.88
    surface.push([
      (p.getZ(j) - 1.44) * r + n * 0.5 - 0.5,
      (p.getY(j) - 0.37) * r + n * 0.5 - 0.5,
      p.getX(j),
      value,
      facing * a.getY(j),
      facing * a.getZ(j),
    ])
  }
  for (let j = 0; j < idx.length; j += 3) {
    const id = k.getW(idx[j])
    if (id === 114 || id === 119) continue
    const A = surface[idx[j]],
      D = surface[idx[j + 1]],
      E = surface[idx[j + 2]]
    const x = A[0],
      y = A[1],
      dx = D[0] - x,
      dy = D[1] - y,
      ex = E[0] - x,
      ey = E[1] - y
    const det = dx * ey - ex * dy
    if (abs(det) < 0.000001) continue
    const sx = ceil(x + min(0, dx, ex)),
      sy = ceil(y + min(0, dy, ey))
    const mx = floor(x + max(0, dx, ex)),
      my = floor(y + max(0, dy, ey))
    for (let py = sy; py <= my; py++)
      for (let px = sx; px <= mx; px++) {
        const u = ((px - x) * ey - (py - y) * ex) / det,
          v = ((py - y) * dx - (px - x) * dy) / det
        if (u < 0 || v < 0 || u + v > 1) continue
        const k = px + n * py
        const d = A[2] + u * (D[2] - A[2]) + v * (E[2] - A[2])
        if (d < z[k]) continue
        z[k] = d
        for (let l = 0; l < 3; l++) {
          const q = l + 3
          raw[3 * k + l] = A[q] * (1 - u - v) + u * D[q] + v * E[q]
        }
        const ao = max(0.61, 1 - 1.88 * (wheelSpan - 0.033 - d))
        raw[3 * k] *= ao
      }
  }
  const col = 1536 + (variant % 4) * 128,
    row = variant >> 2
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 128; i++) {
      const q = (col + i + (255 - 128 * row - j) * 2048) * 3
      let t = 0,
        u = 0,
        v = 0
      for (let a = 0; a < s; a++)
        for (let b = 0; b < s; b++) {
          const ix = i * s + a + (j * s + b) * n
          t += z[ix] > 0 ? raw[ix * 3] : 0.13
          u += raw[ix * 3 + 1]
          v += raw[ix * 3 + 2]
        }
      atlas[q] = byte(t / (s * s))
      atlas[q + 1] = byte(0.5 + (0.5 * u) / (s * s))
      atlas[q + 2] = byte(0.5 + (0.5 * v) / (s * s))
    }
}
for (let variant = 0; variant < 8; variant++) {
  const d = stamp(new Panels(), new Panels(), variant, 2, true)
  wheel(variant, d.w)
  surround(d)
  d.B = new Panels()
  nosePanel(d)
  draw(d.B.build(), variant, 1)
  d.B = new Panels()
  if (d.utility) tailgate(d)
  else rearPanel(d)
  draw(d.B.build(), variant, -1)
}
const out = process.argv[2] || 'assets/radiators.png'
execFileSync(
  'convert',
  [
    '-size',
    '2048x256',
    '-depth',
    '8',
    'rgb:-',
    '-strip',
    '-define',
    'png:compression-level=9',
    '-define',
    'png:exclude-chunks=time',
    'PNG24:' + out,
  ],
  { input: atlas },
)
console.log(createHash('sha256').update(readFileSync(out)).digest('hex').slice(0, 16), statSync(out).size)
