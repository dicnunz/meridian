// Separate small print run for the camera company.
import { remap, plate } from '../iron.js'
export const cards = {
  lucent: [0, 0, 1280, 288],
  prism: [1280, 0, 384, 384],
  shutter: [1664, 0, 384, 384],
  studio: [0, 288, 1024, 128],
  film: [1024, 288, 256, 128],
  expedition: [0, 416, 416, 608],
  composition: [416, 416, 416, 608],
  panorama: [832, 416, 416, 608],
  counter: [1248, 416, 800, 219],
  rewind: [1248, 635, 512, 208],
  filmBack: [1760, 635, 288, 208],
  brand: [1248, 843, 448, 181],
  focuser: [1696, 843, 352, 181],
}
export function card(B, x, y, z, w, h, name, emissive = false) {
  const [u, v, r, s] = cards[name]
  plate(B, x, y, z, w, h, 0xffffff, emissive ? 122 : 121)
  const a = (u + 2) / 2048,
    b = 1 - (v + s - 2) / 1024,
    c = (u + r - 2) / 2048,
    d = 1 - (v + 2) / 1024
  remap(B, a, b, c, b, c, d, a, d)
}
export function photograph(B, x, y, z, w, h, i) {
  const u = (i % 3) * 672,
    v = 512 + Math.floor(i / 3) * 512
  const a = (u + 3) / 2048,
    b = 1 - (v + 509) / 1792,
    c = (u + 669) / 2048,
    d = 1 - (v + 3) / 1792
  plate(B, x, y, z, w, h, 0xffffff, 123)
  remap(B, a, b, c, b, c, d, a, d)
}
