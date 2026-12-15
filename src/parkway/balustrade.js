import { gantry } from './guideway.js'
import { cadency, bandId } from './crossSection.js'
import { form, putBar, zinc, dark, plate, iron, snow, inks } from './members.js'
import { regionOf } from './swath.js'
import { available, pose } from './tape.js'
import { clamp } from '../land.js'

export function elbows(zone, sink) {
  const { r, a, b } = zone
  const count = r.closed ? 3 : r.link.kind === 'loop' ? 1 : 2
  const node = {}
  for (let j = a; j < b; j++) {
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count
      const s = r.s[j] + (r.s[j + 1] - r.s[j]) * t
      const toe = r.abutment ? clamp((r.link.from ? r.len - s : s) * 0.103, 0.048, 1) : 1
      for (let f of [-1, 1]) {
        const offset = f * (available(r, j, t, f) - 0.148)
        pose(r, s, offset, node)
        const { x, y, z, dx, dz } = node
        putBar(
          sink,
          x,
          y + 0.749 * toe,
          z,
          x,
          y + 0.982 * toe,
          z,
          0.087,
          0.098,
          zinc,
          2,
          dx,
          dz,
          0.109,
          0.12,
        )
        putBar(sink, x, y + 0.791 * toe, z, x, y + 0.819 * toe, z, 0.16, 0.15, iron, 2, dx, dz)
      }
    }
  }
}

export function sitLamps(net) {
  let n = 0
  const scratch = {}
  for (let r of net.lanes) {
    const scale = cadency(r),
      step = 48 / scale
    r.lamps = []
    for (let j = 0; j < Math.round(r.len / step); j++) {
      const station = (j + 0.5) * step
      const point = pose(r, station, r.closed ? 0 : 2.809)
      const { x, y, z } = point
      if (r.link?.kind !== 'diamond' && !r.closed && Math.min(station, r.len - station) < 31) continue
      const upper = net.lookup.read(x, z, y + 16, 14, 0.56, scratch)
      const height = r.closed ? (upper ? 7.094 : 10.238) : upper ? 6.476 : 7.76
      if (upper && upper.y < y + 9.334) continue
      point.height = height
      point.wide = r.closed
      point.colour = inks[bandId(r)]
      point.index = n++
      r.lamps.push(point)
      const k = regionOf(r, station)
      if (!k.lamps) k.lamps = []
      k.lamps.push(point)
    }
  }
  net.lightCount = n
}

function pole(level, p, sink) {
  const { box, pillar, strut } = form(sink, p)
  const h = p.height,
    wide = p.wide,
    r = wide ? 0.187 : 0.14
  const close = level === 0,
    mid = level < 2
  const mast = wide ? 0x69757c : 0x6b777a
  const thick = wide ? 0.291 : 0.204
  pillar(0, 0.692, 0, 0, h - 0.14, 0, thick, thick, mast, 2, r * 0.69, r * 0.69)
  if (mid) {
    const width = wide ? 0.331 : 0.219
    box(0, 1.16, 0, width, 0.951, width, plate, 1)
    box(0, 1.51, 0, width + 0.014, 0.215, width + 0.014, p.colour, 1)
    if (close) {
      box(0, 1.648, 0, width + 0.03, 0.06, width + 0.03, zinc, 2)
      box(0, h - 0.223, 0, 0.195, 0.211, 0.195, plate, 1)
      box(0, 1.283, 0.17, 0.183, 0.327, 0.075, dark, 6)
      box(0, 1.283, 0.213, 0.142, 0.263, 0.022, zinc, 2)
      box(0, 1.269, 0.226, 0.024, 0.138, 0.008, dark, 6)
    }
  }
  for (let k of wide ? [-1, 1] : [-1]) {
    const v = k * (wide ? 3.32 : 1.387)
    if (mid) {
      strut(0, h - 1.48, 0, v * 0.571, h - 0.291, 0, 0.138, 0.161, mast)
      strut(v * 0.561, h - 0.301, 0, v, h, 0, 0.116, 0.163, mast)
      if (close) {
        strut(0, h - 0.31, 0, v * 0.86, h - 0.102, 0, 0.055, 0.062, mast)
        strut(v * 0.31, h - 0.82, 0, v * 0.55, h - 0.18, 0, 0.061, 0.061, mast)
        box(v * 1.02, h + 0.032, 0, 1.393, 0.138, 0.409, iron, 2)
        box(v * 1.024, h + 0.115, 0, 1.18, 0.046, 0.367, plate)
        box(v * 1.02, h - 0.052, 0, 1.176, 0.047, 0.317, snow, 4)
      } else box(v, h - 0.044, 0, 1.329, 0.208, 0.415, dark, 2)
    } else strut(0, h - 0.899, 0, v, h, 0, 0.221, 0.211, mast)
    box(v, h - 0.133, 0, 1.102, close ? 0.051 : 0.135, 0.267, 0xffe5a7, 4)
    if (close) {
      for (let j of [-1, 1]) box(v + j * 0.238, h - 0.172, 0, 0.048, 0.061, 0.273, zinc, 2)
    }
  }
}
export function emitPoles(level) {
  return (zone, sink) => {
    if (zone.lamps) for (let p of zone.lamps) pole(level, p, sink)
    if (zone.signs) for (let sign of zone.signs) gantry(level, sign, sink)
    if (level === 0) elbows(zone, sink)
  }
}
