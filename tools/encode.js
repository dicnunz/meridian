import { roadTerrain } from './valley/roads/cache.js'
import { stock } from '../src/works/stock.js'
import { fillRidge } from '../src/bell/survey.js'
// Offline-only reversible filters for the embedded geometry and terrain.
import { readFileSync } from 'node:fs'
import { inflateSync, deflateRawSync } from 'node:zlib'
import { scatteredLight } from '../src/uplight.js'
import { lightingField } from '../src/municipal.js'
import { setHeightMap } from '../src/land.js'
import { library, reliefMap } from '../src/archive.js'

function pack(raw) {
  return deflateRawSync(raw, { level: 6 }).toString('base64')
}
function verify(original, repeat, name) {
  if (!Buffer.from(original.buffer, original.byteOffset, original.length).equals(repeat)) {
    const i = original.findIndex((q, i) => q !== repeat[i])
    throw Error(
      'Bad round trip in ' +
        name +
        ' at byte ' +
        i +
        '  ' +
        original.slice(i, i + 16) +
        ' vs ' +
        repeat.slice(i, i + 16),
    )
  }
}

// Decode the three unsigned data channels of the lossless survey PNG
// without a browser, a display colour profile or a graphics application.
export function surveyImage(path = 'assets/height.png', legacy = false) {
  const png = readFileSync(path)
  if (!png.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) throw Error('Expected PNG survey')
  const width = png.readUInt32BE(16),
    height = png.readUInt32BE(20)
  if (png[24] !== 8 || png[25] !== 2 || png[28]) throw Error('Expected 8-bit RGB PNG without interlacing')
  let stream = []
  for (let start = 8; start < png.length;) {
    const size = png.readUInt32BE(start)
    const type = png.toString('ascii', start + 4, start + 8)
    if (type === 'IDAT') stream.push(png.subarray(start + 8, start + 8 + size))
    start += size + 12
    if (type === 'IEND') break
  }
  const raw = inflateSync(Buffer.concat(stream))
  if (raw.length !== (3 * width + 1) * height) throw Error('Incomplete height field')
  const rgba = new Uint8Array(width * height * 4)
  let p = 0,
    u = 0
  for (let y = 0; y < height; y++) {
    const filter = raw[p++]
    if (filter > 4) throw Error('Unknown filter')
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < 3; k++) {
        const a = x > 0 ? rgba[u - 4] : 0,
          b = y > 0 ? rgba[u - width * 4] : 0,
          c = x > 0 && y > 0 ? rgba[u - width * 4 - 4] : 0
        let offset = 0
        if (filter === 1) offset = a
        if (filter === 2) offset = b
        if (filter === 3) offset = (a + b) >>> 1
        if (filter === 4) {
          const d = Math.abs(b - c),
            e = Math.abs(a - c),
            f = Math.abs(a + b - 2 * c)
          offset = d <= e && d <= f ? a : e <= f ? b : c
        }
        rgba[u++] = offset + raw[p++]
      }
      rgba[u++] = 255
    }
  }
  fillRidge(rgba)
  if (!legacy && width === 2048 && height === 2048) roadTerrain(rgba)
  return { rgba, width, height }
}
export function survey(path, night = false) {
  const { rgba, width, height } = surveyImage(path)
  const count = width * height
  const raw = Buffer.alloc(count * 3)
  const up = new Uint16Array(width),
    leaf = new Uint8Array(width)
  let i = 0
  for (let j = 0; j < height; j++) {
    let prev = 0,
      blue = 0
    for (let x = 0; x < width; x++, i++) {
      const v = rgba[i * 4] * 256 + rgba[i * 4 + 1],
        t = rgba[i * 4 + 2]
      const difference = v - up[x],
        b = t - leaf[x]
      const d = ((difference - prev) << 16) >> 16
      const q = (d << 1) ^ (d >> 15)
      raw[i] = q
      raw[i + count] = q >>> 8
      raw[i + 2 * count] = b - blue
      prev = difference
      blue = b
      up[x] = v
      leaf[x] = t
    }
  }
  const packet = [pack(raw), width, height]
  if (night) {
    setHeightMap(rgba)
    lightingField(rgba)
    const glow = Buffer.alloc(count)
    for (let i = 0; i < count; i++) glow[i] = rgba[4 * i + 3]
    const sky = scatteredLight(rgba)
    packet.push(pack(glow), [pack(sky), sky.length, null])
    verify(sky, library(packet[4]), 'uplight')
  }
  verify(rgba, reliefMap(packet), 'height')
  return packet
}

// A span is one attribute table or triangle list. Difference each lane
// separately. Split the high bytes away from the low bytes so zeros and
// short distances pack densely while UVs remain exact.
function sections(name, words) {
  const layout = []
  let cursor = 0
  function table(rows, columns = 1, predict = columns) {
    if (rows === 0) return
    if (rows < 0 || rows * columns + cursor > words.length) throw Error('Invalid table in ' + name)
    layout.push(rows * columns, columns, predict)
    cursor += rows * columns
  }
  function header(n) {
    const values = words.subarray(cursor, cursor + n)
    table(n, 1, 0)
    return values
  }
  if (name === 'rigging') {
    for (const item of Object.values(stock)) {
      if (cursor !== item.word) throw Error('Misaligned maintenance library')
      table(item.count, 7)
      for (const n of item.tri) table(n * 3)
    }
  } else if (['props', 'woodland', 'market', 'furnishings'].includes(name)) {
    while (cursor < words.length) {
      const [count, a, near, b, far, c] = header(12)
      table(count + a * 65536, 7)
      table(near + far + (b + c) * 65536)
    }
  } else if (name === 'heads') {
    let full = 0
    for (let i = 0; i < 2; i++) {
      const [n, tris, variants] = header(3)
      if (i === 0) full = n
      table(tris * 3)
      table(n, 3, 0)
      table(n, 3)
      table((variants - 1) * n, 3, n * 3)
    }
    for (let i = 0; i < 12; i++) table(header(1)[0], 4)
    table(full, 2)
    table(full, 1, 0)
    const [refs, models] = header(2)
    table(refs, 3)
    table(refs * 11, 3, refs * 3)
    for (let i = 0; i < models; i++) {
      const [n, tris] = header(2)
      table(36)
      table(n, 8)
      table(n, 2)
      table(tris * 3)
    }
    for (let i = 0; i < 10; i++) {
      const [n, tris] = header(2)
      table(n)
      table(tris * 3)
    }
  } else {
    while (cursor < words.length) {
      const [n, m] = header(2)
      if (name === 'trees') {
        table(n, 8)
        table(m, 11)
      } else {
        table(n, name === 'wardrobe' ? 6 : name === 'castings' ? 4 : 3)
        table(3 * m)
      }
    }
  }
  if (cursor !== words.length) throw Error('Unused bytes in ' + name)
  return layout
}

export function rawPacket(name) {
  const data = readFileSync('assets/' + name)
  const packet = [pack(data), data.length, null]
  verify(data, library(packet), name)
  return packet
}
export function archive(name) {
  const data = readFileSync('assets/' + name + '.dat')
  const words = new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2)
  const layout = sections(name, words)
  const packed = new Uint8Array(data.length)
  let a = 0
  for (let i = 0; i < layout.length; i += 3) {
    const n = layout[i],
      cols = layout[i + 1],
      step = layout[i + 2]
    let ptr = a * 2
    for (let j = 0; j < cols; j++) {
      for (let p = j; p < n; p += cols) {
        const diff = words[a + p] - (p >= step && step > 0 ? words[a + p - step] : 0)
        const v = (diff << 16) >> 16
        const z = step === 0 ? diff : (v << 1) ^ (v >> 15)
        packed[ptr] = z
        packed[ptr + n] = z >>> 8
        ptr++
      }
    }
    a += n
  }
  const packet = [pack(packed), data.length, layout]
  verify(data, library(packet), name)
  return packet
}
