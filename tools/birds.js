import { flock, circuit } from '../src/flock.js'
import { birdGeometry } from '../src/plumage.js'
import { piers, setHeightMap } from '../src/land.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
let count = 0,
  parts = 0,
  steps = 0,
  speed = 0
for (let type = 0; type < 3; type++)
  for (let near = 0; near < 2; near++) {
    const g = birdGeometry(type, near)
    for (let k of ['position', 'normal', 'tint']) {
      for (let n of g.attributes[k].array) assert(Number.isFinite(n))
    }
    for (let j of g.index.array) assert(j >= 0 && j < g.attributes.position.count)
    count += g.index.count / 3
    parts++
  }
for (let w of [-0.09, 0.1, 0.19])
  for (let i = -820; i < 995; i++) {
    const a = circuit(i, 8.4, 318, -31191, 151, w, 268, 2.6)
    const b = circuit(i + 0.001, 8.4, 318, -31191, 151, w, 268, 2.6)
    const d = b.slice(0, 3).map((v, j) => v - a[j])
    const chord = Math.hypot(...d)
    const yaw = a[3],
      pitch = a[4]
    const agreement =
      (Math.cos(pitch) * (Math.sin(yaw) * d[0] + Math.cos(yaw) * d[2]) + Math.sin(pitch) * d[1]) / chord
    assert(agreement > 0.9999999)
  }
for (let [index, dock] of piers.entries())
  for (let hz of [15, 30, 60, 120, 240]) {
    const update = flock()
    const place = (forward, right) => ({
      x: dock.x + dock.u * forward - dock.v * right,
      z: dock.z + dock.v * forward + dock.u * right,
      y: 2.768,
      mode: 'walk',
    })
    const perch = place(12, 2.46)
    let first, last
    for (let j = 0; j <= hz * 29; j++) {
      const t = j / hz
      let p = t < 0.2 || t > 10 ? place(18, 0) : place(12, 1.76)
      if (hz === 15 && t > 10 && t < 18) p = place(12, 1.76)
      const local = []
      update(
        p,
        t,
        false,
        (type, x, y, z, heading, pitch, roll, scale, open, phase, power, look, peck = 0) => {
          const values = [type, x, y, z, heading, pitch, roll, scale, open, phase, power, look, peck]
          assert(values.every(Number.isFinite))
          assert(open >= 0 && open <= 1)
          assert(power >= 0 && power <= 1)
          if (type === 0 && Math.abs(scale - 1.07) < 0.125) local.push([x, y, z, open, scale])
        },
      )
      const target = local.find((bird) =>
        first ? bird[4] === first[4] : Math.hypot(bird[0] - perch.x, bird[2] - perch.z) < 0.01,
      )
      assert(target)
      if (!first) first = target
      if (last) {
        const dist = Math.hypot(...last.slice(0, 3).map((v, i) => target[i] - v))
        speed = Math.max(speed, dist * hz)
        assert(dist * hz < 13)
      }
      if (t > 0.69 && t < 11.4) assert(target[3] > 0.99)
      last = target
      steps++
    }
    assert.deepEqual(first, last)
  }
console.log({ parts, triangles: count, steps, peakSpeed: speed })
