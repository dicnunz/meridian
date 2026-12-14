import { readFileSync } from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { settlement } from '../../src/settlement.js'
import { atlas, chambers } from '../../src/transportUV.js'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
export function fixtures(file, fn, survey = false) {
  setHeightMap(readFileSync(file))
  const count = {},
    seen = new Map()
  function layOut(name, o, parts) {
    const region = { ...chambers[name], survey }
    const data = atlas(name, o, parts, region)
    const hash = createHash('sha256')
    for (const b of parts) hash.update(b.indirect)
    const stamp = hash.digest('hex').slice(0, 12)
    if (survey || !count[name])
      console.log(
        name,
        count[name] || 0,
        data.rects.length,
        'faces',
        data.pixels,
        'samples',
        data.used,
        'stored',
        data.end + '/' + region.h,
        'rows',
        stamp,
      )
    if (count[name]) assert.equal(seen.get(name), stamp)
    else {
      seen.set(name, stamp)
      fn?.(data)
    }
    count[name] = (count[name] || 0) + 1
  }
  settlement(0, -16, 2, layOut)
  settlement(-15, 19, 2, layOut)
  settlement(26, 3, 2, layOut)
  assert.deepEqual(count, { barn: 1, farm: 2, cafe: 2 })
}
if (process.argv[1]?.endsWith('/lighting/rooms.js')) fixtures(process.argv[2], null, true)
