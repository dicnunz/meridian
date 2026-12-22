import { sound } from './hifi.js'
import { orchestra } from './strings.js'
import { cameras, eyes, hours } from './optician.js'
import { bread, cakes } from './baker.js'
import { fresh } from './fruit.js'
import { brew } from './cafe.js'
import { pottery, lights } from './kiln.js'
import { flowers, remedies } from './botanic.js'
import { fashion } from './tailor.js'
import { leather } from './leather.js'
import { books, editions } from './press.js'
import { models } from './model.js'
import { stock } from './kit.js'
import { machine } from './hardware.js'
// The same stock follows the license into a street corner, arcade wing
// or outlying high street. The case frame is independent of glazing size.
const layouts = {
  toys: models,
  boats: models,
  print: books,
  gallery: editions,
  frames: editions,
  travel: editions,
  shoes: leather,
  leather: leather,
  mens: fashion,
  hats: fashion,
  silk: fashion,
  florist: flowers,
  pharmacy: remedies,
  glass: pottery,
  pots: pottery,
  lights: lights,
  coffee: brew,
  tea: brew,
  produce: fresh,
  confection: fresh,
  pantry: fresh,
  bakery: bread,
  pastry: cakes,
  camera: cameras,
  optics: eyes,
  time: hours,
  strings: orchestra,
  audio: sound,
  records: sound,
  bikes: machine,
  motors: machine,
  tools: machine,
  paint: machine,
}
export function arrange(B, x, y, z, w, h, d, col, key, tenant, index) {
  const render = layouts[tenant.genre]
  if (!render) return false
  const S = stock(B, x, y, z, w, h, d, col, key, tenant, index)
  // Let the base meet the full width of the sill. Bring the front to
  // within a few centimetres of the glass even on a very deep return.
  const behind = -0.448 * S.depth,
    front = 0.459 * S.depth
  const foot = 0.172 / S.scale
  S.lip(0, -0.5 * foot, front, S.width, foot, front - behind, S.wood, 51)
  S.face(0, -0.026, front + 0.01, S.width, 0.019, S.trim)
  render(S)
  return true
}
