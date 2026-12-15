import { writeFileSync } from 'node:fs'
import { pavementCity } from '../footways/setup.js'
import { bell } from '../../src/bell/survey.js'
import { gardens } from '../../src/borough/gardens/plate.js'
const { get } = pavementCity(process.argv[2], process.argv[4])
const { atan2, hypot, max, min, abs, round } = Math
const views = []
const plan = gardens()
function see(name, id, x, z, h, u, v, up, fov = 58, hour = 14.86, weather = 0, clock = 12.548) {
  const a = plan.byId.get(id)
  const q = x + a.x,
    r = z + a.z
  const y = get(q, r) + h
  const ground = get(a.x + u, a.z + v) + up
  const yaw = atan2(u - x, z - v),
    pitch = atan2(ground - y, hypot(u - x, v - z))
  views.push({
    name,
    at: [bell.x + q, bell.z + r, yaw, pitch],
    mode: h > 2 ? 'fly' : 'walk',
    p: { y, landing: false },
    hour,
    fov,
    clock,
    weather,
  })
}
for (let f of plan.lots) {
  const width = f.c - f.a,
    height = f.d - f.b
  const top = max(height, width * 0.62)
  see('plot' + f.id, f.id, -width * 0.162, height * 0.337, top * 0.814, 0, 0, 0.51, 71, 14.221)
}
see('bridge', 87, -33.279, 22.583, 1.74, 17.41, 0, 3.56, 61, 10.524)
see('clay', 87, 30, 11.978, 1.691, 17.41, 0.371, 0.774, 59, 11.618)
see('roses', 87, 1.668, -21.313, 1.71, 21, 0, 2.831, 53, 16.118)
see('rib', 87, 6.771, 3.319, 1.7, 4.22, 3.13, 0.026, 56, 12.724)
see('rain', 87, 26.561, -12.81, 1.679, 17.441, 0, 3.813, 62, 17.343, 3)
see('pond', 87, 14.31, -7.73, 1.728, 17.43, 0, 1.143, 72, 13.684)
see('bronze', 87, 27.55, -4.316, 1.711, 17.51, 0, 2.431, 63, 19.173)
see('victoria', 87, 51.52, 2.37, 1.748, 18.39, 0, 4.21, 51, 20.846)
see('forecourt', 89, -10.993, -25.213, 1.739, 17.37, -3.432, 3.168, 66, 10.2)
see('fruit', 89, 16.283, -4.783, 1.738, 5.913, -7.163, 1.631, 58, 8.271)
see('coffee', 89, 38.37, 8, 1.711, 45.62, 11, 2.157, 61)
see('evening', 89, 1.31, 24, 1.62, 19.842, 14.218, 2.871, 57, 19.716)
see('clock', 89, 21.14, 17.182, 1.713, 17.441, 0, 2.871, 55, 12.682)
see('lantern', 89, 23.516, 1.163, 1.682, 29.913, 11.813, 1.96, 59, 21.163)
see('basin', 2, 27.5, 44.32, 1.713, -1.12, 1.86, 3.2, 64, 10.36)
see('arcade', 50, 11.23, 36.61, 1.74, -6.7, 0, 5.31, 64, 16.716)
see('inside', 50, 1.23, 13.61, 1.74, -9, 0, 4.31, 64, 12.534)
see('market', 50, 24.313, -30.73, 1.771, 9, -14, 3.27, 63, 20.225)
see('limes', 90, 15.414, 31.562, 1.71, 17, 0, 4.632, 62, 12.865)
see('glass', 86, 33.625, -23.672, 1.73, 18, 2, 3.27, 69)
see('peak', 129, 16.316, 48.513, 1.702, -7.31, 1.124, 11.9, 63, 15.326)
see('stars', 129, -21, 19, 1.713, -7.31, 1.124, 6.411, 64, 20.868)
see('pasture', 145, -28, 39.282, 1.721, 12, -18, 4.627)
see('prom', 23, 27.3, 43.72, 1.727, -5, -18, 4.426)
see('mill', 24, 36.67, 54, 1.72, -7.31, 26, 7.68)
see('yard', 15, -25.441, 21.449, 1.72, 8.517, -12, 3.613)
see('engine', 31, -46.23, 4, 1.708, 1.97, -3, 4.824)
see('city', 89, 103, 144, 120, -95, -382, 41.53, 63, 14.44)
writeFileSync(process.argv[3] || 'qa/plots.json', JSON.stringify({ views }, null, 1))
