// Trace the final eased bind pose including all seams. Mesh reduction
// retains the original vertices so commuters see exactly the same fold
// exposure before and after an LOD switch.
import { Figure } from '../../../src/figure.js'
import { outfit } from '../../../src/wardrobe.js'
import { readFileSync, openSync, writeSync, writeFileSync, closeSync } from 'node:fs'
import assert from 'node:assert/strict'
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
const [task, file, destination] = process.argv.slice(2)
const out = task === 'collect' ? openSync(file, 'w') : null
let field = out == null ? readFileSync(file) : null,
  at = 0
const atlas = []
const put = (v) => writeSync(out, Buffer.from(v.buffer, v.byteOffset, v.byteLength))
const key = (p, i) => String(p.vertices.subarray(i * 6, i * 6 + 5))
const source = []
for (let lv of [2, 1, 0])
  for (let build of [0, 1])
    for (let slot = 0; slot < 12; slot++) {
      let id = build * 12 + slot
      let B = new Figure(lv)
      // Casual boot, cross trainer, formal shoe or runner. Illuminate
      // the footwear with the appropriate trouser cuff at ankle height.
      const shoe = slot >= 8
      const style = shoe ? [2, 0, 4, 6][slot - 8] : slot
      const who = shoe ? [3, 2, 0, 1][slot - 8] : [2, 0, 3, 1, 0, 3, 1, 1][slot]
      outfit(B, who, !!build, 0xeeeeee, 0x332233, 0x442233, { style })
      const target = B.garments[+shoe],
        n = target.part.size
      if (out != null) {
        if (lv < 2) continue
        const normal = B.finish().attributes.normal
        let tri = [],
          points = [],
          normals = [],
          kind = []
        const insert = ({ begin, part }, material) => {
          let offset = points.length / 3
          for (let i = 0; i < part.size; i++) {
            const j = (i + begin) * 3
            points.push(B.pos[j], B.pos[j + 1], B.pos[j + 2])
            normals.push(normal.array[j], normal.array[j + 1], normal.array[j + 2])
            kind.push(material)
          }
          for (let v of part.idx) tri.push(v + offset)
        }
        insert(target, shoe ? 16 : 15)
        insert(B.garments[+!shoe], shoe ? 15 : 16)
        // Hands and forearms and waist lining share space under the
        // sleeve. Only let the short-range part cast into the fabric.
        if (!shoe) insert(B.garments[2], 17)
        assert(points.every(Number.isFinite) && normals.every(Number.isFinite))
        put(Uint32Array.of(n, id, points.length / 3, tri.length / 3))
        put(Float32Array.from(points))
        put(Float32Array.from(normals))
        put(new Float32Array((2 * points.length) / 3))
        put(Uint32Array.from(kind))
        put(Uint32Array.from(tri))
      } else {
        const packet = Buffer.alloc(n)
        if (lv === 2) {
          let values = field.subarray(at, at + n)
          at += n
          assert.equal(values.length, n)
          const { idx } = target.part
          const sum = new Uint32Array(n),
            count = new Uint16Array(n)
          for (let j = 0; j < idx.length; j++) {
            let a = idx[j],
              b = idx[j % 3 === 2 ? j - 2 : j + 1]
            sum[a] += values[b]
            count[a]++
          }
          // Average duplicated UV vertices and soften the high frequencies
          // in creased fabric, without drawing a dark line down an atlas cut.
          const run = new Map()
          const point = (i) => String(target.part.vertices.subarray(6 * i, 6 * i + 3))
          for (let i = 0; i < n; i++) {
            const k = point(i)
            if (!run.has(k)) run.set(k, [0, 0])
            const q = run.get(k)
            q[0] += count[i] ? values[i] * 0.622 + (0.378 * sum[i]) / count[i] : values[i]
            q[1]++
          }
          source[id] = new Map()
          for (let i = 0; i < n; i++) {
            let [a, b] = run.get(point(i))
            packet[i] = Math.round(a / b)
            source[id].set(key(target.part, i), packet[i])
          }
        } else {
          for (let i = 0; i < n; i++) {
            const value = source[id].get(key(target.part, i))
            assert(value !== undefined)
            packet[i] = value
          }
        }
        const header = Buffer.alloc(2)
        header.writeUInt16LE(n)
        atlas.push(header, packet)
      }
    }
if (out == null) {
  assert.equal(at, field.length)
  writeFileSync(destination, Buffer.concat(atlas))
  console.log('Cloth receivers', at, 'packed', Buffer.concat(atlas).length)
} else closeSync(out)
