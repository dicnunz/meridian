import { panel } from '../counties/doors.js'
import { set, course } from './materials.js'
import { arrange } from './display/stock.js'

export function displays(B, G, p, c) {
  if (p.compact || !G) return
  const { glass, back, step, interval, count, line, plinth, colour, trim, tenant } = c
  const d = glass - back
  const z = back + d * 0.487
  const base = plinth + 0.115
  const height = line - base - 0.06
  set(B, p)
  set(G, p)
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5 - 0.5 * count) * step
    if (c.gate?.i === i) {
      const y = c.gate.sill
      panel(G, x, (line + y) * 0.5, glass - 0.094, interval + 0.021, line - y + 0.007, 0xb2c7be)
      continue
    }
    const span = interval - 0.118
    const hang = p.seed * 7 + 19 * i
    panel(G, x, (plinth + line) * 0.5, glass, interval + 0.022, line - plinth + 0.018, 0xc6dcd8)
    const mark = B.profiles.length
    if (
      height < 1.05 ||
      span < 0.664 ||
      d < 0.28 ||
      !arrange(B, x, base, z, span, height, d, colour, hang, tenant, i + ((p.seed >>> 8) % 7))
    ) {
      // The remaining short clerestories are ribbed glass and a blind.
      const w = interval * 0.963
      course(B, x, (plinth + line) * 0.5, z, w, line - plinth, 0.04, colour, 9)
      course(B, x, plinth + 0.117, z + 0.018, w, 0.062, 0.066, trim)
    }
    for (let k = mark; k < B.profiles.length; k++) B.profiles[k] = (243 << 16) | (B.profiles[k] & 65535)
  }
}
