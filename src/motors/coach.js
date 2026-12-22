import { roofRack } from './estate.js'
import { pickupBed, tailgate } from './cargo.js'
import { stretch } from './platform.js'
import { endMasks, outline } from './horizon.js'
import { stamp, shell } from './press.js'
import { rearPanel } from './stern.js'
import { nosePanel } from './nose.js'
import { trimCabin } from './trim.js'
import { fittings } from './fittings.js'
import { surround } from './glazing.js'
export function coach(B, G, variant, tier, parked) {
  const d = stamp(B, G, variant, tier, parked)
  if (!tier) outline(d)
  else {
    shell(d)
    surround(d)
    if (d.wagon) roofRack(d)
    if (tier === 1) {
      if (d.utility) pickupBed(d)
      endMasks(d)
    } else {
      nosePanel(d)
      if (d.utility) {
        pickupBed(d)
        tailgate(d)
      } else rearPanel(d)
    }
    fittings(d)
    if (parked && tier > 1) B.fixedFrom = B.positions.length / 3
    trimCabin(d)
  }
  const body = B.build(),
    windows = G.build()
  if (B.hinged) {
    body.userData.hinged = B.hinged
    body.userData.fixedFrom = B.fixedFrom
    body.userData.crashPad = B.crashPad
  }
  stretch(body, variant)
  stretch(windows, variant)
  return { body, windows }
}
