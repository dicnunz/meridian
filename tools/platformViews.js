import fs from 'node:fs'
import { terraces, terracePin } from '../src/viaduct.js'
import { passes } from '../src/boardwalk.js'
import { setHeightMap, ground } from '../src/land.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const views = []
for (const [i, d] of terraces.entries()) {
  const { x, z, top } = d
  const first = passes(x, -1, 0).seconds
  const add = (p, clock = first, hour = 14, weather = 0, extra = {}) => {
    let name = 'railstop' + views.length
    views.push({ name, site: 16 + i, p, clock, settings: { fov: 64, scale: '1', hour, weather }, ...extra })
  }
  const at = (u, v, yaw, pitch) => ({ x: x + u, z: z + v, yaw, pitch: pitch || 0.019 })
  add({}, first - 0.931, i === 2 ? 19.19 : 14)
  add(at(0, 7.282, Math.PI, 0.137), first - 12, 12)
  if (i === 0) {
    add(at(0, 0, Math.PI, 0.053))
    add(at(-43, 12.112, 1.82, -0.046), first + 0.4)
    add(at(-59, 42.719, 1.818, 0.018), first + 1.48)
    add(at(14, 46.09, -1.626, 0.015), first + 0.66, 20)
    add(at(0, 31, 0, 0.119), first + 1, 11)
    add(at(0, 31, 0, 0.119), first + 1, 20)
    const lift = ground(x, z)
    add({}, first, 13, 0, { site: undefined, at: [x, z - 19, Math.PI, 0.251] })
    add({}, first, 19, 0, { site: undefined, at: [x - 18, z - 21, 2.511, 0.214] })
    add({ mode: 'fly', x: x - 227, z: z + 28, y: top + 90, yaw: 1.641, pitch: -0.324 }, first)
    add({ mode: 'fly', x: x - 182, z: z - 97, y: lift + 38, yaw: 1.907, pitch: 0.261 }, first)
    add({ mode: 'fly', x: x - 896, z: z - 377, y: lift + 168, yaw: 1.848, pitch: 0.324 }, first)
    add({ mode: 'fly', x: x - 896, z: z - 377, y: lift + 168, yaw: 1.848, pitch: 0.324 }, first, 20)
    add({ mode: 'fly', x: x - 151, z: z - 32, y: top + 50, yaw: 2.046, pitch: -0.268 }, first, 20)
  }
}
fs.mkdirSync('qa', { recursive: true })
fs.writeFileSync('qa/platforms.json', JSON.stringify({ w: 984, h: 562, views }, null, 2))
