import { C, M, plate } from './iron.js'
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
export function print(B, x, y, z, w, h, key, light = false, shade = 0xffffff) {
  plate(B, x, y, z, w, h, shade, light ? M.lightbox : M.sign)
  const [a, t, k, l] = prints[key]
  const left = (a + 5) / 3072,
    right = (a + k - 5) / 3072,
    top = 1 - (t + 5) / 2048,
    bottom = 1 - (t + l - 5) / 2048
  const s = B.st.length - 8
  B.st.splice(s, 8, left, bottom, right, bottom, right, top, left, top)
}
