// Atlas in printer's points. UVs include a bleed sufficient for the
// levels that still carry a legible silhouette.
export function imprint(B, id, x, y, z, w, h, dir = 1, style = 0, colour = 0xffffff) {
  if (!B) return
  const tile = id < 12 ? 512 : 256
  const height = id < 12 ? 256 : id < 28 ? 128 : 64
  const index = id - (id < 12 ? 0 : id < 28 ? 12 : 28)
  const left = (index % (2048 / tile)) * tile
  const top = (id < 12 ? 0 : id < 28 ? 768 : 1024) + Math.floor(index / (2048 / tile)) * height
  const a = (left + 3) / 2048,
    b = (left + tile - 3) / 2048
  const c = 1 - (top + height - 3) / 2048,
    d = 1 - (top + 3) / 2048
  const u = dir * w * 0.5
  const s = B.st.length
  B.quad(
    [x - u, y - h * 0.5, z],
    [x + u, y - h * 0.5, z],
    [x + u, y + h * 0.5, z],
    [x - u, y + h * 0.5, z],
    colour,
    style,
  )
  const st = [a, c, b, c, b, d, a, d]
  for (let j = 0; j < 8; j++) B.st[s + j] = st[j]
}
