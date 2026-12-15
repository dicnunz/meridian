// The old tower arcades have fixed tenants. Carry their colour around
// the corner while letting the neighbourhood choose the masonry and trim.
import { enamel } from '../podium.js'
import { subject } from '../counties/showcase.js'
const stone = [0xb8aa90, 0xcdc4ae, 0x989b96, 0xabc3c2, 0xddd0b3, 0xceccc5, 0xd0baa1, 0x8d9d9d]
const fired = [0x984131, 0x803832, 0x9a5142, 0xb27450, 0xb1855f, 0xad6142, 0x713f35, 0x87513b]
const paints = [
  0x274749, 0x325054, 0x803e2b, 0x405242, 0x693032, 0x594442, 0x0f333a, 0x453735, 0x3a2f3e, 0x4b533d,
  0x2d464f, 0x48596c,
]
const trims = [0xd6c4a4, 0xd7bd8d, 0xb68648, 0xa58055, 0xb0a994, 0xb7a269, 0xd9c396, 0xb1905f]
export const brass = 0xb69051,
  steel = 0x7e9299,
  linen = 0xefe2c5,
  charcoal = 0x293334,
  ebony = 0x1c2526,
  teak = 0x855239,
  copper = 0x995034,
  black = 0x121d24
const old = ['gallery', 'print', 'florist', 'pantry']
export function choices(t, p) {
  const seed = t.key,
    kind = p.show
  const type = p.style
  const colour = t.entry ? enamel[t.entry.kind] : paints[(p.seed >> 5) % paints.length]
  const content = kind < 4 ? old[kind] : p.sign >= 496 ? 'craft' : subject(p.sign)
  const wall = type === 2 ? fired[(seed >> 3) & 7] : stone[(seed >> 7) & 7]
  const chalk = stone[(seed + 2) & 7]
  const mullion = type === 0 ? 0x4e4136 : type === 1 ? charcoal : type === 2 ? 0x465045 : colour
  const trim = type === 1 ? steel : trims[(seed >> 1) & 7]
  const casing = type === 2 ? 60 : type === 3 ? 51 : type === 1 ? 14 : 58
  const arch = type === 0 || (type === 2 && !(t.key & 32))
  const plaster = arch ? linen : chalk
  const jamb = arch ? 0.39 : type === 1 ? 0.163 : type === 2 ? 0.297 : 0.242
  let count = Math.round((p.w - 0.2) / (arch ? 3.1 : type === 1 ? 1.921 : 2.783))
  count = Math.max(count, 2)
  const w = p.w - jamb
  const step = w / count
  const plinth = type === 1 ? 0.21 : (p.seed & 1) === 0 ? 0.377 : 0.582
  const line = p.h - (p.signVisible ? 0.941 : 0.535)
  const back = Math.max(0.093, p.lip - 0.811)
  const glass = p.lip + 0.019
  const interval = step - jamb
  const awning = !p.compact && p.depth > 1.889 && line > 2.854
  const arcade = awning && p.depth > 2.571 && arch && p.w > 6.1
  const weather = p.seed & 2 ? 0x5d6460 : charcoal
  const edge = arch ? plaster : colour
  return {
    colour,
    trim,
    content,
    wall,
    chalk,
    plaster,
    casing,
    arch,
    mullion,
    jamb,
    step,
    count,
    plinth,
    line,
    back,
    glass,
    interval,
    awning,
    arcade,
    edge,
    weather,
  }
}
export function set(B, p) {
  B.x = p.x
  B.y = p.y
  B.z = p.z
  B.a = p.a
  B.b = p.b
}
// A continuous string course is open at the back. Save two invisible
// faces per moulding, especially important for the more ornate buildings.
export function course(B, x, y, z, w, h, d, colour, m = 14, both = true) {
  const a = x - w * 0.5,
    b = x + w * 0.5,
    c = y - h * 0.5,
    e = y + h * 0.5,
    f = z - d
  B.quad([a, c, z], [b, c, z], [b, e, z], [a, e, z], colour, m, w, h, 0.955)
  B.quad([a, e, z], [b, e, z], [b, e, f], [a, e, f], colour, m, w, d, 1.146)
  B.quad([a, c, f], [b, c, f], [b, c, z], [a, c, z], colour, m, w, d, 0.509)
  if (both) {
    B.quad([a, c, f], [a, c, z], [a, e, z], [a, e, f], colour, m, d, h, 0.841)
    B.quad([b, c, z], [b, c, f], [b, e, f], [b, e, z], colour, m, d, h, 0.941)
  }
}
