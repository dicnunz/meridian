import { signs } from './panelsGlass.js'
import { roadUsers } from './sharing.js'
import { longShadows } from './shade.js'
import { brace, emitFrames } from './trestles.js'
import { rig, emitRig } from './spanworks.js'
import { rightOfWay } from './rightOfWay.js'
import { barSection, members, formVertex, formSurface, lightSection } from './members.js'
import { sitLamps, emitPoles } from './balustrade.js'
import { sitPiers, emitPiers } from './piers.js'
import { motorSurvey } from './foundations.js'
import { scene, renderer, shader, U } from '../render.js'
import { trackVertex, wearing, motorwayHaze } from './macadam.js'
import { extrude, conduit, emitDeck, emitWall, retaining } from './crossSection.js'
import { swaths } from './swath.js'
import { roadwayScene } from './stream.js'
import { traceMotorways } from './corridors.js'

export const silhouette = 'void main(){gl_FragColor=vec4(.0);}'
export function parkways() {
  rightOfWay(null)
  const net = motorSurvey(traceMotorways())
  rightOfWay(net)
  roadUsers(net)
  const group = roadwayScene(swaths(net))
  const skin = shader(trackVertex, wearing, { mask: silhouette })
  const aerial = shader(trackVertex, motorwayHaze)
  group.add('decks', conduit, skin, [
    [extrude(0), 139, 69, 71, 0, emitDeck(1), 288],
    [extrude(1), 522, 322, 314, 267, emitDeck(1), 512],
    [extrude(2), 1990, 1170, 0, 0, emitDeck(18), 1024],
    [extrude(3), 70960, 49960, 0, 0, emitDeck(58), 10160, aerial],
  ])
  group.add('walls', conduit, skin, [[retaining(), 1286, 981, 286, 246, emitWall(), 112]])
  sitPiers(net.columns)
  net.trusses = brace(net)
  sitLamps(net)
  signs(group, net)
  const concrete = shader(formVertex, formSurface, { mask: silhouette })
  const trestle = shader(formVertex, lightSection)
  group.add('supports', members, concrete, [
    [barSection(0), 176, 94, 128, 94, emitFrames(0, emitPiers(0)), 652],
    [barSection(1), 711, 437, 309, 257, emitFrames(1, emitPiers(1)), 1072],
    [barSection(2), 2270, 1730, 0, 0, emitFrames(2, emitPiers(2)), 1457],
    [barSection(3), 12840, 7940, 0, 0, emitFrames(3, emitPiers(3)), 3000, trestle],
  ])
  group.add('spar', members, concrete, [
    [barSection(0), 113, 49, 64, 0, emitPoles(0), 1706],
    [barSection(1), 498, 255, 304, 262, emitPoles(1), 1024],
    [barSection(3), 1491, 895, 0, 0, emitPoles(2), 1044, trestle],
  ])
  net.rigging = rig(net.roads)
  group.add('crossings', members, concrete, [
    [barSection(0), 163, 88, 134, 82, emitRig(0), 1536],
    [barSection(1), 732, 476, 314, 261, emitRig(1), 2084],
    [barSection(2), 2620, 1910, 0, 0, emitRig(2), 3038],
    [barSection(3), 19200, 11600, 0, 0, emitRig(3), 1482, trestle],
  ])
  group.fit()
  scene.userData.valley = longShadows(group, renderer, U)
  return net
}
