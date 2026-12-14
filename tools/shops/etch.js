// Distance of each subpixel to the nearest ink edge. Antialiased
// source samples provide the starting distance in each direction.
export function chaser(pitch) {
  const w = 256 * pitch,
    h = 64 * pitch,
    span = w * h
  const inside = new Float32Array(span),
    outside = new Float32Array(span)
  const k = Math.SQRT2
  function chase(p) {
    for (let y = 1; y < h; y++) {
      let i = y * w + 1,
        cap = i + w - 2
      for (; i < cap; i++)
        if (p[i] > 0) p[i] = Math.min(p[i], p[i - 1] + 1, p[i - w] + 1, p[i - w - 1] + k, p[i - w + 1] + k)
    }
    for (let y = h - 2; y >= 0; y--) {
      let i = y * w + w - 2,
        cap = i - w + 2
      for (; i > cap; i--)
        if (p[i] > 0) p[i] = Math.min(p[i], p[i + 1] + 1, p[i + w] + 1, p[i + w - 1] + k, p[i + w + 1] + k)
    }
  }
  return function field(src, data, off) {
    for (let i = 0; i < span; i++) {
      const q = src[i * 4]
      inside[i] = q === 255 ? 33 : q / 255
      outside[i] = q === 0 ? 33 : 1 - q / 255
    }
    chase(inside)
    chase(outside)
    for (let j = 0; j < 64; j++) {
      for (let i = 0; i < 256; i++) {
        let d = 0
        for (let v = 0; v < pitch; v++) {
          const a = (j * pitch + v) * w + i * pitch
          for (let t = a; t < a + pitch; t++) {
            const value = inside[t] - outside[t]
            d += value - 0.5 * Math.min(1, Math.max(-1, value))
          }
        }
        let c = Math.round(127.5 + (d * 76) / (pitch * pitch * pitch))
        let at = off + (i + j * 4096) * 4
        data[at] = data[at + 1] = data[at + 2] = c
        data[at + 3] = 255
      }
    }
  }
}
export function plates(jobs, pitch = 3, quality = 0.91) {
  const source = document.createElement('canvas')
  source.width = 256 * pitch
  source.height = 64 * pitch
  const g = source.getContext('2d', { willReadFrequently: true })
  const level = window.chaser(pitch)
  const { nameBoard, extras } = window.studio(g)
  const target = document.createElement('canvas')
  target.width = 4096
  target.height = 4096
  const cg = target.getContext('2d')
  const out = cg.createImageData(4096, 4096)
  let extent = 0,
    bad = []
  let maxWidth = 0
  for (let i = 0; i < 1024; i++) {
    g.setTransform(pitch, 0, 0, pitch, 0, 0)
    g.fillStyle = 'black'
    g.fillRect(0, 0, 256, 64)
    g.save()
    g.translate(6, 5)
    g.lineJoin = 'round'
    g.lineCap = 'round'
    if (i < jobs.length) nameBoard(jobs[i])
    else extras(i)
    g.restore()
    const image = g.getImageData(0, 0, 256 * pitch, 64 * pitch)
    const off = (i % 16) * 256 + Math.floor(i / 16) * 64 * 4096
    level(image.data, out.data, 4 * off)
    let count = 0,
      start = 256,
      end = 0,
      vert = 64
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 256; x++) {
        if (out.data[4 * (off + y * 4096 + x)] >= 126) {
          count++
          start = Math.min(start, x)
          end = Math.max(end, x)
          vert = Math.min(vert, y, 63 - y)
        }
      }
    if (count < 115 || start < 3 || end > 252 || vert < 3) bad.push([i, start, end, vert, count])
    extent += count
    maxWidth = Math.max(maxWidth, end - start + 1)
    if (i % 128 === 127) console.log('Cards', i + 1, Math.round(performance.now()))
  }
  cg.putImageData(out, 0, 0)
  const png = target.toDataURL('image/webp', quality).split(',')[1]
  return { maxWidth, extent, bad, png }
}
