// Cache only the reproducible offline grid. The game and its terrain
// worker receive the re-encoded survey and do no grading at startup.
import { roadPacket } from '../../../src/roads/table.js'
import { readNetwork } from '../../../src/roads/chain.js'
import { earthworks } from './relief.js'
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import { createHash } from 'node:crypto'

export function roadTerrain(rgba) {
  const dir = 'node_modules/.cache/meridian'
  const file = dir + '/earth.bin'
  const src = createHash('sha256').update(rgba).update(roadPacket[0])
  for (const path of [
    './cache.js',
    './relief.js',
    '../../../src/roads/frame.js',
    '../../../src/roads/chain.js',
  ])
    src.update(readFileSync(new URL(path, import.meta.url)))
  const key = src.digest()
  const checksum = (data) => createHash('sha256').update(data).digest()
  try {
    const grid = readFileSync(file),
      data = grid.subarray(64)
    if (
      data.length === rgba.length &&
      key.equals(grid.subarray(0, 32)) &&
      checksum(data).equals(grid.subarray(32, 64))
    ) {
      rgba.set(data)
      return
    }
  } catch (e) {
    if (e.code !== 'ENOENT') console.warn('Rebuilding road terrain', e.message)
  }
  const { out } = earthworks(rgba, readNetwork(roadPacket))
  rgba.set(out)
  try {
    mkdirSync(dir, { recursive: true })
    const temp = file + '.' + process.pid
    writeFileSync(temp, Buffer.concat([key, checksum(out), out]))
    renameSync(temp, file)
  } catch (e) {
    console.warn('Terrain cache unavailable', e.message)
  }
}
