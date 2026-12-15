import { cityGraphics } from './engraving.js'
import { Vector3 } from 'three'
import { publicCrossings } from './walkCall.js'
import { lanternField, lightsNearby } from './lustre.js'
import { halos } from './halos.js'
import { BufferAttribute, DataTexture, NearestFilter } from 'three'
import { U, uni, shader } from '../render.js'
import { Batch } from '../batch.js'
import { bell } from '../bell/survey.js'
import { districts } from './feet.js'
import { streets } from './space.js'
import { repeat } from './repeat.js'
import { makeLegends } from './enamel.js'
import { signals } from './semaphore.js'
import { streetPlan } from './streetPlan.js'
import { outdoorVertex, outdoorSurface, castSolid } from './patina.js'
import * as heads from './signalBox.js'
import * as edison from './gaslight.js'
export function job(build, i) {
  const b = new Batch(true)
  build(b, i)
  const g = b.build()
  if (!g.attributes.roundNormal)
    g.setAttribute(
      'roundNormal',
      new BufferAttribute(new Int8Array(g.attributes.position.count * 3), 3, true),
    )
  return g
}
export function unit(build, ranges) {
  return ranges.map(([k, ...r]) => [job(build, k), ...r])
}
export function roadside(plots) {
  const lights = signals()
  const survey = streetPlan((x, z, h) => districts(x + bell.x, z + bell.z, h), streets, lights)
  plots.lamps(survey)
  publicCrossings(survey)
  const readout = new DataTexture(lights.info, lights.count, 1)
  readout.minFilter = readout.magFilter = NearestFilter
  readout.needsUpdate = true
  uni('streetAtlas', makeLegends())
  uni('cityAtlas', cityGraphics())
  uni('liftReadout', new Vector3())
  uni('trafficPhase', readout)
  const paint = shader(outdoorVertex, outdoorSurface, { mask: castSolid })
  const parts = [
    [
      'head',
      heads.head,
      [
        [2, 31, 13, 15, 0],
        [1, 122, 64, 68, 33],
        [0, 442, 252, 204, 87],
      ],
    ],
    [
      'arm',
      heads.arm,
      [
        [2, 49, 0, 0, 0],
        [1, 149, 64, 54, 0],
        [0, 438, 224, 204, 87],
      ],
    ],
    [
      'mast',
      heads.mast,
      [
        [2, 41, 17, 17, 0],
        [1, 143, 54, 51, 22],
        [0, 440, 223, 210, 96],
      ],
    ],
    [
      'lowPost',
      heads.lowPost,
      [
        [2, 26, 12, 0, 0],
        [1, 86, 39, 51, 15],
        [0, 221, 131, 127, 76],
      ],
    ],
    [
      'pedestrian',
      heads.pedestrian,
      [
        [2, 21, 8, 0, 0],
        [1, 62, 26, 34, 12],
        [0, 143, 79, 92, 56],
      ],
    ],
    [
      'streetpost',
      heads.streetpost,
      [
        [2, 32, 14, 0, 0],
        [1, 109, 61, 51, 14],
        [0, 278, 164, 143, 82],
      ],
    ],
    [
      'gate',
      heads.gate,
      [
        [2, 71, 21, 24, 0],
        [1, 262, 149, 135, 62],
      ],
    ],
    [
      'lamp',
      edison.lamp,
      [
        [2, 33, 12, 17, 0],
        [1, 94, 54, 62, 17],
        [0, 423, 221, 197, 86],
      ],
    ],
    [
      'swan',
      edison.swan,
      [
        [2, 48, 18, 22, 0],
        [1, 132, 53, 71, 36],
        [0, 594, 269, 218, 91],
      ],
    ],
    [
      'trafficSign',
      edison.trafficSign,
      [
        [2, 25, 6, 0, 0],
        [1, 71, 31, 0, 0],
        [0, 202, 98, 115, 60],
      ],
    ],
    [
      'banner',
      edison.banner,
      [
        [2, 36, 13, 0, 0],
        [0, 213, 118, 164, 68],
      ],
    ],
  ]
  for (let [name, builder, ranges] of parts)
    repeat(survey.batches[name], unit(builder, ranges), paint, name)
  halos(survey)
  const field = lanternField()
  for (let lamp of survey.lamps) field.glow(...lamp)
  for (let q of survey.locs) field.shade(...q, 0.454, 0.37)
  const map = field.finish()
  const lamps = lightsNearby()
  uni('publicLight', map)
  uni('townLamp', lamps)
  uni('townCount', 0)
  uni('rentedCycle', 0)
  let live = false
  return {
    survey,
    paint,
    field,
    step(p, t) {
      U.rentedCycle.value = p.bike?.dock ?? 0
      const focus = U.eye.value
      let nearby =
        focus.y < 580 && Math.abs(focus.z - bell.z) < 1416 && Math.abs(focus.x - bell.x + 187) < 1580
      if (nearby && lights.update(t, !live)) readout.needsUpdate = true
      U.townCount.value = nearby && U.day.value < 0.89 ? field.nearest(focus, lamps) : 0
      live = nearby
    },
  }
}
