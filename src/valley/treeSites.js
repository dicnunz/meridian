import { leader } from './leader.js'
import { ribbonTrees } from '../ribbon/stock.js'
import { ribbonClearance, ribbonPaving } from '../ribbon/survey.js'
import { fieldHedges, coppice, approachWood } from './belt.js'
import { harbourTrees } from '../cays/lots.js'
import { wardTrees, safeOrchard } from '../counties/boulevard.js'
import { setback } from '../parkway/rightOfWay.js'
import { flank } from '../downtown/greenway.js'
import { perimeter } from '../downtown/promenade.js'
import { parkTrees } from '../commons.js'
import { belt } from '../fields.js'
import { gardenTrees } from '../parcels.js'
import { pasture } from '../range.js'
import {
  crop,
  urban,
  developed,
  X,
  Z,
  hash,
  smooth,
  wrap,
  ground,
  woods,
  homeZ,
  roadGap,
  shift,
} from '../land.js'
import { signSightlines, masksSign } from '../fences.js'

// Draw from the forest stream in its original order. Rejecting a root
// near a roadside sign must not rearrange the rest of the landscape.
export function treeSites(x, z, s, rnd) {
  const signs = signSightlines(x, z, s)
  const data = []
  function add(a, b, w, type, planted = false, level, frontage = false, avenue = planted) {
    let h = level ?? ground(a, b)
    const gap = roadGap(a, b)
    if (h < 1 || Math.abs(b) > 49998 || gap < (frontage ? 5.18 : 7.35)) return
    if (setback(a, b, Math.min(8.85, w * 0.374), w, h)) return
    if (
      planted &&
      !frontage &&
      (ribbonClearance(a, b, Math.min(4.7, w * 0.32)) || ribbonPaving(a, b, 1.23))
    )
      return
    if (!planted && (pasture(a, b, 1.4) || developed(a, b, 3) || crop(a, b))) return
    const brightness = 0.72 + rnd() * 0.6
    const model = type + Math.floor(hash(wrap(a) * 16, b * 16, 4917) * 3) * 4
    if (signs.length && gap < 15 && masksSign(signs, a, b, w, model)) return
    const lift = leader(model, w, gap, avenue)
    const flip = (hash(wrap(a) * 4, b * 4, 17) < 0.5 ? -1 : 1) * (1 + lift)
    data.push([a, h, b, w, model, brightness, flip])
  }
  for (let i = 0; i < 342; i++) {
    let a = x + rnd() * s,
      b = z + rnd() * s
    if (Math.hypot(a - 7, b - homeZ) < 39) continue
    let density = woods(a, b),
      l = roadGap(a, b)
    let edge = belt(a, b)
    let ok =
      rnd() < 0.018 + 0.74 * smooth(0.51, 0.71, density) + (edge < 0.0164 ? 0.79 : edge < 0.031 ? 0.138 : 0)
    if (!ok && !(l < 18 && rnd() < 0.48)) continue
    let kind = rnd() < 0.17 ? 3 : ground(a, b) > 220 ? 2 : rnd() < 0.4 ? 1 : 0
    add(a, b, kind === 3 ? 3 + rnd() * 6 : 10 + rnd() * 19, kind)
  }
  for (let [a, b, w, t] of [
    [-21, -17, 27, 0],
    [-18, -32, 20, 1],
    [-36, -8, 19, 0],
    [-22, -27, 6, 3],
    [26, -19, 22, 1],
    [58, -95, 21, 0],
    [63, -54, 22, 0],
    [-35, -62, 24, 2],
    [-45, -57, 27, 2],
  ]) {
    b += homeZ
    if (a >= x && a < x + s && b >= z && b < z + s) add(a, b, w, t, true)
  }
  gardenTrees(x, z, s, (x, z, w, t) => {
    if (safeOrchard(x, z, w)) add(x, z, w, t, true, undefined, false, false)
  })
  // The boulevards have deliberate planting outside the road clearance.
  let j = Math.round((z + s * 0.5) / Z),
    i = Math.round((x + s * 0.5 - shift(j * Z)) / X)
  if (urban(i, j)) {
    function plant(a, b, index, n) {
      if (a < x || a >= x + s || b < z || b >= z + s) return
      add(a, b, 7.4 + 4.9 * hash(index, n, j + 12), index % 3 === 0 ? 1 : 0, true)
    }
    for (let side of [-1, 1])
      for (let k = -6; k <= 6; k++) {
        if (!k) continue
        for (let offset of [-16, 16]) {
          let b = j * Z + side * 8.47
          plant(i * X + shift(b) + 64 * k + offset, b, k, offset + side)
          b = j * Z + k * 56 + offset * 0.81
          plant(i * X + shift(b) + side * 8.81, b, k, side + offset)
        }
      }
    parkTrees(i, j, x, z, s, add)
    const first = Math.max(-6, Math.round((z - j * Z) / 56) - 1)
    for (let k = first; k <= 6 && j * Z + k * 56 < z + s + 22; k++) {
      if (!k || (Math.abs(k) === 6 && perimeter(i, j).wide)) continue
      for (let u = -5; u <= 5; u++) {
        if (!u) continue
        for (let side of [-1, 1]) {
          const seed = hash(u * 13 + side, k, (i & 63) + j * 139)
          if (seed < 0.24) continue
          let b = j * Z + k * 56 + (seed > 0.63 ? 18 : -18)
          let a = i * X + shift(b) + 64 * u + side * 19.8
          plant(a, b, u * 13 + k, side * 191)
        }
      }
    }
    flank(i, j, x, z, s, add)
  }
  wardTrees(x, z, s, add)
  harbourTrees(x, z, s, add)
  fieldHedges(x, z, s, add)
  coppice(x, z, s, add)
  approachWood(x, z, s, add)
  ribbonTrees(x, z, s, add)
  return data
}
