import { springs } from './springs.js'
import { courtyard } from './courtyard.js'
import { flagstones } from './coping.js'
import { plinth, hoursHand, shadowHand } from './armillary.js'
import { bezel, shadeAngle } from './hours.js'
import { fieldGlass } from './glass.js'
import { repeat } from '../repeat.js'
import { placement } from '../placements.js'
import { unit } from '../roadside.js'
import { Batch } from '../../batch.js'
import { U, uni } from '../../render.js'
import { streets } from '../space.js'
import { piece, glaze } from '../piece.js'
import { dawn, shaft, scopeBases, dial, prepareDawn } from './design.js'
import { slide, carriage } from './cabin.js'
import { rails, landing, passage } from './framework.js'
import { terrace } from './parapet.js'
import { machinery, easeRise } from './express.js'
const both = [-1, 1]
const { abs, round, min, max, PI } = Math
export function fitDawn(collection, signs, cover) {
  prepareDawn(collection.stock)
  uni('terraceLight', flagstones())
  uni('gardenHeight', dawn.top)
  const [x, z] = shaft,
    { bottom, top } = dawn
  function install(maker, at, name, full, quick, live = false, cast = true) {
    const frame = new Batch(true),
      glass = new Batch()
    maker(frame, glass)
    const parts = [piece(frame, signs.paint, at, { name: 'dawn-' + name, full, quick, cast, live })]
    if (glass.i.length) parts.push(glaze(glass, at, { name: 'dawn-pane-' + name }))
    return (...pos) => {
      for (let o of parts) o.userData.site(...pos)
    }
  }
  install((b) => rails(b, 0), [x, bottom, z], 'frame', 2240, 874)
  install((b) => rails(b, 1), [x, bottom, z], 'framework', 329, 148)
  install(passage, [161.984, bottom, z, -PI / 2], 'passage', 238, 116)
  install(terrace, [0, top, 0], 'rail', 569, 271)
  const mounts = scopeBases.map(([x, z, a]) => placement(x, top, z, -a))
  repeat(
    mounts,
    unit(fieldGlass, [
      [2, 9.25, 4.2, 5.1, 0],
      [1, 49, 32, 27, 9.2],
      [0, 151, 62, 85, 33],
    ]),
    signs.paint,
    'fieldGlass',
  )
  const winds = courtyard(signs, cover, install)
  const water = springs(install)
  const instrument = [dial[0], top, dial[1]]
  install(plinth, instrument, 'sun-clock', 102, 53)
  const hand = install(hoursHand, instrument, 'crown', 46, 28, true)
  const pointer = install(shadowHand, instrument, 'shade', 32, 18, true)
  const cabin = install(carriage, [x, bottom, z], 'car', 221, 109, true)
  const leaves = []
  for (let s of both) {
    const level = s > 0 ? top : bottom
    install(
      (B, G) => landing(B, G, s > 0),
      [x + 1.753 * s, level, z, (s * PI) / 2],
      s < 0 ? 'street' : 'sky',
      223,
      111,
    )
    for (let j of both) {
      const move = install(slide, [x + s * 1.512, level, z + j * 0.464], 'door', 83, 35, true)
      leaves.push({ s, j, move })
    }
    for (let i = 0; i < 5; i++) {
      streets.block([161.984 + 2.507 * i, z + 2.797 * s], bottom, 0.448, 4.525, 0.271)
      if (i % 2 === 0) signs.field.glow(161.984 + 2.507 * i, bottom + 3.83, z + 1.837 * s, 0.571)
    }
    signs.field.glow(x - 2.19, bottom + 2.644, z + 1.732 * s, 0.776)
  }
  streets.block([x, z], bottom - 0.628, 4.146, top + 4.98 - bottom, 4.977)
  return function updateExpress(p, t, settings) {
    winds(p, t)
    water(p, t)
    hand(...instrument, bezel(settings.hour))
    pointer(...instrument, shadeAngle(settings.hour))
    const live = p.deck === dawn && p.lift
    const up = live ? live.up : p.deck === dawn
    const age = live ? live.age : dawn.span
    const { floor, west, east } = machinery(up, age)
    const distance = top - bottom
    const stage = round(((floor - bottom) / distance) * 39)
    const speed = ((easeRise(age + 0.011) - easeRise(age - 0.011)) * distance) / 0.022
    U.liftReadout.value.set(stage, round(floor - bottom), min(9, round(speed)))
    cabin(x, floor, z)
    for (let { s, j, move } of leaves) {
      const k = s < 0 ? west : east
      move(x + 1.512 * s, floor, z + j * (0.463 + 0.922 * k))
    }
  }
}
