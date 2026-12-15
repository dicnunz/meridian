import { overlooks } from './overlooks.js'
import { ground } from '../land.js'
const pictures = new Map()
const { max, min, floor } = Math
export function fillPhoto(g, img, id, x, y, w, h) {
  const sw = img.naturalWidth / 5
  const sh = (sw * 9) / 16
  const frame = h ? w / h : 16 / 9
  const take = min(sw, sh * frame),
    height = min(sh, sw / frame)
  const u = sw * (id % 5) + (sw - take) * 0.5,
    v = sh * floor(id / 5) + (sh - height) * 0.5
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, u, v, take, height, x, y, w, h)
}
export function photos(road) {
  const name = road === 'rally' ? 'trials.webp' : road ? 'journeys.webp' : 'bridges.webp'
  if (!pictures.has(name)) {
    const img = new Image()
    img.src = files[name]
    pictures.set(
      name,
      img.decode().then(() => img),
    )
  }
  return pictures.get(name)
}
export function picture(canvas, id, road = false) {
  const tag = (canvas.exposure ?? 0) + 1
  canvas.exposure = tag
  return photos(road).then((img) => {
    if (canvas.exposure !== tag) return
    const g = canvas.getContext('2d', { alpha: false })
    fillPhoto(g, img, id, 0, 0, canvas.width, canvas.height)
  })
}
export function lookAt(c) {
  const [x, y, z, yaw, pitch, fov, hour] = overlooks[c.id]
  return { name: c.name, x, z, alt: max(1.4, y - max(0, ground(x, z))), y, yaw, pitch, fov, hour }
}
