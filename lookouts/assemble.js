import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { locations, margin, sectors, perSector } from './locations.js'
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), 'utf8')
const sha = (data) => createHash('sha256').update(data).digest('hex')
export function assemble(views) {
  return read('template.html')
    .replace('/*__STYLE__*/', () => read('style.css') + '\n' + read('directory.css'))
    .replace('/*__CODE__*/', () =>
      ['record.js', 'listening.js', 'rays.js', 'taps.js', 'directory.js', 'view.js']
        .map(read)
        .join('\n')
        .replace('export { decodeCube }', '')
        .replace('export { panoramaButtons }', ''),
    )
    .replace('__PLATES__', () =>
      JSON.stringify({ views, margin, sectors, perSector }).replaceAll('<', '\\u003c'),
    )
}
// An optional smaller package keeps just the displayable resolution on
// a phone. Use the same verified cube and heading for both versions.
function reduce(bytes, size) {
  const p = spawnSync(
    'convert',
    ['webp:-', '-filter', 'Lanczos', '-resize', size + 'x' + size, '-quality', '87', 'webp:-'],
    { input: bytes, maxBuffer: 16 * 1024 * 1024 },
  )
  if (p.error) throw p.error
  assert.equal(p.status, 0, p.stderr.toString())
  const b = p.stdout
  assert.equal(b.toString('ascii', 8, 15), 'WEBPVP8')
  if (b[15] === 88) {
    // VP8X carries a colour profile and a 24 bit canvas minus one.
    assert.equal(b.readUIntLE(24, 3) + 1, size)
    assert.equal(b.readUIntLE(27, 3) + 1, size)
  } else {
    assert.equal(b[15], 32)
    assert.equal(b.readUInt16LE(26) & 0x3fff, size)
    assert.equal(b.readUInt16LE(28) & 0x3fff, size)
  }
  return b
}
export function pack(source, output, pocket = false) {
  let html = null,
    width = null
  const views = locations.map((place) => {
    const prefix = path.join(source, place.slug)
    const info = JSON.parse(fs.readFileSync(prefix + '.json', 'utf8'))
    assert(info.margin === margin && info.configuration === JSON.stringify(place), place.slug)
    assert.equal(info.images.length, 7)
    html ??= info.html
    width ??= info.width
    assert.equal(html, info.html)
    assert.equal(width, info.width)
    const plate = (part) => {
      const record = info.images.find((img) => img.label === String(part))
      const bytes = fs.readFileSync(prefix + '-' + part + '.webp')
      assert.equal(record.sha256, sha(bytes))
      assert.equal(record.bytes, bytes.length)
      assert(record.gl === 0 && !record.lost)
      return (pocket && part !== 'thumb' ? reduce(bytes, 1024) : bytes).toString('base64')
    }
    const { name, pin, type, hour, angle, detail } = place
    return {
      slug: place.slug,
      name,
      type,
      pin,
      hour,
      angle,
      detail,
      yaw: info.yaw,
      pitch: info.pitch,
      height: info.images[1].eye[1],
      preview: plate('thumb'),
      faces: [0, 1, 2, 3, 4, 5].map(plate),
    }
  })
  const bytes = Buffer.from(assemble(views))
  fs.writeFileSync(output, bytes)
  console.log(
    output,
    bytes.length,
    'bytes',
    sha(bytes),
    '\nCaptured from',
    html,
    'at',
    pocket ? 1024 : width,
    'pixels per face',
  )
}
if (import.meta.filename === path.resolve(process.argv[1])) {
  const [source = 'qa/plates360', output = 'Meridian-360.html'] = process.argv.slice(2)
  pack(source, output, process.argv.includes('--pocket'))
}
