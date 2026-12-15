import { readFileSync, writeFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
import { tramAt, headway, schedule } from '../src/borough/line.js'
import { carPose, worldFromCar } from '../src/borough/lakeside/carriage.js'
const [field = 'qa/city.rgba', output = 'qa/car.json'] = process.argv.slice(2)
setHeightMap(readFileSync(field))
const { atan2, hypot } = Math
const views = []
function expose(i, id, hour, weather = 0, shift = 4.1) {
  const clock = schedule.legs[i].start + id * headway + shift
  const e = tramAt(clock, id)
  const q = carPose(e)
  return function shoot(name, from, to, fov = 61, opts = {}) {
    const point = worldFromCar(q, ...from)
    const target = worldFromCar(q, ...to)
    const dx = target.x - point.x,
      dz = target.z - point.z
    const yaw = atan2(dx, -dz),
      pitch = atan2(target.y - point.y, hypot(dx, dz))
    views.push({
      name,
      at: [point.x, point.z, yaw, pitch],
      p: { y: point.y },
      mode: from[1] < 1.635 ? 'fly' : undefined,
      clock,
      hour,
      weather,
      fov,
      ...opts,
    })
  }
}
let a = expose(1, 0, 8.62)
a('south', [-4.345, 1.7, 11.486], [0, 1.82, 4.211], 50)
a('lamp', [-1.341, 1.209, 7.727], [-0.224, 1.233, 6.194], 54)
a('gate', [-2.841, 1.598, 4.521], [-0.313, 1.543, 4.012], 66)
a('floor', [-2.316, 1.541, 3.904], [-0.89, 0.581, 4.28], 59)
a('corner', [-2.213, 1.827, 4.459], [-0.968, 1.974, 5.141], 48)
a('truck', [2.153, 0.527, 3.016], [0.821, 0.353, 3.467], 39)
a('pan', [4.41, 4.23, -3.983], [0, 4.014, -1.463], 39)
a('high', [-5.847, 9.914, 1.152], [0, 1.961, 0.039], 71)
a('tipping', [-8.537, 1.884, -9.11], [-0.324, 1.437, -0.271], 52)
a('tattoo', [-2.788, 1.346, 2.178], [-1.25, 1.071, 0.489], 51)
a('tail', [2.268, 1.477, -9.815], [0.097, 1.739, -5.439], 54)
a('bell', [0, 2.534, -4.522], [0, 2.073, 1.622], 69)
a('cloth', [0.265, 2.277, -2.174], [-0.841, 1.429, -1.918], 61)
a('step', [-0.107, 2.43, 3.714], [-1.884, 0.812, 4.166], 69)
a('driver', [0, 2.527, 3.715], [0, 2.293, 5.837], 68)
a('controls', [0.131, 2.301, 5.213], [0.166, 1.882, 6.054], 62)
a('front', [0, 2.384, 5.429], [0, 2.184, 7.718], 73)
a('blind', [0.073, 2.619, -1.186], [-0.08, 2.791, 5.681], 29)
a('seat', [-0.783, 2.092, 1.586], [0.413, 1.867, 2.784], 65)
a('back', [0.03, 2.518, -2.428], [0.083, 2.041, -5.922], 65)
let b = expose(0, 0, 18.79)
b('nightCabin', [0.113, 2.217, 3.693], [0.103, 1.921, -2.641], 67)
b('central', [-6.184, 1.779, 10.337], [0, 1.862, 4.423], 51)
b('entral', [-3.543, 1.717, -12.063], [0, 1.527, -2.98], 53)
b('blush', [0.276, 2.205, 1.628], [-0.729, 1.92, -1.028], 59)
let c = expose(3, 1, 13.46, 0, 30)
c('gradient', [-6.513, 2.103, 9.391], [0, 1.843, 4.01], 53)
c('ocean', [-0.684, 2.038, 0.337], [0.614, 1.938, 1.433], 63)
let d = expose(1, 3, 18.61, 3, 32.656)
d('rain', [0.02, 2.389, 5.361], [0, 2.166, 7.992], 67)
d('wash', [-4.77, 1.73, 8.916], [0.016, 1.411, 4.062], 57)
d('electric', [7.634, 1.717, 0.33], [0.112, 1.793, 0.044], 63)
d('uphill', [0.616, 2.078, -2.433], [-0.921, 2.163, 1.446], 68)
for (let i = 0; i < 7; i++) {
  const v = expose((i + 2) % 8, i, 9.42 + i * 1.434)
  v('car' + i, [-6.919, 1.649, 11.321], [-0.145, 1.952, 2.725], 46)
}
writeFileSync(output, JSON.stringify({ views }, null, 2))
