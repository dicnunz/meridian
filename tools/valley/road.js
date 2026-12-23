// The active landscape and the cooked road network use this same
// survey. Drive the tightest manoeuvre at the works and brake on the
// exposed descent from the farm, including the fence beyond the verge.
import assert from 'node:assert/strict'
import { surveyImage } from '../encode.js'
import { streets } from '../../src/roads/state.js'
import { metre } from '../../src/roads/chain.js'
import { setHeightMap, floor, wrap } from '../../src/land.js'
import { shoreline as E } from '../../src/works/bounds.js'
import { pumpBlocks } from '../../src/works/yardstick.js'
import { roadsideBarrier } from '../../src/fences.js'
import { throttle, advanceGround } from '../../src/motors/contact.js'
import { chassis } from '../../src/powertrain.js'
import { readFileSync } from 'node:fs'
const { abs, sin, cos, PI, hypot, min, max, round, atan } = Math
const f = (n) => +n.toFixed(3)
const at = (x, z, heading, model) => ({
  x: x + E.x,
  z: z + E.z,
  heading,
  yaw: heading,
  v: 0,
  model,
  now: 0,
  trip: 0,
})
const blocked = (x, y, z, r) => pumpBlocks(x, y, z, r, true) || roadsideBarrier(x, y, z, r, true)
export function run(p, steps, hz = 60, block = blocked) {
  const list = [],
    events = [],
    dt = 1 / hz
  let slip = 0,
    grade = 0,
    bounce = 0,
    stuck = 0,
    peak = 0
  let previous = null
  let step = 0
  for (let [ticks, keys = ''] of steps) {
    for (let j = 0; j < ticks; j++) {
      p.now += dt
      p.y = floor(p.x, p.z) + 1.51 + chassis[p.model][5]
      const w = throttle(
        p,
        dt,
        +keys.includes('w') - keys.includes('s'),
        +keys.includes('d') - keys.includes('a'),
        keys.includes('b'),
        keys.includes('f'),
      )
      const x = p.x,
        z = p.z
      advanceGround(p, dt, block)
      if (p.rub && p.rub !== previous) events.push({ step, ...p.rub })
      previous = p.rub
      peak = max(peak, abs(p.v))
      grade = max(grade, abs(w.grade))
      slip = max(slip, abs(w.slipRear))
      bounce = max(bounce, abs(w.heaveLoad))
      const d = hypot(wrap(p.x - x), p.z - z),
        speed = hypot(p.vx, p.vz)
      if (speed > 2 && d < dt * speed * 0.34) stuck++
      assert(Number.isFinite(p.x + p.z + p.v + w.lean + w.bodyPitch + w.heaveLoad))
      step++
    }
    list.push([p.x - E.x, p.z - E.z, p.heading, p.v, p.trip, p.dynamics?.rough || 0].map(f))
  }
  return {
    list,
    events,
    meta: { grade: f(grade), peak: f(peak), slip: f(slip), bounce: f(bounce), stuck, hits: events.length },
  }
}
export const coupe = () => at(-3.859, 30.14, PI + 0.0225, 5)
export const lorry = () => at(-9.811, 29.874, -0.0313, 1)
export const hill = (model = 6) => {
  // Set down on the steep, straight leg between the two bends. A
  // no-steering braking test on the old bearing now leaves the road.
  const e = streets().edges.find((e) => e.f.fine)
  const q = metre(e, 1518, -2.09)
  return at(q.x - E.x, q.z - E.z, Math.atan2(-q.dx, q.dz), model)
}
export const bay = [
  [42, 'wa'],
  [60, 'a'],
  [100, 'd'],
  [43, ''],
  [47, 'w'],
]
export const toJunction = [
  ...bay,
  [19, ''],
  [102, 'd'],
  [42, ''],
  [44, 'w'],
  [17, 'd'],
  [72, ''],
  [37, 'w'],
  [65, ''],
  [89, 'b'],
]
export function setup() {
  setHeightMap(process.env.SURVEY ? readFileSync(process.env.SURVEY) : surveyImage().rgba)
}
if (import.meta.main) {
  setup()
  const pass = []
  for (const hz of [30, 48, 60, 72, 90, 100, 120, 144, 180, 240]) {
    const t = run(
      coupe(),
      toJunction.map(([n, k]) => [round((n * hz) / 60), k]),
      hz,
    )
    const [x, z, h, v] = t.list.at(-1)
    assert(!t.meta.hits && !t.meta.stuck)
    assert(abs(x + 63) < 2.4 && abs(z - 78) < 1 && abs(h - 4.567) < 0.03 && abs(v) < 0.1)
    pass.push([hz, x, z, h, v])
  }
  console.table(pass)
  for (const [p, steps] of [
    [
      hill(),
      [
        [74, 'w'],
        [120, 'b'],
      ],
    ],
    [
      hill(),
      [
        [180, 'w'],
        [120, 'b'],
        [120, 'b'],
        [90, 'b'],
      ],
    ],
    [
      hill(5),
      [
        [180, 'w'],
        [120, 'b'],
        [120, 'b'],
        [160, 'b'],
      ],
    ],
    [
      hill(0),
      [
        [180, 'w'],
        [120, 'b'],
        [120, 'b'],
        [90, 'b'],
      ],
    ],
  ]) {
    const r = run(p, steps)
    console.log(p.model, r.list, r.meta)
    assert(abs(p.v) < 0.09 && r.meta.stuck < 5)
    assert(r.meta.peak > 10 && r.meta.bounce < 0.084)
    if (steps.length === 2) assert.equal(r.meta.hits, 0)
  }
}
