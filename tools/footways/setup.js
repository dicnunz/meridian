import { makePlaces } from '../../src/borough/gardens/place.js'
import { pave } from '../../src/borough/gardens/plate.js'
import { makeGarden } from '../../src/borough/gardens/grove.js'
import { surveyImage } from '../encode.js'
// Build a physical copy of every slab and obstacle, in the same order
// as they are registered in placeCity. No GPU is needed to walk it.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { serialize, deserialize } from 'node:v8'
import { setHeightMap } from '../../src/land.js'
import { bell } from '../../src/bell/survey.js'
import { districts, tiles, registerGround } from '../../src/borough/feet.js'
import { streetPlan } from '../../src/borough/streetPlan.js'
import { treeWalk } from '../../src/borough/planting.js'
import { streetKit } from '../../src/borough/easement.js'
import { clearance } from '../../src/borough/space.js'
import { roadworks } from '../../src/borough/works.js'
import { grade, ridge } from '../../src/borough/grade.js'
import { readDeeds } from '../../src/borough/titles.js'
import { signals } from '../../src/borough/semaphore.js'
import { skin } from '../../src/borough/bond.js'
import { approaches } from '../../src/borough/shops/approach.js'
import { shops } from '../../src/borough/shops/decorate.js'
import { assembleSteps } from '../../src/borough/shops/treads.js'
export function pavementCity(file = process.argv[2], cache = null) {
  setHeightMap(file ? readFileSync(file) : surveyImage().rgba)
  const solid = clearance()
  const get = (x, z, h) => districts(bell.x + x, bell.z + z, h ?? grade(x, z))
  let mask
  let layers = [],
    wards,
    steps
  if (cache && existsSync(cache)) {
    const entry = deserialize(readFileSync(cache))
    ;({ layers, wards, steps } = entry)
    mask = pave()
  } else {
    const parts = roadworks(ridge())
    for (const [g, , q] of parts) {
      if (g.userData.civic) mask = g.userData.civic
      if (g.userData.steps)
        layers.push({
          attributes: { position: { array: g.attributes.position.array } },
          index: { array: g.index.array },
          grid: g.userData.steps,
        })
      if (q.kind === 'walls') {
        wards = g.userData.deeds
        steps = g.userData.stairs
      }
    }
    if (cache) writeFileSync(cache, serialize({ layers, wards, steps }))
  }
  const { stock, blocks } = readDeeds(wards)
  for (let g of layers) registerGround(tiles(g, g.grid))
  const parks = makeGarden(mask, (x, z, h) => get(x, z, h ?? grade(x, z) - 0.524), solid)
  const plan = streetPlan(get, solid, signals())
  parks.lamps(plan)
  for (let b of blocks) skin(b)
  for (let b of stock) b.solid = solid.prism(b.ring, b.low - 0.483, b.top)
  const work = shops(stock)
  const doors = approaches(stock, undefined, undefined, steps)
  registerGround(doors.index.surface)
  const front = assembleSteps(doors.records, solid)
  const trees = treeWalk(get, solid, plan)
  const kit = streetKit(get, solid, null, trees)
  parks.equip(kit, trees, null)
  const places = makePlaces(parks, kit, null)
  return { solid, get, doors, front, kit, stock, trees, work, plan, parks, places }
}
