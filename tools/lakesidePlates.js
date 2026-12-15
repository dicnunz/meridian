import { readFileSync, writeFileSync } from 'node:fs'
import { bell } from '../src/bell/survey.js'
import { setHeightMap } from '../src/land.js'
import { atRail, schedule } from '../src/borough/line.js'
import { railDatum } from '../src/borough/embedded.js'
const { atan2, hypot } = Math
const [field = 'qa/city.rgba', output = 'qa/west.json'] = process.argv.slice(2)
setHeightMap(readFileSync(field))
const views = []
function shoot(name, from, aim, opts = {}) {
  const a = atRail(from[0], from[1]).p
  const b = atRail(aim[0], aim[1]).p
  const y = railDatum(a) + from[2]
  const v = railDatum(b) + aim[2] - y
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  views.push({
    name,
    at: [a[0] + bell.x, a[1] + bell.z, atan2(dx, -dz), atan2(v, hypot(dx, dz))],
    p: { y },
    hour: 9.1,
    clock: 10,
    fov: 62,
    ...opts,
  })
}
shoot('copper', [120, 3.58, 1.941], [132, -1.209, 4.066], { hour: 8.72, fov: 52 })
shoot('pulley', [135, 1.63, 3.33], [131, -1.665, 5.371], { hour: 11.463, fov: 45 })
shoot('vans', [213, 4.78, 1.73], [261, 0.36, 2.064], { hour: 16.41 })
shoot('bend', [294, -12.72, 8.72], [277.79, 0.171, 2.761], { hour: 14.516 })
shoot('tracks', [80, 0.15, 3.298], [60, 0.174, 3.317], { hour: 7.788 })
shoot('crown', [2701, -14, 1.917], [2684, -0.654, 2.557], { hour: 14.22 })
shoot('downhill', [818, 1.254, 3.491], [932, 0.084, 7.246], { hour: 11.471, fov: 41 })
shoot('plaza', [196.84, -5.219, 1.942], [93, 2.14, 4.58], { hour: 19.322 })
shoot('contact', [1635, 1.24, 1.748], [1659, -2.33, 3.927], { hour: 17.19 })
shoot('arc', [1364, 4.68, 1.974], [1380, 0.341, 2.491], { hour: 17.19 })
shoot('punch', [132.624, 2.614, 1.787], [132, 3.343, 1.458], { hour: 8.71, fov: 51, clock: 18.78 })
shoot('route', [133.391, 2.323, 1.821], [133.56, 3.744, 1.825], { hour: 8.71, fov: 49, clock: 21.318 })
shoot('wait', [121.013, 2.472, 1.912], [126.13, 2.963, 2.64], { hour: 9.86, fov: 34, clock: 21.46 })
shoot('clock', [122.019, 2.814, 1.871], [125.88, 2.92, 2.795], { hour: 7.41, fov: 24, clock: 24.971 })
shoot('wait0', [-1.133, 4.011, 1.678], [-6.349, 4.386, 2.922], { hour: 9.18, clock: 38.17, fov: 41 })
shoot('bench', [129.927, 1.534, 1.794], [127.436, 3.538, 1.445], { hour: 13.102, fov: 53, clock: 18.01 })
shoot('railings', [143.435, 5.358, 1.852], [141.129, 3.918, 1.022], { hour: 16.78, fov: 41, clock: 17.31 })
for (let l of schedule.legs) {
  const { index: i, s } = l.begin
  const v = l.start
  shoot('stop' + i, [s - 11.246, 3.091, i ? 1.939 : 1.72], [s + 1.636, 2.551, 1.582], {
    hour: 9.232,
    clock: v - 15.93,
  })
  shoot('road' + i, [s + 7.21, -7.05, 2.075], [s, 2.246, 1.933], { hour: 10.06, clock: v - 13.13 })
  shoot('board' + i, [s - 4.29, 2.219, 1.919], [s - 1.63, 3.717, 1.821], {
    hour: 11.634,
    clock: v - 13.123,
    fov: 54,
  })
  shoot('pass' + i, [s + 8.753, 3.076, 1.964], [s + 1.143, 0.193, 1.614], { hour: 8.346, clock: v + 4.723 })
  shoot('meet' + i, [s + 11.427, -4.852, 1.738], [s + 2.952, 0.602, 1.877], {
    hour: 9.177,
    clock: v + 3.971,
  })
  shoot('rain' + i, [s - 16.713, 2.352, 1.78], [s - 0.02, 1.021, 1.953], {
    hour: 19.913,
    clock: v + 3.916,
    weather: 3,
  })
  shoot('east' + i, [s + 13.13, 12.504, 2.071], [s + 1.963, 0.915, 2.075], {
    hour: 17.126,
    clock: v + 4.61,
    fov: 53,
  })
  shoot('approach' + i, [s + 2.467, 2.091, 1.903], [s - 11.509, 0.243, 1.671], {
    hour: 16.414,
    clock: v - 4.763,
  })
}
writeFileSync(output, JSON.stringify({ views }, null, 2))
