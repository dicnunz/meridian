// The decoder also runs in the build tests. Restore the original bytes
// before assigning any vertices, joint indices or material attributes.
import { inflateSync } from 'three/examples/jsm/libs/fflate.module.js'

export function fromText(encoded) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(encoded)
  const text = atob(encoded),
    data = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) data[i] = text.charCodeAt(i)
  return data
}
function restore(packet, n) {
  const bytes = inflateSync(fromText(packet), { out: new Uint8Array(n) })
  if (bytes.length !== n) throw Error('Incomplete archive')
  return bytes
}
export function meshBytes(packet) {
  // Standalone model tools and the in-game video use raw base64.
  return typeof packet === 'string' ? fromText(packet) : library(packet)
}
export function library([encoded, length, layout]) {
  const packed = restore(encoded, length)
  if (layout === null) return packed
  const result = new Uint8Array(length),
    words = new Uint16Array(result.buffer)
  let a = 0
  for (let i = 0; i < layout.length; i += 3) {
    const n = layout[i],
      cols = layout[i + 1],
      step = layout[i + 2]
    let src = a * 2
    for (let j = 0; j < cols; j++) {
      for (let t = j; t < n; t += cols) {
        const k = packed[src] + (packed[src + n] << 8)
        const value = step === 0 ? k : (k >>> 1) ^ -(k & 1)
        words[a + t] = value + (step > 0 && t >= step ? words[a + t - step] : 0)
        src++
      }
    }
    a += n
  }
  if (a * 2 !== length) throw Error('Unexpected mesh layout')
  return result
}

// Elevation occupies sixteen bits and leaf density eight. Integrate
// the row differences, wrapping at the original integer widths. A whole
// number of complete rows is kept so that the seam stays exact.
export function reliefMap([encoded, w, h, glow]) {
  const n = w * h
  return unfold(w, h, restore(encoded, n * 3), glow ? restore(glow, n) : null)
}

// Reading a full relief and lighting layer blocks a busy main thread for a
// noticeable stretch on smaller devices. Prefer the browser's streaming
// decoder. The asset format and the byte-exact JS fallback stay identical.
async function streamMap(encoded, n) {
  const bytes = new Blob([fromText(encoded)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const data = new Uint8Array(await new Response(bytes).arrayBuffer())
  if (data.length !== n) throw Error('Incomplete survey')
  return data
}
export async function readRelief(packet) {
  if (typeof DecompressionStream === 'function' && typeof Blob === 'function') {
    const [source, w, h, glow] = packet
    try {
      const [elevation, light] = await Promise.all([
        streamMap(source, w * h * 3),
        glow ? streamMap(glow, w * h) : null,
      ])
      return unfold(w, h, elevation, light)
    } catch {
      // Some browsers implement deflate, but not raw deflate.
    }
  }
  return reliefMap(packet)
}
function unfold(w, h, data, alpha) {
  const n = w * h
  const pixels = new Uint8Array(n * 4)
  const prior = new Uint16Array(w),
    shade = new Uint8Array(w)
  let i = 0
  for (let j = 0; j < h; j++) {
    let delta = 0,
      blue = 0
    for (let x = 0; x < w; x++, i++) {
      const q = data[i] + 256 * data[i + n]
      delta += (q >>> 1) ^ -(q & 1)
      blue += data[i + 2 * n]
      prior[x] += delta
      shade[x] += blue
      pixels[i * 4] = prior[x] >>> 8
      pixels[i * 4 + 1] = prior[x] & 255
      pixels[i * 4 + 2] = shade[x]
      pixels[i * 4 + 3] = alpha ? alpha[i] : 255
    }
  }
  return pixels
}
