import { packet } from './panorama.js'

// Four subpixel rays per output pixel. Work in strips so the progress
// control stays responsive and a 5K print only needs a small row buffer.
export async function spherePrint(box, view, width, update) {
  const height = width / 2
  const ray = box.raster(view.margin)
  const canvas = document.createElement('canvas')
  const stripe = 8
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })
  const row = ctx.createImageData(width, stripe)
  const x = new Float64Array(width * 2),
    z = new Float64Array(width * 2)
  for (let i = 0; i < x.length; i++) {
    const a = view.yaw + Math.PI * ((i + 0.5) / width - 1)
    x[i] = Math.sin(a)
    z[i] = Math.cos(a)
  }
  const words = new Uint32Array(row.data.buffer)
  // Single 8-bit lane sum, including alpha, without overflow.
  function box4(a, b, c, d) {
    const m = 0xff00ff,
      half = 0x20002
    const red = (((a & m) + (b & m) + (c & m) + (d & m) + half) >>> 2) & m
    const green = ((((a >>> 8) & m) + ((b >>> 8) & m) + ((c >>> 8) & m) + ((d >>> 8) & m) + half) >>> 2) & m
    return red | (green << 8)
  }
  try {
    let stamp = performance.now()
    for (let j = 0; j < height; j += stripe) {
      for (let y = 0; y < stripe; y++) {
        const lat0 = Math.PI * (0.5 - (j + y + 0.25) / height)
        const lat1 = lat0 - (Math.PI * 0.5) / height
        const s0 = Math.sin(lat0),
          c0 = Math.cos(lat0),
          s1 = Math.sin(lat1),
          c1 = Math.cos(lat1)
        let k = width * y
        for (let i = 0; i < width * 2; i += 2) {
          const a = ray(x[i] * c0, s0, z[i] * c0)
          const b = ray(x[i + 1] * c0, s0, z[i + 1] * c0)
          const c = ray(x[i] * c1, s1, z[i] * c1)
          const d = ray(x[i + 1] * c1, s1, z[i + 1] * c1)
          words[k++] = box4(a, b, c, d)
        }
      }
      ctx.putImageData(row, 0, j)
      if (performance.now() - stamp > 14 || j + stripe >= height) {
        await update((j + stripe) / height)
        stamp = performance.now()
      }
    }
    const jpg = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.961))
    if (!jpg || jpg.size < 96) throw Error('JPEG encoding failed')
    const header = new DataView(await jpg.slice(0, 6).arrayBuffer())
    if (header.getUint16(0) !== 0xffd8) throw Error('Expected JPEG data')
    const offset = header.getUint16(2) === 0xffe0 ? 4 + header.getUint16(4) : 2
    const xmp = packet(width, height, view.yaw, view.pitch, view.angle)
    return new Blob([jpg.slice(0, offset), xmp, jpg.slice(offset)], { type: 'image/jpeg' })
  } finally {
    canvas.width = canvas.height = 1
  }
}
