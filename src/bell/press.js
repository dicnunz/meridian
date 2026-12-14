import { M, plate } from './iron.js'
export const prints = {
  dial: [0, 0, 1024, 1024],
  name: [1024, 0, 2048, 248],
  garden: [1024, 256, 2048, 248],
  platform: [1024, 512, 1024, 246],
  gallery: [2048, 512, 1024, 246],
  bridge: [1024, 768, 1024, 246],
  falls: [2048, 768, 1024, 246],
  route: [0, 1024, 512, 768],
  portrait: [512, 1024, 512, 768],
  visit: [1024, 1024, 512, 768],
  rail: [1536, 1024, 512, 768],
  shop: [2048, 1024, 1024, 248],
  news: [2048, 1280, 1024, 248],
  fruit: [2048, 1536, 1024, 248],
  books: [2048, 1792, 1024, 248],
  ticket: [0, 1792, 512, 248],
  railEast: [512, 1792, 512, 248],
  railWest: [1024, 1792, 512, 248],
  cafe: [1536, 1792, 512, 248],
}
// The corner of the print sheet is reserved for small, high-contrast
// lettering. Several print runs also exist as pages visitors can read.
prints.daily = [3072, 0, 512, 640]
prints.menu = [3584, 0, 512, 640]
for (let i = 0; i < 8; i++) {
  prints['book' + i] = [3072 + 256 * (i % 4), 640 + 384 * (i >> 2), 256, 384]
  prints[['navels', 'blush', 'pippin', 'lime', 'loaf', 'roll', 'special', 'runner'][i]] = [
    3072 + 256 * (i % 4),
    1664 + 128 * (i >> 2),
    256,
    128,
  ]
  prints[['luna', 'stamp', 'seal', 'balance', 'flake', 'sonata', 'bird', 'shell'][i]] = [
    3072 + 128 * i,
    1920,
    128,
    128,
  ]
}
for (let i = 0; i < 16; i++) prints['spine' + i] = [3072 + 64 * i, 1408, 64, 256]
export function print(B, x, y, z, w, h, key, light = false, shade = 0xffffff) {
  plate(B, x, y, z, w, h, shade, light ? M.lightbox : M.sign)
  ink(B, key)
}
// Map a freshly cut quad to its own part of the sheet. Coordinate
// order is bottom left, bottom right, top right, top left.
export function ink(B, key) {
  const [a, t, k, l] = prints[key]
  const gap = k <= 128 ? 2 : k < 512 ? 3 : 5
  const left = (a + gap) / 4096,
    right = (a + k - gap) / 4096,
    top = 1 - (t + gap) / 2048,
    bottom = 1 - (t + l - gap) / 2048
  const s = B.st.length - 8
  B.st.splice(s, 8, left, bottom, right, bottom, right, top, left, top)
}
