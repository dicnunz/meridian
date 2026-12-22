// Compare geographic clustering and sight lines over the entire
// settlement. Uses precisely the same survey and ground lookup as play.
import fs from 'node:fs'
import { X, Z, C, urban, blocksOf, raw, ground, shift, wrap, setHeightMap } from '../../src/land.js'
import { hamlet } from '../../src/mill/plan.js'
import { parcels } from '../../src/parcels.js'
const { round, floor, abs, min, sin, cos, atan2, hypot, PI } = Math
const fmt = (x) => Number(x.toFixed(3))
const total = (a) => a.reduce((s, v) => s + v, 0)
const mean = (a) => total(a) / a.length
const summary = (a) => {
  if (!a.length) return null
  a = [...a].sort((a, b) => a - b)
  const q = (f) => fmt(a[floor((a.length - 1) * f)])
  return [q(0), q(0.1), q(0.5), q(0.9), q(1), fmt(mean(a))]
}
const next = (a, b) => hypot(wrap(a.x - b.x), a.z - b.z)
const offset = (a, b) => Math.atan2(sin(a - b), cos(a - b))
const point = (axis, lane, u) => (axis ? { x: lane * X + shift(u), z: u } : { x: u, z: lane * Z })
function survey(axis) {
  let distance = 0,
    turn = 0,
    water = 0,
    plain = 0,
    busy = 0,
    grades = [],
    runs = [],
    switches = 0
  const step = 20
  const span = axis ? 100000 : C
  for (let lane = -32 + !axis; lane < 32; lane++) {
    let line = point(axis, lane, -span / 2)
    let prev = raw(line.x, line.z)
    let bearing = null,
      start = 0,
      depth = 0
    for (let f = -span / 2 + step; f < span / 2; f += step) {
      const q = point(axis, lane, f),
        h = raw(q.x, q.z)
      const yaw = atan2(wrap(q.x - line.x), q.z - line.z)
      const dr = next(q, line),
        a = abs(offset(yaw, bearing))
      distance += dr
      if (bearing != null) {
        turn += a
        if ((a * 180) / PI < 0.45) plain += dr
        if ((a * 180) / PI > 7) busy += dr
        if (abs(offset(yaw, start)) > 0.1) {
          runs.push(depth)
          depth = 0
          start = yaw
        }
      }
      if (h < 3) water += dr
      if (h >= 3 !== prev >= 3) switches++
      if (h > 3 || prev > 3) grades.push(abs(h - prev) / dr)
      depth += dr
      line = q
      prev = h
      bearing = yaw
    }
    runs.push(depth)
  }
  return {
    km: round(distance / 1e3),
    kmWater: round(water / 1e3),
    coasts: switches,
    turnPerKm: fmt((((turn * 180) / PI) * 1000) / distance),
    straight: fmt(plain / distance),
    sharp: fmt(busy / distance),
    grades: summary(grades),
    runs: summary(runs),
  }
}
function hubs() {
  let land = 0,
    towns = [],
    mills = [],
    farms = 0,
    buildings = 0
  for (let i = -32; i < 32; i++)
    for (let j = -31; j <= 31; j++) {
      const z = j * Z,
        x = i * X + shift(z),
        h = ground(x, z)
      const q = { x, z, i, j, h }
      if (h > 3) land++
      if (urban(i, j)) {
        const b = blocksOf(i, j)
        buildings += b.length
        towns.push({ ...q, blocks: b.length })
      }
      if (hamlet(i, j)) mills.push(q)
    }
  const p = parcels()
  for (let i = 3; i < p.length; i += 4) if (p[i]) farms++
  const sizes = [],
    nearest = []
  let single = 0
  for (let a of towns) {
    const d = towns.filter((b) => a !== b).map((b) => next(a, b))
    const count = d.filter((r) => r < 4200).length
    sizes.push(count)
    nearest.push(min(...d))
    if (!count) single++
  }
  return {
    land,
    towns: towns.length,
    walkups: buildings,
    farms,
    mills: mills.length,
    single,
    kms: summary(nearest.map((x) => x / 1e3)),
    clusters: summary(sizes),
    blocks: summary(towns.map((a) => a.blocks)),
  }
}
const started = performance.now()
setHeightMap(fs.readFileSync(process.env.SURVEY || '/tmp/heights'))
const data = { hubs: hubs(), long: survey(1), circumference: survey(0) }
data.ms = round(performance.now() - started)
console.log(data)
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(data, null, 1))
