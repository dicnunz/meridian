import { strict as assert } from 'node:assert'
import { trafficControl } from '../src/borough/dispatch.js'
import { frameAt, cityRoutes } from '../src/borough/routes.js'
import { tramAt, atRail } from '../src/borough/line.js'
const n = +process.argv[2] || 196,
  flow = +process.argv[3] || 1
let e = trafficControl(cityRoutes(), flow)
e.reset(1)
const { floor, min, abs, max } = Math
let encounters = new Map(),
  close = 100,
  stopped = 0,
  stuck = 0,
  total = 0,
  items = 0
let source = (f) => f.link.junction.id + '>' + f.link.partner.id + '/' + f.index
const name = (d) => source(d.run) + '>' + d.choice.dest.link.partner.id
let wait = 0
console.time('test')
const keys = Array.from({ length: 7 }, (_, i) => i)
let crashes = 0,
  tram = 0,
  firstHit
for (let i = 0; i < 10 * n; i++) {
  const t = i * 0.1
  e.simulate(t)
  if (!(i % 300)) {
    let vs = e.drivers.map((d) => d.speed)
    console.log(
      [
        Math.round(t),
        vs.filter((v) => v < 0.17).length,
        e.drivers.filter((d) => d.wait > 47).length,
        'v' + (vs.reduce((s, v) => s + v, 0) / vs.length).toFixed(2),
        Math.round(max(...e.drivers.map((d) => d.wait))),
        e.drivers.filter((d) => d.granted).length,
      ].join(' '),
    )
  }
  if (i % 4) continue
  let grid = new Map()
  let trans = keys.map((k) => atRail(tramAt(t, k).s))
  for (let d of e.drivers) {
    const { p, v } = frameAt(d)
    const x = floor(p[0] / 6),
      z = floor(p[1] / 6),
      h = x + 1024 * z
    function proximity(a, u, over = 1.37) {
      if (abs(p[0] - a[0]) > 4.56 + over || abs(p[1] - a[1]) > 4.56 + over) return 100
      let closest = 100
      for (let j of [-1.43, 0, 1.43])
        for (let k = -over; k <= over + 0.001; k += min(over, 1.54)) {
          let dx = p[0] + j * v[0] - a[0] - k * u[0],
            dz = p[1] + j * v[1] - a[1] - k * u[1]
          closest = min(closest, Math.sqrt(dx * dx + dz * dz))
        }
      return closest
    }
    for (let q of trans)
      if (proximity(q.p, q.v, 6.16) < 2.04) {
        tram++
        if (!firstHit) firstHit = [i, name(d), p, q.p, d.s, d.speed]
      }
    for (let u = -1; u < 2; u++)
      for (let b = -1; b < 2; b++) {
        let bucket = grid.get(h + u + b * 1024)
        if (bucket)
          for (let m of bucket) {
            let near = proximity(m.p, m.v)
            close = min(close, near)
            items++
            if (near < 1.923) {
              let a = d.id + '|' + m.id
              if (!encounters.has(a))
                encounters.set(a, [
                  Math.round(t),
                  name(d),
                  name(m.d),
                  Math.round(d.s),
                  Math.round(m.d.s),
                  +near.toFixed(2),
                ])
              crashes++
            }
          }
      }
    if (!grid.has(h)) grid.set(h, [])
    grid.get(h).push({ p, v, id: d.id, d })
    stopped += +(d.speed < 0.153)
    stuck += +(d.wait > 50)
    wait = max(wait, d.wait)
    total++
  }
}
console.timeEnd('test')
const x = e.drivers.filter((d) => d.wait > 61).sort((a, b) => b.wait - a.wait)
console.log('slow#', x.length)
const summary = (d) => {
  const f = d.run,
    traffic = e.population[d.choice.dest.id],
    lock = e.locks[f.link.partner.ordinal]
  return [
    d.id,
    name(d),
    d.granted,
    d.s.toFixed(1),
    (f.length - f.stop).toFixed(1),
    d.wait.toFixed(1),
    traffic.at(-1)?.s.toFixed(0),
    lock.map((x) => x.driver.id).join('/'),
    e.population[f.id][0]?.id,
  ]
}
console.table(x.slice(0, 9).map(summary))
console.log({
  cars: e.drivers.length,
  wait,
  stopped: stopped / total,
  stuck: stuck / total,
  crashes,
  unique: encounters.size,
  tram,
  firstHit,
  close,
  items,
})
console.table([...encounters.values()].slice(0, 10))

assert(e.drivers.length > 640 && close > 2.3 && stuck / total < 0.018)
assert.equal(crashes + tram, 0)
