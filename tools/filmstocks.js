import { strict as assert } from 'node:assert'
import { lensCase, lensNote, cameraBodies, filmNames, speeds } from '../src/filmstock.js'
import { imageTags, mountedPrint } from '../src/photoTags.js'
import { stops } from '../src/photography.js'
let data = null
const mem = () => ({
  getItem: () => data,
  setItem: (_, s) => {
    data = s
  },
})
let v = lensCase(mem)
assert.equal(v.name(), '')
assert.equal(v.install({ kind: '__proto__' }), false)
assert.equal(v.install({ kind: 'film', variant: Infinity }), false)
assert.equal(v.install({ kind: 'film', variant: -1 }), false)
assert.equal(v.install({ kind: 'film', variant: 67 }), true)
assert.equal(v.setup().profile, 7)
assert.equal(v.setup().grain, true)
assert.ok(v.name().includes(filmNames[7]))
assert.deepEqual(lensCase(mem).setup(), v.setup())
assert.equal(v.install({ kind: 'tripod' }), true)
assert.equal(v.setup().format, 1)
assert.equal(v.setup().profile, 7)
assert.equal(v.saved, true)
assert.deepEqual(lensCase(mem).setup(), v.setup())
v.empty()
assert.deepEqual(lensCase(mem).setup(), { profile: 0, grain: false })
for (let bad of [null, '{', '{"body":"constructor","stock":9}', '{"body":["reflex"],"stock":6.5}']) {
  data = bad
  assert.deepEqual(lensCase(mem).setup(), { profile: 0, grain: false })
}
const no = lensCase(() => {
  throw Error('no storage')
})
assert.ok(no.install({ kind: 'reflex' }))
assert.equal(no.saved, false)
assert.equal(no.setup().mm, 50)
let count = 0
for (let kind of Object.keys(cameraBodies))
  for (let profile = 0; profile < 8; profile++)
    for (let f of stops) {
      const opt = { ...cameraBodies[kind], profile, f, focus: count % 2 === 0 ? 2000 : 5.3, ev: -0.4 }
      assert.ok(lensNote(opt).includes(String(opt.mm)))
      const raw = imageTags(opt, 3840, 2160)
      assert.equal(raw[0], 255)
      assert.equal(raw[1], 225)
      assert.equal((raw[2] << 8) | raw[3], raw.length - 2)
      const tiff = new DataView(raw.buffer, 10)
      const two = (p) => tiff.getUint16(p, true)
      const four = (p) => tiff.getUint32(p, true)
      function directory(pos) {
        const n = two(pos),
          tags = {}
        let last = -1
        for (let i = 0; i < n; i++) {
          const e = pos + 2 + 12 * i
          let tag = two(e),
            type = two(e + 2),
            c = four(e + 4),
            value = four(e + 8)
          assert.ok(tag > last)
          last = tag
          if (type === 2) {
            assert.equal(raw[value + c + 9], 0)
            value = Buffer.from(raw)
              .subarray(value + 10, value + 9 + c)
              .toString()
          } else if (type === 5 || type === 10) {
            assert.ok(four(value + 4) > 0)
            value = (type === 10 ? tiff.getInt32(value, true) : four(value)) / four(value + 4)
          }
          tags[tag] = value
        }
        return tags
      }
      const tags = directory(four(4)),
        exif = directory(tags[0x8769])
      assert.equal(tags[0x10f], 'Meridian')
      assert.ok(tags[0x110].endsWith('(virtual)'))
      assert.ok(exif[0xa434].includes(filmNames[profile]))
      assert.equal(exif[0x829d] || 0, f)
      assert.equal(exif[0x9204], -0.4)
      assert.equal(exif[0x920a], opt.mm)
      assert.equal(exif[0x9206], opt.focus === 2000 ? 0xffffffff : 5.3)
      assert.equal(exif[0x8827] || 0, speeds[profile])
      assert.equal(exif[0xa002], 3840)
      assert.equal(exif[0xa003], 2160)
      assert.equal(tags[0x8825], undefined)
      const test = new Blob([Uint8Array.from([255, 216, 255, 224, 0, 6, 74, 70, 73, 70, 255, 217])], {
        type: 'image/jpeg',
      })
      const jpg = await mountedPrint(test, opt, 3840, 2160)
      const saved = Buffer.from(await jpg.arrayBuffer())
      assert.equal(saved.length, 12 + raw.length)
      assert.equal(saved.indexOf('Exif'), 14)
      assert.equal(saved.at(-1), 217)
      count++
    }
console.log({ count, profiles: filmNames.length, bodies: Object.keys(cameraBodies).length })
