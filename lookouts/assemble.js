import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { locations, margin } from './locations.js'
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), 'utf8')
const sha = (data) => createHash('sha256').update(data).digest('hex')
export function assemble(views) {
  return read('template.html')
    .replace('/*__STYLE__*/', () => read('style.css'))
    .replace('/*__CODE__*/', () => ['record.js', 'listening.js', 'rays.js', 'view.js'].map(read).join('\n'))
    .replace('__PLATES__', () => JSON.stringify({ views, margin }).replaceAll('<', '\\u003c'))
}
export function pack(source, output) {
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
      return bytes.toString('base64')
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
    width,
    'pixels per face',
  )
}
if (import.meta.filename === path.resolve(process.argv[1])) {
  const [source = 'lookouts/plates', output = 'Meridian-360.html'] = process.argv.slice(2)
  pack(source, output)
}
