// The same identities, platoons and turns are visible from a cockpit,
// the cliffs, a free camera or the next train across the valley. No
// hidden integration of the entire station between two film frames.
import { X, Z, mod, wrap, mix, rng } from '../land.js'
import { halfLength, halfWidth, roofHeight } from '../motors/platform.js'
import { pose } from './tape.js'
import { acrossTown } from './headways.js'
import { diagram } from './lines.js'
import { onLine, curve } from './alignment.js'
const { floor, ceil, abs, sin, cos, sqrt, PI } = Math
const passengerCars = Array.from({ length: 8 }, (_, i) => i)
export const lengths = [...passengerCars.map((i) => 2 * halfLength(i)), 11.96, 8.64, 9.21, 7.1]
export const widths = [...passengerCars.map((i) => 2 * halfWidth(i)), 2.47, 2.46, 2.446, 2.226]
export const roofs = [...passengerCars.map(roofHeight), 3.51, 3.864, 3.421, 2.935]

function timetable(line, base) {
  const n = line.count
  const random = rng(11763029 + line.i * 561)
  const local = line.kind === 'diamond',
    express = line.slot !== 2
  // Space on the inside often comes in bunches. Cars on the outside
  // have individual entry tolerances at their next interchange.
  const target = line.slot === 0 ? 0.514 : line.slot === 1 ? 0.695 : local ? 0.846 : 0.789
  const spacing = express ? 0.5 * (line.step - 0.556) : local ? 0.334 : 0.483
  const roll = express ? 0.367 : local ? 0 : 0.198
  const style = new Int16Array(n)
  const jitter = new Float32Array(n)
  const phase = new Float32Array(n)
  const speed = new Float32Array(n)
  const swing = new Float32Array(n)
  const commercial =
    line.kind === 'through'
      ? 0.351
      : line.kind === 'right'
        ? 0.206
        : line.kind === 'loop'
          ? 0.067
          : local
            ? 0.11
            : line.slot === 1
              ? 0.04
              : 0
  const totals = Array(12).fill(0)
  let number = 0,
    chance = target
  for (let i = 0; i < n; i++) {
    if (i % 7 === 0) chance = target + (random() - 0.5) * (express ? 0.491 : 0.342)
    if (random() > chance) {
      style[i] = -1
      continue
    }
    const heavy = random() < commercial
    const service = random()
    const type = heavy
      ? line.slot === 1 || line.kind === 'loop'
        ? 11
        : service < 0.226
          ? 8
          : service < 0.571
            ? 9
            : service < 0.724
              ? 10
              : 11
      : floor(random() * 8)
    style[i] = 16 * type + floor(random() * 16)
    totals[type]++
    number++
    swing[i] = roll * (0.538 + 0.462 * random())
    jitter[i] = (spacing - swing[i]) * (2 * random() - 1)
    phase[i] = random() * 2 * PI
    speed[i] = 0.086 + 0.203 * random()
  }
  return { base, n, number, totals, jitter, style, phase, speed, swing }
}
function place(net, part, t, epoch, slot, out) {
  const { crossing, r, g } = part
  let dir = 1
  if (crossing) {
    acrossTown(crossing, t, epoch, out)
    out.v = out.offsetRate = 0
  } else {
    dir = g.dir
    const v = part.v0 + part.accel * t
    const distance = 0.5 * (part.v0 + v) * t
    out.r = r
    out.distance = distance
    if (g.enter || g.leave) onLine(net, g, distance, slot, false, out)
    else {
      const lateral = g.v * dir
      pose(r, g.start + distance * dir, lateral, out)
      out.v = lateral
      out.offsetRate = 0
    }
    out.speed = v
    out.accel = part.accel
  }
  const bend = out.r ? curve(out.r, out.k) : 0
  const ratio = 1 - out.v * bend
  const side = dir * out.offsetRate
  const norm = sqrt(ratio * ratio + side * side)
  out.fx = (dir * ratio * out.dx - side * out.dz) / norm
  out.fz = (dir * ratio * out.dz + side * out.dx) / norm
  out.pitch = (dir * ratio * out.grade + side * out.bank) / norm
  out.camber = (dir * ratio * out.bank - side * out.grade) / norm
  out.speed *= norm
  out.dir = dir
  out.curve = (dir * bend) / ratio
  out.x = wrap(out.x)
  out.distance += part.at
  return out
}

// Read a vehicle by the time of its departure from the start of a
// cycle. 'run' may be negative. The modular index is the permanent ID.
export function running(net, line, j, time, part, k, local, out) {
  const a = line.roster
  place(net, part, local, time - local, line.slot, out)
  const w = a.speed[j],
    phase = a.phase[j] + w * time
  out.speed *= 1 + a.swing[j] * w * cos(phase)
  out.accel -= out.speed * w * w * a.swing[j] * sin(phase)
  out.uid = a.base + j
  out.id = a.style[j]
  out.line = line
  out.run = k
  out.variant = out.id >> 4
  out.length = lengths[out.variant]
  out.width = widths[out.variant]
  out.signal = abs(out.offsetRate) > 0.004 ? Math.sign(out.offsetRate) : 0
  out.brake = out.accel < -0.565
  out.mileage = out.distance + floor(k / a.n) * line.distance
  out.frame = part.index
  out.local = local
  out.slot = line.slot
  return out
}
export function actual(line, j, t) {
  const roster = line.roster
  return t + roster.jitter[j] + roster.swing[j] * sin(roster.speed[j] * t + roster.phase[j])
}
export function locate(net, line, j, t, out = {}) {
  const a = line.roster
  if (a.style[j] < 0) return null
  const clock = actual(line, j, t) - line.origin - j * line.step
  const loops = floor(clock / line.duration)
  const local = clock - loops * line.duration
  const parts = line.parts
  let low = 0,
    high = parts.length
  while (low + 1 < high) {
    const mid = (low + high) >> 1
    if (local < parts[mid].start) high = mid
    else low = mid
  }
  const part = parts[low]
  return running(net, line, j, t, part, j + loops * a.n, local - part.start, out)
}
const key = (i, j) => ((i + 32) & 63) + ((j + 36) << 6)
function blocks(net, line, grid) {
  const at = {}
  for (let part of line.parts) {
    const n = part.crossing ? 1 : ceil(part.length / 812)
    for (let i = 0; i < n; i++) {
      const begin = (part.time * i) / n
      const end = (part.time * (i + 1)) / n
      place(net, part, 0.5 * (begin + end), 0, line.slot, at)
      if (part.crossing) {
        const c = part.crossing
        at.x = mix(c.a.x, c.b.x, 0.5)
        at.y = mix(c.a.y, c.b.y, 0.5)
        at.z = mix(c.a.z, c.b.z, 0.5)
      }
      const id = key(floor(at.x / X), floor(at.z / Z))
      let box = grid.get(id)
      if (!box) grid.set(id, (box = []))
      const pad = (0.536 * part.length) / n + 13
      box.push({
        line,
        part,
        x: at.x,
        z: at.z,
        y: at.y,
        begin: begin + part.start,
        end: end + part.start,
        pad,
      })
    }
  }
}
export function roster(net) {
  const lines = diagram(net)
  const grid = new Map()
  const totals = Array(12).fill(0)
  let base = 0,
    number = 0
  for (let line of lines) {
    const state = (line.roster = timetable(line, base))
    base += line.count
    number += state.number
    for (let j = 0; j < totals.length; j++) totals[j] += state.totals[j]
    blocks(net, line, grid)
  }
  const temp = {}
  function read(point, t, radius, visit, out = temp) {
    const pad = radius + 655
    if (point.y > 732 + pad || point.y < -pad) return
    const initial = floor((point.x - pad) / X)
    const last = floor((point.x + pad) / X)
    const firstZ = floor((point.z - pad) / Z),
      lastZ = floor((point.z + pad) / Z)
    for (let b = firstZ; b <= lastZ; b++)
      for (let a = initial; a <= last; a++) {
        const bunch = grid.get(key(a, b))
        if (!bunch) continue
        for (let w of bunch) {
          const limit = radius + w.pad
          const dx = wrap(point.x - w.x),
            dz = point.z - w.z,
            dy = point.y - w.y
          if (dx * dx + dy * dy + dz * dz > limit * limit) continue
          const { line, part } = w
          const state = line.roster,
            step = line.step
          const time = t - line.origin
          const begin = ceil((time - w.end - 1) / step),
            end = floor((time - w.begin + 1) / step)
          for (let k = begin; k <= end; k++) {
            const j = mod(k, state.n)
            if (state.style[j] < 0) continue
            const clock = actual(line, j, t) - line.origin - k * step
            if (clock < w.begin || clock >= w.end) continue
            running(net, line, j, t, part, k, clock - part.start, out)
            const x = wrap(out.x - point.x),
              z = out.z - point.z,
              y = out.y - point.y
            const d = x * x + y * y + z * z
            if (d <= radius * radius) visit(out, d)
          }
        }
      }
  }
  return { read, grid, lines, number, totals, base }
}
