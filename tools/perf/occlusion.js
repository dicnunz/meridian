// Independently trace sight lines through the walls the renderer actually
// draws. Checking only the rectangular projection can miss a door, a corner
// of a setback, an inner courtyard or the back of a one-sided facade.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, Ray, Frustum } from 'three'
import { R, setHeightMap } from '../../src/land.js'
import { bell } from '../../src/bell/survey.js'
import { readDeeds } from '../../src/borough/titles.js'
import { cityShell } from '../../src/borough/builders.js'
import { grade } from '../../src/borough/grade.js'
import { drawCells } from '../../src/borough/matrix.js'
import { streetsideScreen, prepareStreets, cityScreen } from '../../src/borough/occlusion.js'

const { atan2, abs, cos, min, max, sin, PI, floor } = Math
setHeightMap(readFileSync(process.argv[2]))
const parts = cityShell(),
  wall = parts[0][0]
const { stock } = readDeeds(wall.userData.deeds)
const screen = streetsideScreen(stock)
const eye = new Vector3()
const camera = {
  casting: { value: false },
  mirroring: { value: false },
  openShop: { value: { w: 0 } },
  eye: { value: eye },
  cityOcclusion: { value: true },
}
prepareStreets(stock)
eye.set(bell.x, bell.top + 1.72, bell.z)
assert(cityScreen(camera))
for (const key of ['casting', 'mirroring', 'openShop', 'cityOcclusion']) {
  const old = camera[key].value
  camera[key].value = key === 'openShop' ? { w: 2 } : !old
  assert(!cityScreen(camera))
  camera[key].value = old
}
assert(!screen.rebuild(new Vector3(0, 0, 0)))
assert(!screen.rebuild(new Vector3(bell.x, 14500, bell.z)))

const triangles = wall.index.array,
  pos = wall.attributes.position,
  plot = wall.attributes.paint
const ray = new Ray(),
  hit = new Vector3(),
  corner = new Vector3()
const levels = 512
const bin = (p) => floor((atan2(p.x, p.z) / (2 * PI) + 1) * levels) % levels
function project(p, id) {
  const a = (bell.x + pos.getX(id) - eye.x) / R,
    r = R - pos.getY(id)
  return p.set(r * sin(a), R - eye.y - r * cos(a), bell.z + pos.getZ(id) - eye.z)
}

const inventory = Array.from({ length: levels }, () => [])
function populate() {
  for (const k of inventory) k.length = 0
  const px = eye.x - bell.x,
    pz = eye.z - bell.z
  const normal = new Vector3(),
    u = new Vector3(),
    v = new Vector3()
  const points = []
  for (let i = 0; i < triangles.length; i += 3) {
    const ia = triangles[i],
      ib = triangles[i + 1],
      ic = triangles[i + 2]
    if (abs(pos.getX(ia) - px) > 305 || abs(pos.getZ(ia) - pz) > 305 || plot.getW(ia) * 255 > 66.5) continue
    const a = (points[ia] ??= project(new Vector3(), ia)),
      b = (points[ib] ??= project(new Vector3(), ib)),
      c = (points[ic] ??= project(new Vector3(), ic))
    normal.crossVectors(u.subVectors(b, a), v.subVectors(c, a))
    if (normal.dot(a) >= 0) continue
    let s = bin(a),
      t = bin(b),
      l = bin(c)
    if (max(s, t, l) - min(s, t, l) > levels / 2) {
      if (s < levels / 2) s += levels
      if (t < levels / 2) t += levels
      if (l < levels / 2) l += levels
    }
    const triangle = [a, b, c]
    const end = max(s, t, l)
    for (let j = min(s, t, l); j <= end; j++) inventory[j % levels].push(triangle)
  }
}
let rays = 0
function trace(x, y, z) {
  const direction = ray.direction.set(x, y, z)
  ++rays
  for (const [a, b, c] of inventory[bin(direction)]) {
    if (ray.intersectTriangle(a, b, c, true, hit) && hit.lengthSq() < direction.lengthSq()) return true
  }
  throw Error('Hole in projected cover ' + JSON.stringify({ eye, direction, rays }))
}
// Regression at the centre jamb of 270529. The old single chord
// above three separate panels left this ray pointing into open sky.
eye.set(-18596.853161515384, 44.924, 8676.213187979449)
populate()
trace(5.405486098198447, 20.441316043699633, -62.15172679488014)
const volume = new Frustum()
for (const p of volume.planes) p.constant = 5000
// Keep each half extent paired with its corresponding sorted index range.
for (const [g] of parts) {
  const { plat, extent } = g.userData
  const position = g.attributes.position.array,
    indices = g.index.array
  for (let i = 0; i < plat.length; i += 6) {
    for (let j = plat[i + 4]; j < plat[i + 5]; j++) {
      for (let k = 0; k < 3; k++)
        assert(abs(position[indices[j] * 3 + k] - plat[i + k]) <= extent[i / 2 + k] + 0.001)
    }
  }
}
const meshes = parts.map(([g, , t]) => [drawCells(g), t.kind])
let seed = 0x4af872b7
const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const steps = +(process.argv[3] || 28)
let boxes = 0,
  rejected = 0,
  views = 0,
  baseline = 0,
  clipped = 0
const inspect = {
  hidden(x, y, z, w, h, d) {
    boxes++
    if (!screen.hidden(x, y, z, w, h, d)) return false
    rejected++
    if (roll() < 0.127) {
      trace(x, y, z)
      for (const j of [-1, 1])
        for (const k of [-1, 1]) for (const l of [-1, 1]) trace(x + w * j, y + h * k, z + d * l)
    }
    return true
  },
}
const where = (i) => {
  const b = stock[floor(roll() * stock.length)],
    f = b.facade
  const step = 1.7 + roll() * 9.3
  const x = f.mid[0] + f.out[0] * step,
    z = f.mid[1] + f.out[1] * step
  const y = grade(x, z) + (i % 11 === 0 ? 18.514 : i % 9 === 0 ? 4.921 : 1.674)
  eye.set(bell.x + x, y, bell.z + z)
}
for (let i = 0; i < steps; i++) {
  where(i)
  if (!screen.rebuild(eye)) continue
  assert(screen.rebuild(eye))
  populate()
  views++
  for (const [cells] of meshes) {
    const n = cells.select(eye, volume)
    const k = cells.select(eye, volume, 1e9, 0, inspect)
    assert(k <= n)
    assert.equal(k, cells.select(eye, volume, 1e9, 0, screen))
    assert.equal(n, cells.select(eye, volume))
    baseline += n / 3
    clipped += k / 3
  }
  // Also cover small traffic bodies and volumes at all four overlaps.
  for (let j = 0; j < 4000; j++) {
    const a = (j % 2 ? roll() * 2 : (j % 4 === 0 ? 0.25 : 0.75) + floor(roll() * 2)) * PI,
      r = 5 + roll() * 1800
    const radius = 0.1 + roll() ** 2 * 11
    const u = corner.set(r * sin(a), -4 + roll() * 36 + (r ** 2 / (2 * R)) * sin(a) ** 2, r * cos(a))
    inspect.hidden(u.x, u.y, u.z, radius, radius, radius)
  }
}
let ms = []
for (let i = 0; i < 1024; i++) {
  where(i)
  const start = performance.now()
  screen.rebuild(eye)
  ms.push(performance.now() - start)
}
ms.sort((a, b) => a - b)
console.log({
  views,
  boxes,
  rejected,
  rays,
  baseline,
  clipped,
  fraction: clipped / baseline,
  surveyMs: [ms[512], ms[973]],
})
assert(views > steps * 0.9 && rays > 100 * steps)
assert(clipped < baseline * 0.95)
