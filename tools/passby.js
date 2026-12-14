// Use the same positions, repeat seeds and camera as the tour recording.
import fs from 'node:fs'
import { setHeightMap } from '../src/land.js'
const p = { model: 6 }
import { traffic } from '../src/traffic.js'
import { compose, span, scenes } from '../src/tour.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const samples = {}
for (let i of [0, 1, 2, 3, 7, 8, 11, 13, 14, 15]) {
  const curves = {}
  for (let j = 0; j < span * 30; j++) {
    let t = i * span + j / 30
    compose(t, {}, p)
    traffic(
      p,
      t + 4,
      (car, axis, dir, a, b, dist) => {
        const pan =
          ((car.x - p.x) * Math.cos(p.yaw) + (car.z - p.z) * Math.sin(p.yaw)) / Math.max(0.0001, dist)
        const key = car.seed
        const tip = (curves[key] ??= [])
        tip.push([j, dist, pan, car.speed])
      },
      112,
    )
  }
  samples[i] = Object.entries(curves).filter(
    ([_, list]) => list.length > 4 && Math.min(...list.map((l) => l[1])) < 60,
  )
  console.log(
    i,
    scenes[i],
    samples[i].map(([k, l]) => {
      const [t, d, pan, speed] = l.reduce((a, b) => (a[1] < b[1] ? a : b))
      return [k, Math.round(d), Math.round(speed), (t / 30).toFixed(2)]
    }),
  )
}
fs.writeFileSync(process.argv[3] || 'qa/curves.json', JSON.stringify(samples))
