import { hash } from '../../land.js'
import { tint } from '../bond.js'
import { M, disc, circle, jewel, remap } from '../../bell/iron.js'
import { pivot, bevel, turned } from '../../craft.js'
import { lining, mask } from '../shops/boards.js'
export { M, disc, circle, jewel, remap, pivot, bevel, turned, lining, mask, hash, tint }
export const P = Object.freeze({
  paper: 76,
  planks: 77,
  panel: 78,
  gold: 79,
  grain: 80,
  line: 81,
  cloth: 82,
  stone: 83,
  tessera: 84,
  lamp: 85,
  portrait: 86,
  spine: 87,
  fabric: 88,
  label: 89,
  tile: 90,
  rug: 91,
  fret: 92,
  name: 93,
  offer: 94,
  trade: 95,
  badge: 96,
  service: 97,
  desk: 98,
  sale: 99,
  hours: 100,
  photo: 101,
  glass: 102,
  etched: 103,
  plant: 104,
  gauze: 105,
  napkin: 106,
  plume: 107,
  track: 108,
  ink: 109,
  warmer: 110,
  flute: 111,
  silk: 112,
  pottery: 113,
  blade: 114,
  index: 115,
  records: 116,
  cover: 117,
  poster: 118,
  book: 119,
  folio: 120,
  sign: 121,
  lacquer: 123,
  calf: 124,
  glint: 125,
  patina: 126,
  slip: 127,
  biscuit: 128,
  roast: 129,
  petal: 130,
  velvet: 131,
  green: 132,
  shell: 133,
  paperWrap: 134,
  glaze: 135,
  printGlass: 136,
  lens: 137,
  crema: 138,
  basalt: 139,
})
export const both = [-1, 1],
  pi = Math.PI,
  tau = 2 * Math.PI
export const ink = 0x222528,
  jet = 0x131518,
  brown = 0x502f25,
  umber = 0x563924,
  oak = 0x926037,
  cherry = 0x924121,
  gilt = 0xd9a357,
  brass = 0xad7337,
  bronze = 0x825329,
  bone = 0xf2e7ce,
  frost = 0xe7e6db,
  cream = 0xf8dba3,
  ivory = 0xe2cda1,
  milk = 0xfff6dc,
  slate = 0x415057,
  steel = 0x9aa6a4,
  plum = 0x774138,
  light = 0xffdfaa,
  newLeaf = 0x537046,
  deep = 0x244c48
const woods = [
  0x724432, 0x783e25, 0x8b5738, 0x4f3023, 0x815234, 0x653322, 0xa26639, 0xbd8856, 0x8b5236, 0x614136,
]
const sheets = [0xdfd2b9, 0xe3d9c9, 0xf3e8cf, 0xd9dacc, 0xe7ddbf, 0xeee8ce, 0xdedaca, 0xd5c5ae, 0xe7d6bc]
const paint = [
  0x293e36, 0x1e424b, 0x2d4f41, 0x644336, 0x6a3927, 0x473f3d, 0x643337, 0x314348, 0x81372a, 0x283c4b,
]
const quiet = [0xa8997d, 0x7b9a83, 0xb69d78, 0xd0bb9b, 0xaac4b9, 0x998682, 0x70948c, 0xc79782, 0xa48b77]
const ceramic = [0xf1e0bf, 0xeed99e, 0x8ca39e, 0xcaaf8b, 0x975235, 0x315149, 0x4f6455, 0xf0e3c5]
export const dyes = [
  0x365766, 0x76382b, 0x1b3532, 0x673d2c, 0xc39a5b, 0x4a4c36, 0x874126, 0x4e586d, 0x374644, 0xaf6f47,
  0x8e4751, 0x44727b, 0xc2b198,
]
function choose(list, n) {
  return list[Math.floor(n * list.length)]
}
export function colourway(r) {
  const random = (k) => hash(r.id, k, 9224)
  const pick = (a, k) => choose(a, random(k))
  const v = r.colour
  const c = (v >> 8) & 255
  const dark = c < 121 && v < 0xbd0000
  const style = r.code
  const gallery = style === 11,
    day = style === 4 || style === 2 || style === 7 || style === 8
  const wood = pick(woods, 43)
  const frame = dark ? v : pick(paint, 36)
  const lower = random(61) < 0.477 ? frame : wood
  const wash = pick(sheets, 42)
  const cabinet = gallery
    ? random(5) > 0.451
      ? wash
      : frame
    : day && random(33) > 0.389
      ? pick(quiet, 126)
      : random(23) > 0.547
        ? wood
        : frame
  const thread = pick(dyes, 489)
  const texture = day ? pick(quiet, 77) : pick(paint, 92)
  const floor =
    style === 4 || style === 5 || style === 1 || style === 2 || style === 8
      ? random(331) < 0.711
        ? 1
        : 2
      : gallery
        ? 2
        : random(239) < 0.203
          ? 2
          : 0
  return {
    frame,
    wood,
    lower,
    wash,
    texture,
    thread,
    cabinet,
    floor,
    light: tint(wood, 1.39),
    dark: tint(wood, 0.648),
    stone: pick(ceramic, 33),
    border: pick(sheets, 712),
    wall: gallery ? 0xf2ebd9 : random(19) > 0.295 ? wash : pick(quiet, 52),
    ceiling: tint(wash, 1.043),
    bronze: pick([brass, gilt, bronze, 0xbd9059, steel], 31),
    metal: pick([ink, slate, deep, brown, 0x303732], 734),
    counter: random(288) < 0.49 && style !== 0 ? 0xe1d7bd : tint(wood, 1.284),
    trim: !dark || random(122) > 0.641 ? wood : frame,
    fabric: tint(thread, 1.037),
    rare: random(912) < 0.393,
    bright: gallery || day,
  }
}
// Use structured-clone data only for the workshop queue. Neither a
// complete town record nor a collision function has to cross threads.
export function manifest(r) {
  const { w, d, h, near, code, service, lights, windows, fixtures, islands, nx, nz } = r
  const { tile, colour, mood, block } = r.v
  const { width, height } = r.e
  return {
    w,
    d,
    h,
    near,
    code,
    service,
    lights,
    windows,
    fixtures,
    islands,
    nx,
    nz,
    id: block.id,
    tile,
    colour,
    mood,
    width,
    height,
  }
}
export function field(B, x, y, z, w, h, d, c, m, p = 0.029) {
  B.box(x, y, z, w, h, d, c, m)
  const top = z + d * 0.5
  lining(B, x, y, top + 0.008, w - 0.023, h - 0.023, p, p, 0.034, tint(c, 0.768), m)
  lining(B, x, y, top + 0.011, w - 0.015 - p * 2, h - 0.015 - p * 2, 0.009, 0.009, 0.021, tint(c, 1.23), m)
}
export function foot(B, x, y, z, w, h, d, c, mat, metal = brass) {
  B.box(x, y + h * 0.51, z, w, h * 0.979, d, c, mat)
  B.box(x, y + 0.021, z, w + 0.041, 0.048, d + 0.041, metal, M.brass)
  B.box(x, y + h - 0.021, z, w + 0.546 * 0.079, 0.061, d + 0.049, c, mat)
}
export function fleuron(B, x, y, z, r, c = gilt) {
  disc(B, x, y, z, r, c, M.brass, 13)
  disc(B, x, y, z + 0.002, r * 0.68, bronze, M.brass, 11)
  jewel(B, x, y, z + 0.01, r * 0.39, r * 0.39, c, M.brass, 9, 4)
}
