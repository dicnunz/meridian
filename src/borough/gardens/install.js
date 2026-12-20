import { gatherIn } from '../guides/gardens.js'
import { playFetch } from '../../hounds/join.js'
import { naturalists } from './macro.js'
import { butterflies } from './papillon.js'
import { lilyDraw } from './rainLily.js'
import { flowerDraw } from './stocking.js'
import { houseDraw } from './conservatory.js'
import { planterDraw } from './botanic.js'
import { sitIn } from './invite.js'
import { summerPlayers } from './musicians.js'
import { pavilionsDraw } from './bandstand.js'
import { backlineDraw } from './stage.js'
import { inviteToPlay } from './warwick.js'
import { chessHall } from './chessHall.js'
import { fixtures } from './shootout.js'
import { lastEleven, onField } from './lastEleven.js'
import { pitchWorks } from './chalk.js'
import { townBills } from './bill.js'
import { courtsInPlay } from './grass.js'
import { opticsAt } from './relay.js'
import { rotundaDraw } from './rotunda.js'
import { dome } from './skylight.js'
import { sights } from './glass.js'
import { planetMuseum } from './planetWalk.js'
import { sailHere } from './helmsman.js'
import { sailingClub } from './launch.js'
import { installClub } from './club.js'
import { sculling } from './boatshed.js'
import { windmill } from './smock.js'
import { faraday } from './faraday.js'
import { shaftLocations } from './armature.js'
import { rigging } from './loadmaster.js'
import { gantryDraw, gantryDrive } from './gantry.js'
import { factoryDraw } from './works.js'
import { stockDraw } from './stores.js'
import { garlands } from './wisteria.js'
import { gate } from './victory.js'
import { stair } from './selene.js'
import { raisedGround } from './raised.js'
import { registerGround } from '../feet.js'
import { civicDraw } from './council.js'
import roosts from './roosts.json' with { type: 'json' }
import { installFlocks } from './pigeons.js'
import { setMarket } from './picnic.js'
import { furnishings } from './cafe.js'
import { dinnerTables } from './terrace.js'
import { makeHall } from './overhead.js'
import { asters, preserves, hanging } from './sundries.js'
import { clockTower, hands } from './horloge.js'
import { canopy, kiosk, checkout } from './kiosk.js'
import { realProduce } from './food.js'
import { cisterns } from './springs.js'
import { unit } from '../roadside.js'
import { repeat } from '../repeat.js'
import { shader, uni } from '../../render.js'
import { fountain } from './fountain.js'
import { runningWater, waterCourse, waterLight } from './jets.js'

export async function installParks(plan, signs, yieldToPage) {
  uni('marketHour', 12)
  registerGround(raisedGround(plan))
  cisterns(plan)
  installFlocks(roosts, plan.layout.get)
  const { pieces } = plan
  const draw = (key, build, ranges, material = signs.paint, options = {}, name = key) => {
    return repeat(pieces[key], unit(build, ranges), material, 'square-' + name, options)
  }
  civicDraw(draw, plan, signs, repeat)
  townBills(uni)
  playFetch(plan)
  gatherIn(plan)
  await yieldToPage()
  pavilionsDraw(draw)
  backlineDraw(draw)
  const stageStep = summerPlayers(plan, draw)
  const boardStep = chessHall(plan, draw, signs.paint)
  courtsInPlay(plan, draw, shader, uni)
  const field = onField(plan.pitch)
  fixtures(field)
  inviteToPlay(plan)
  const soccer = lastEleven(plan.pitch, pitchWorks(plan, draw, shader, uni), field)
  draw('victory', gate, [
    [2, 34, 14, 0, 0],
    [1, 108, 54, 67, 32],
    [0, 882, 493, 279, 174],
  ])
  draw('selene', stair, [
    [2, 17, 7, 0, 0],
    [1, 57, 25, 36, 19],
    [0, 421, 272, 187, 81],
  ])
  await yieldToPage()
  const greenGlass = makeHall(draw)
  houseDraw(draw, greenGlass)
  planterDraw(draw)
  flowerDraw(draw, shader)
  lilyDraw(draw, shader)
  await yieldToPage()
  butterflies(draw, shader)
  naturalists(plan)
  garlands(draw)
  await yieldToPage()
  factoryDraw(draw)
  stockDraw(draw)
  gantryDraw(draw)
  windmill(draw)
  faraday(draw)
  await yieldToPage()
  installClub(draw, hands)
  sculling(draw)
  await yieldToPage()
  const museum = planetMuseum(draw, uni, shader)
  dome(draw, museum)
  rotundaDraw(draw)
  sights(draw)
  rigging(plan)
  shaftLocations(plan)
  await yieldToPage()
  furnishings(draw)
  dinnerTables(plan)
  setMarket(plan)
  uni('cloth', -1)
  for (let [key, market] of [
    ['canopy', canopy],
    ['kiosk', kiosk],
  ])
    draw(key, market, [
      [2, 11.47, 4.38, 0, 0],
      [1, 34.46, 15.073, 17.65, 5.874],
      [0, 365, 196, 117, 56],
    ])
  draw('crate', checkout, [
    [2, 5.871, 2.96, 0, 0],
    [1, 17.237, 9.63, 7.54, 3.724],
    [0, 58.17, 31.648, 29.76, 15.14],
  ])
  draw('hanging', hanging, [
    [2, 5.7, 2.11, 0, 0],
    [1, 13.19, 6.6, 5.319, 0],
    [0, 56.2, 23.5, 16.113, 7.4],
  ])
  draw('asters', asters, [
    [2, 6.54, 2.47, 0, 0],
    [1, 14.811, 6.43, 7.167, 0],
    [0, 51.9, 25.65, 24.12, 7.4],
  ])
  draw('cordial', preserves, [
    [2, 3.911, 1.06, 0, 0],
    [1, 8.471, 4.173, 0, 0],
    [0, 21.1, 9.9, 7, 4],
  ])
  await yieldToPage()
  realProduce(plan, signs)
  draw('horloge', clockTower, [
    [2, 22, 8, 0, 0],
    [1, 95, 42, 48, 12],
    [0, 624, 277, 218, 93],
  ])
  draw(
    'hands',
    hands,
    [
      [1, 34, 18, 0, 0],
      [0, 152, 94, 0, 0],
    ],
    signs.paint,
    { scope: [0, 0, 0, 0.756, 0.756, 0.122] },
  )
  draw('flight', fountain, [
    [2, 23, 8, 0, 0],
    [1, 87, 38, 54, 14],
    [0, 610, 338, 233, 84],
  ])
  await yieldToPage()
  const moving = shader(waterCourse, waterLight)
  draw(
    'flight',
    runningWater,
    [
      [2, 23, 9, 0, 0],
      [1, 69, 27, 0, 0],
      [0, 366, 179, 0, 0],
    ],
    moving,
    { pad: 1.51, order: 0.284 },
    'jets',
  )
  await yieldToPage()
  const craneStep = gantryDrive(plan, uni)
  const sailStep = sailingClub(plan, draw)
  sailHere(plan)
  opticsAt(plan)
  sitIn(plan)
  return (p, clock) => {
    craneStep(p, clock)
    sailStep(p, clock)
    soccer(p, clock)
    boardStep(p)
    stageStep(p, clock)
  }
}
