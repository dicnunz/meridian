import { evening } from '../nocturne/air.js'
import { prepareStreets, cityScreen } from './occlusion.js'
import { installPaintings } from './signshop/wall.js'
import { installElevations } from './upstairs/view.js'
import { registerSurvey } from './guides/paper.js'
import { layTable } from './gardens/picnic.js'
import { surveyRoofs } from './gardens/umbrellas.js'
import { makePlaces } from './gardens/place.js'
import { installParks } from './gardens/install.js'
import { plantBeds } from './gardens/beds.js'
import { makeGarden } from './gardens/grove.js'
import { grade } from './grade.js'
import { carDistrict } from './driving.js'
import { installFootways } from './footways/population.js'
import { stopPins } from './lakeside/waybill.js'
import { overhead, electric } from './lakeside/service.js'
import { trading } from './stores/visit.js'
import { guildRooms } from './suites/install.js'
import { directoryOfHouses } from './suites/census.js'
import { openBusinesses } from './stores/open.js'
import { fitShops } from './shops/dress.js'
import { windowSurvey } from './mirrors.js'
import { fitDawn } from './dawn/install.js'
import { installUtility, pots } from './roofKit.js'
import { transition } from '../bell/veil.js'
import { canopyModel } from './exchange.js'
import { shadowPlate } from './shadowPlate.js'
import { FrontSide, DataTexture, RGFormat, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { side as plateSize } from './gardens/plate.js'
import { readDeeds } from './titles.js'
import { skin } from './bond.js'
import { streets } from './space.js'
import { streetside, receiveExposure } from './enclosure.js'
import { elevationSurface, elevationVertex, exchangeSurface } from './clay.js'
import { publicPlaces } from './cornershop.js'
import { installStreetKit } from './furnish.js'
import { plantStands, avenueTrees } from './avenueTrees.js'
import { roadside } from './roadside.js'
import { U, uni, mesh, cascadeCache, shader, renderer } from '../render.js'
import { shadowBounds } from '../cluster.js'
import { bell } from '../bell/survey.js'
import { districts, registerGround, tiles } from './feet.js'
import { drawCells } from './matrix.js'
import { roadVertex, roadSurface } from './bitumen.js'

const { min } = Math
// Layer zero also covers the rear-view and reflected cameras. Shadow
// layers select a separate set of cells in the same draw buffers.
export function localMesh(g, material, tag) {
  const { reach, quick = reach, kind, order = 0, cast = false, offset = 1, skip = 0 } = tag
  const o = mesh(g, material, order)
  o.position.set(bell.x, 0, bell.z)
  o.userData.kind = 'borough-' + kind
  if (cast) o.userData.fixedShade = 'local'
  if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
  const sections = drawCells(g, offset)
  let view = null,
    far = reach
  if (!g.boundingSphere) g.computeBoundingSphere()
  const { center, radius } = g.boundingSphere
  const r = radius + offset
  o.userData.bays = (eye, fast, planes, sphere) => {
    view = planes
    far = fast ? quick : reach
    const x = bell.x + center.x - eye.x,
      z = bell.z + center.z - eye.z
    const y = center.y - eye.y
    o.layers.mask = 0
    const d = x * x + y * y + z * z
    if (far > 0 && d < (r + far) ** 2 * 1.063) {
      sphere.center.set(x * 0.996, y + (x * x) / 30000, z)
      sphere.radius = r * 1.038
      if (planes.intersectsSphere(sphere)) o.layers.enable(0)
    }
    if (cast && d < (r + 249) ** 2) {
      if (fast) o.layers.enable(3)
      else {
        o.layers.enable(1)
        if (U.hasDetail.value) o.layers.enable(2)
      }
    }
  }
  o.onBeforeRender = () => {
    const casting = U.casting.value
    const volume = casting
      ? !U.fast.value && !U.detailCast.value
        ? cascadeCache.bounds
        : shadowBounds(U.sun.value, U.lightGrid.value, U.detailCast.value, U.fast.value)
      : view
    if (volume) sections.select(U.eye.value, volume, casting ? min(far, 252) : far, skip, cityScreen(U))
  }
  return o
}
export async function placeCity(parts, yieldToPage) {
  await yieldToPage('Building Bellwether')
  const ground = parts.find(([g]) => g.userData.civic)?.[0]
  const mask = ground?.userData.civic
  if (!mask) throw Error('Missing civic ground plan')
  const paths = new DataTexture(mask, plateSize, plateSize, RGFormat)
  paths.magFilter = LinearFilter
  paths.minFilter = LinearMipmapLinearFilter
  paths.generateMipmaps = true
  paths.anisotropy = 2
  paths.needsUpdate = true
  uni('parkGround', paths)
  delete ground.userData.civic
  const asphalt = shader(roadVertex, roadSurface)
  for (let [g, , t] of parts) if (t.surface === 'street') localMesh(g, asphalt, t)
  const plots = makeGarden(
    mask,
    (x, z, h) => districts(bell.x + x, bell.z + z, h ?? grade(x, z) - 0.524),
    streets,
  )
  const signs = roadside(plots)
  await yieldToPage()
  const plate = shadowPlate(renderer, U)
  uni('guildWindow', 0)
  uni('cityOcclusion', true)
  const brick = shader(elevationVertex, elevationSurface, {
    side: FrontSide,
    mask: 'void main(){gl_FragColor=vec4(.0);}',
  })
  let collection, mirrors
  const roofTrees = []
  for (let [g, , t] of parts)
    if (t.surface === 'town') {
      if (t.kind === 'walls') plate.add(g)
      localMesh(g, brick, t)
      if (t.kind === 'walls') {
        const { deeds, horizon, illumination } = g.userData
        collection = readDeeds(deeds)
        collection.stairs = g.userData.stairs
        delete g.userData.stairs
        for (let block of collection.blocks) skin(block)
        prepareStreets(collection.stock)
        for (let b of collection.stock) b.solid = streets.prism(b.ring, b.low - 0.483, b.top)
        // Heights came from the same footprint set in the worker.
        receiveExposure(collection.stock, illumination)
        streetside(collection.stock, horizon, signs.field)
        mirrors = g.userData.mirrors
        delete g.userData.mirrors
        delete g.userData.horizon
        delete g.userData.illumination
        installPaintings(collection.stock)
        installElevations(g.userData.elevations, signs.paint)
        delete g.userData.elevations
        installUtility(g.userData.utilities, signs.paint, signs.field)
        pots(g.userData.utilities.garden, roofTrees)
        roofTrees.push(...g.userData.groves)
        delete g.userData.groves
        delete g.userData.utilities
        delete g.userData.deeds
      }
    }
  const trainGlass = canopyModel()
  plate.add(trainGlass)
  const outline = mesh(trainGlass, shader(elevationVertex, exchangeSurface, { side: FrontSide }), 0.035)
  outline.position.set(bell.x, 0, bell.z)
  outline.userData.kind = 'hall-silhouette'
  outline.userData.bays = (eye, fast, planes, sphere) => {
    const x = bell.x - eye.x,
      z = bell.z - eye.z,
      y = bell.top - eye.y
    const r = x * x + y * y + z * z
    outline.layers.mask = 0
    if (r < transition(fast)[0] ** 2 || r > (fast ? 7350 : 15358) ** 2) return
    sphere.center.set(14948 * Math.sin(x / 15000), y + 13 + 29896 * Math.sin(x / 30000) ** 2, z)
    sphere.radius = 61.32
    if (planes.intersectsSphere(sphere)) outline.layers.enable(0)
  }
  await yieldToPage()
  const market = fitShops(collection, signs)
  const stores = openBusinesses(market)
  trading().rooms = directoryOfHouses(collection.stock, trading().directory)
  const suiteStep = guildRooms(trading())
  const wires = overhead(signs)
  const lineStep = electric(signs, wires, parts)
  await yieldToPage()
  const cover = avenueTrees(signs)
  const kit = installStreetKit(signs, cover, plots)
  cover.trees.push(...roofTrees)
  const works = makePlaces(plots, kit, signs.field)
  const dry = surveyRoofs(works, uni, U)
  await yieldToPage('Planting the public gardens')
  const parkStep = await installParks(works, signs, yieldToPage)
  const overTown = evening()
  await yieldToPage('Opening the streets')
  publicPlaces(kit)
  registerSurvey(collection.stock, plots, trading(), works.fairfield, stopPins)
  installFootways(signs.field.data, trading().directory, stopPins, carDistrict().walkers, works)
  await yieldToPage()
  const daybreak = fitDawn(collection, signs, cover)
  await yieldToPage()
  windowSurvey(uni, mirrors, cover.trees)
  plantStands(cover.trees)
  plantBeds(plots, signs)
  return function cityStep(p, clock, fast, settings) {
    dry(p)
    parkStep(p, clock)
    overTown(p, clock, settings)
    U.cloth.value = layTable(p, clock, settings.hour)
    U.marketHour.value = settings.hour
    stores(p, clock, fast)
    daybreak(p, clock, settings)
    suiteStep(p, clock, fast, settings)
    lineStep(p, clock, fast, settings)
    signs.step(p, clock)
    plate.update()
  }
}
