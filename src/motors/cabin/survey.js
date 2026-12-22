// North-up sheets for the physical navigation units. They follow the
// surveyed roads, industrial siding, farm tracks, hamlets, residential
// loops and raised carriageways. Rotate one cached sheet under the car.
import { X, Z, raw, woods, wrap, shift, estate, blocksOf, homeZ, farmWays } from '../../land.js'
import { suburbs, world } from '../../counties/form.js'
import { carriageways } from '../../counties/chart.js'
import { hamlet, atLine, streetsOf } from '../../mill/plan.js'
import { factoryWay } from '../../works/approach.js'
import { shoreline as intake } from '../../works/bounds.js'
import { infrastructure } from '../../parkway/rightOfWay.js'
import { projection, ink } from '../../parkway/mapInk.js'
const { abs, round, floor, min, max, ceil } = Math
const width = 704
const plotScale = 0.56
const reach = (width * 0.5) / plotScale
const grid = 104
function relief(field, g, image, x, z) {
  const pixels = image.data
  const step = (2 * reach) / grid
  let index = 0
  for (let row = 0; row < grid; row++) {
    const v = z + (row - (grid - 1) * 0.5) * step
    let left = null
    for (let col = 0; col < grid; col++) {
      const u = x + (col - (grid - 1) * 0.5) * step
      const a = raw(u, v)
      const top = field[col]
      const slope = a - (left ?? a) + (row ? a - top : 0)
      const band = floor(a / 18)
      const contour = (left != null && floor(left / 18) !== band) || (row && floor(top / 18) !== band)
      field[col] = a
      left = a
      if (a < 0) {
        const depth = min(1, -a * 0.037)
        pixels[index++] = 41 - 11 * depth
        pixels[index++] = 102 - 27 * depth
        pixels[index++] = 125 - 31 * depth
      } else {
        const relief = min(23, max(-12, slope * 3.17)) + (contour ? 12 : 0)
        const dense = min(1, max(0, (woods(u, v) - 0.45) * 5.9))
        const rock = min(1, max(0, (a - 211) * 0.019))
        pixels[index++] = 61 + relief - 21 * dense + 27 * rock
        pixels[index++] = 81 + relief + 18 * dense + 14 * rock
        pixels[index++] = 71 + relief + 4 * dense + 27 * rock
      }
      pixels[index++] = 255
    }
  }
  g.putImageData(image, 0, 0)
}
function streets(ctx, x, z) {
  const local = new Path2D(),
    high = new Path2D(),
    tracks = new Path2D(),
    lots = new Path2D()
  for (let i = floor((x - reach - 163) / X); i <= ceil((x + reach + 163) / X); i++) {
    for (let j = floor((z - reach) / Z); j <= ceil((z + reach) / Z); j++) {
      if (abs(i * X - x) > reach + 865 || abs(j * Z - z) > reach + 830) continue
      const plan = suburbs(i, j)
      if (plan) {
        for (let line of carriageways(plan).roads) {
          const n = ceil(line.length / 17)
          for (let k = 0; k <= n; k++) {
            const { u, v } = line.at((k * line.length) / n)
            const q = world(plan, u, v)
            if (k === 0) local.moveTo(q.x, q.z)
            else local.lineTo(q.x, q.z)
          }
        }
      }
      const rural = hamlet(i, j)
      if (rural) {
        for (let line of streetsOf(rural)) {
          const n = ceil(line.length / 9.7)
          for (let k = 0; k <= n; k++) {
            const q = atLine(rural, line, (k * line.length) / n)
            if (!k) local.moveTo(q.x, q.z)
            else local.lineTo(q.x, q.z)
          }
        }
      }
      for (const b of blocksOf(i, j)) {
        lots.rect(b.a - b.w * 0.5, b.b - b.d * 0.5, b.w, b.d)
      }
    }
    for (let j = -42; j <= 42; j++) {
      const v = z + j * 15.74
      const u = i * X + shift(v)
      if (j === -42) high.moveTo(u, v)
      else high.lineTo(u, v)
    }
  }
  for (let j = ceil((z - reach) / Z); j <= floor((z + reach) / Z); j++) {
    high.moveTo(x - reach, j * Z)
    high.lineTo(x + reach, j * Z)
  }
  if (abs(x) < reach + 163 && abs(z - homeZ) < reach + 1010) {
    for (let [a, b, w, h] of estate) lots.rect(a - w, b - h, 2 * w, 2 * h)
    for (const way of farmWays) {
      for (const [k, [a, b]] of way.entries()) {
        if (k === 0) tracks.moveTo(a, homeZ + b)
        else tracks.lineTo(a, homeZ + b)
      }
    }
    for (const [k, q] of factoryWay.entries()) {
      if (k === 0) local.moveTo(q.x, q.z)
      else local.lineTo(q.x, q.z)
    }
    local.lineTo(intake.x + 4.729, intake.z + 31)
    local.lineTo(intake.x - 12, intake.z + 31)
    lots.rect(intake.x - 10.8, intake.z - 25.2, 21.6, 50.4)
    lots.rect(intake.x - 19, intake.z - 11, 5.6, 33)
    lots.rect(intake.x + 13, intake.z + 27.5, 4.4, 7.4)
  }
  ctx.save()
  ctx.translate(width * 0.5, width * 0.5)
  ctx.scale(plotScale, plotScale)
  ctx.translate(-x, -z)
  ctx.fillStyle = '#838c82'
  ctx.fill(lots)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const brush = (p, w, c) => {
    ctx.lineWidth = w
    ctx.strokeStyle = c
    ctx.stroke(p)
  }
  brush(tracks, 4.1, '#a49e83')
  brush(local, 10.4, '#233b3d')
  brush(local, 6.8, '#9fb7ad')
  brush(high, 16, '#182f34')
  brush(high, 12.31, '#9b9a84')
  brush(high, 6.2, '#e3d7aa')
  ctx.restore()
  const net = infrastructure()
  if (net) ink(ctx, net, projection(x, z, plotScale, width, width), { style: 'dial' })
}
export function survey() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  const ctx = canvas.getContext('2d')
  const low = document.createElement('canvas')
  low.width = low.height = grid
  const ground = low.getContext('2d')
  const image = ground.createImageData(grid, grid)
  const field = new Float32Array(grid)
  let x = Infinity,
    z = Infinity
  function centre(p) {
    if (abs(p.x - x) < 101 && abs(p.z - z) < 101) return
    x = round(p.x / 36) * 36
    z = round(p.z / 36) * 36
    relief(field, ground, image, x, z)
    ctx.drawImage(low, 0, 0, width, width)
    streets(ctx, x, z)
  }
  return (g, p) => {
    centre(p)
    g.rotate(-p.heading)
    g.scale(1.37, 1.37)
    g.drawImage(canvas, -width * 0.5 - wrap(p.x - x) * plotScale, -width * 0.5 - (p.z - z) * plotScale)
    return plotScale
  }
}
export function address(p) {
  if (abs(p.x - intake.x) < 93 && abs(p.z - intake.z) < 98) return ['Haven', 'WATERWORKS']
  if (abs(p.x) < 172 && abs(p.z - homeZ) < 235) return ['Haven', 'RIDGE']
  return null
}
