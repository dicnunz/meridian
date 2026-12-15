import { speeds, filmNames } from './filmstock.js'

// The camera inspector describes a virtual camera. Put the matching
// lens and film in a small standards-based TIFF IFD inside the JPG.
// No account, address, local time or geographic metadata.
const encoder = new TextEncoder()
const ascii = 2,
  short = 3,
  long = 4,
  ratio = 5,
  signedRatio = 10
const t = (tag, value) => [tag, ascii, encoder.encode(value + '\0')]
const h = (tag, value) => [tag, short, value]
const l = (tag, value) => [tag, long, value]
const r = (tag, value, div = 1000, signed = false) => [
  tag,
  signed ? signedRatio : ratio,
  [Math.round(value * div), div],
]
const inline = (type) => type === long || type === short
export function imageTags(opt, w, hgt) {
  const { mm, f, ev, profile, focus, model } = opt
  const stock = filmNames[profile] || filmNames[0]
  const focusInfinite = focus >= 2000
  const directory = [
    t(0x10e, 'Virtual photograph / ' + stock),
    t(0x10f, 'Meridian'),
    t(0x110, (model || 'Survey Camera') + ' (virtual)'),
    h(0x112, 1),
    t(0x131, 'Meridian / The Glass Quarter'),
    l(0x8769, 0),
  ]
  const exif = [
    ...(f ? [r(0x829d, f, 10)] : []),
    ...(speeds[profile] ? [h(0x8827, speeds[profile])] : []),
    r(0x9204, ev, 10, true),
    focusInfinite ? [0x9206, ratio, [0xffffffff, 1]] : r(0x9206, focus),
    r(0x920a, mm, 100),
    h(0xa001, 1),
    l(0xa002, w),
    l(0xa003, hgt),
    t(0xa434, 'Meridian ' + Math.round(mm) + ' mm / ' + stock),
  ]
  const span = (rows) => 2 + rows.length * 12 + 4
  const align = (v) => v + (v & 1)
  const bytes = ([, type, val]) => (type === ascii ? val.length : 8)
  const payload = [...directory, ...exif].filter(([, type]) => !inline(type))
  const head = 8,
    sub = head + span(directory)
  directory.at(-1)[2] = sub
  let offset = sub + span(exif)
  const size = offset + payload.reduce((n, row) => n + align(bytes(row)), 0)
  const result = new Uint8Array(size + 10)
  const data = new DataView(result.buffer, 10)
  const two = (p, v) => data.setUint16(p, v, true),
    four = (p, v) => data.setUint32(p, v, true)
  result.set([255, 225, (size + 8) >> 8, (size + 8) & 255, 69, 120, 105, 102, 0, 0, 73, 73])
  two(2, 42)
  four(4, head)
  function write(rows, pos) {
    two(pos, rows.length)
    pos += 2
    for (let row of rows) {
      const [tag, type, val] = row
      two(pos, tag)
      two(pos + 2, type)
      four(pos + 4, type === ascii ? val.length : 1)
      if (inline(type)) {
        if (type === short) two(pos + 8, val)
        else four(pos + 8, val)
      } else {
        four(pos + 8, offset)
        if (type === ascii) result.set(val, 10 + offset)
        else {
          four(offset, val[0])
          four(offset + 4, val[1])
        }
        offset += align(bytes(row))
      }
      pos += 12
    }
  }
  write(directory, head)
  write(exif, sub)
  return result
}
export async function mountedPrint(blob, opt, width, height) {
  if (blob.type !== 'image/jpeg') return blob
  const header = new Uint8Array(await blob.slice(0, 24).arrayBuffer())
  if (header[0] !== 255 || header[1] !== 216) return blob
  // Keep a leading JFIF APP0 ahead of the new APP1 block.
  const offset = header[2] === 255 && header[3] === 224 ? 4 + header[4] * 256 + header[5] : 2
  const tags = imageTags(opt, width, height)
  return new Blob([blob.slice(0, offset), tags, blob.slice(offset)], { type: 'image/jpeg' })
}
