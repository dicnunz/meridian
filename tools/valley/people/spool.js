// Rebuild the same buffers used by a production worker. Confirm the
// material marker can carry each garment's light field, the fingertip
// rigs remain separate and the two sides of the wrist agree in motion.
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { Figure } from '../../../src/figure.js'
import { outfit } from '../../../src/wardrobe.js'
import { stride } from '../../../src/borough/footways/gait.js'
import { archive, rawPacket } from '../../encode.js'
globalThis.wardrobeData = archive('wardrobe')
wardrobeData.push(rawPacket('thread.bin'))
const cache = new Map()
const joints = Array.from({ length: 15 }, () => new Matrix4())
let total = 0,
  matched = 0,
  wrists = 0,
  sleeves = 0,
  min = 1,
  bright = 0,
  dark = 0
for (let level of [2, 1, 0])
  for (let build = 0; build <= 1; build++)
    for (let style = 0; style < 8; style++) {
      const b = new Figure(level)
      const who = [3, 2, 0, 1][style % 4]
      outfit(b, who, !!build, 0x773322, 0xb4a46d, 0x333333, { style })
      const g = b.finish()
      const { tint, normal, alternate, position, joint } = g.attributes
      for (let k = 0; k < 2; k++) {
        const { begin, part } = b.garments[k]
        const id = (k === 0 ? style : (style % 4) + 8) + 12 * build
        let link = cache.get(id)
        if (!link) cache.set(id, (link = new Map()))
        for (let i = 0; i < part.size; i++) {
          let uv = String(part.vertices.subarray(i * 6, i * 6 + 5))
          let base = k === 1 ? 16 : part.vertices[i * 6 + 1] < 0 ? 15.32 : style === 5 ? 15.11 : 15
          const value = tint.getW(begin + i)
          assert.equal(Math.round(value), Math.round(base))
          assert.equal(value < 15.09, base === 15)
          const v = 255 - Math.round(((value - base) * 255) / 0.078)
          assert.equal(v, part.shade[i])
          assert(v >= 0 && v <= 255)
          ++total
          if (v > 248) bright++
          if (v < 144) dark++
          if (!link.has(uv)) {
            assert.equal(level, 2)
            link.set(uv, v)
          } else {
            assert.equal(link.get(uv), v)
            ++matched
          }
        }
      }
      if (level !== 2) continue
      ++sleeves
      const tmp = new Vector3(),
        p = new Vector3(),
        z = new Vector3()
      for (const { first, hand } of b.garments.wrists) {
        for (let i = 0; i < 16; i++) {
          const a = first + i,
            c = hand + i
          assert.equal(joint.getX(a), joint.getX(c))
          assert.equal(alternate.getW(a), 0)
          assert.equal(tint.getW(a), 17)
          assert(Math.abs(tint.getW(c) - 1.22) < 0.00001)
          p.fromBufferAttribute(position, a)
          z.fromBufferAttribute(normal, a)
          assert(Math.abs(z.length() - 1) < 0.000001)
          assert(z.equals(tmp.fromBufferAttribute(normal, c)))
          const outward = (p.x * z.x + p.z * z.z) / Math.hypot(p.x, p.z)
          min = Math.min(min, outward)
          for (let j = 0; j <= 12; j++) {
            stride(joints, build, j / 12, 1.32)
            p.fromBufferAttribute(position, a).applyMatrix4(joints[joint.getX(a)])
            z.fromBufferAttribute(position, c).applyMatrix4(joints[joint.getX(c)])
            assert(z.equals(p))
            wrists++
          }
        }
      }
    }
assert.equal(cache.size, 24)
assert(wrists === 16 * 2 * 16 * 13 && min > 0.71)
assert(bright > 0.1 * total && dark > 0.025 * total && matched > 24000)
console.log({ total, matched, bright, dark, wrists, sleeves, min })
