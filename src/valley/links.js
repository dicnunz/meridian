// Compatibility with links to photographed views of the existing world.
// These survey pins let an old link open directly in the playable scene.
import { X, Z, shift } from '../land.js'
import { start, landAt, p, mode, blocked, submerge } from '../motion.js'
import { pin as portAurora } from '../cays/book.js'
import { hamlet } from '../mill/plan.js'
import { meadows } from '../mill/meadows.js'
import { curve } from '../mill/course.js'
import { highWalks } from '../downtown/atlas.js'
import { bell as station, exchange } from '../bell/survey.js'
import { trailhead } from '../alder.js'
import { airPins, ports } from '../airroute.js'
import { boardFloat } from '../flying.js'
import { marketPin } from '../market.js'
import { balloonPin, startBalloon } from '../winch.js'
import { tramPins, boardTram } from '../zenith.js'
import { landmarks } from '../cityPlans.js'
import { swimSite } from '../seabed.js'
import { terraces, terracePin } from '../viaduct.js'
import { consolePin, local as labPoint } from '../receiver.js'
import { courts } from '../tennis.js'
import { terminalDoor } from '../south.js'
import { exteriorSite, placeExplorer } from '../orbit.js'
import { park, fieldDoor } from '../ballpark.js'
import { recallRoad } from '../parkway/bookmark.js'
import { rise } from '../residence.js'
import { restoreRide } from '../borough/lakeside/passage.js'
import { board } from '../transit.js'
import { gallery, hallDoor, recallDeck } from '../decks.js'
import { launch } from '../sailing.js'
import { falls } from '../ravine.js'

function dest(name, kind, i, j, alt = 0, yaw = 0) {
  let z = j * Z
  return {
    name,
    kind,
    x: i * X + shift(z),
    z,
    yaw,
    alt,
    pitch:
      name === 'North Aperture'
        ? 0.39
        : name === 'Kestrel Heights'
          ? 0.0
          : alt
            ? -0.27
            : name === 'Glasswater'
              ? 0.19
              : name === 'Solstice'
                ? 0.26
                : 0.135,
  }
}
export const places = [
  { name: 'Haven Ridge', kind: 'Farmstead', ...start },
  dest('Port Aurora', 'Waterfront', -15, 19, 0, 1.57),
  dest('Glasswater', 'Causeway', 4, -13, 0, Math.PI / 2),
  dest('Kestrel Heights', 'Radio array', -24, 6, 28, 0.7),
  dest('Verdant Reach', 'Forest', -12, -25, 0, 0.73),
  dest('Solstice', 'Twin towers', 26, 3, 0, 3.14),
  dest('Crown Array', 'Aerial', 11, 22, 6700, Math.PI),
  dest('North Aperture', 'Endcap', 0, -28, 9850, -0.28),
  { name: 'Marigold Downs', kind: 'Harvest', x: 14722, z: -28204, yaw: 0.09, pitch: 0.065 },
  { name: 'Helios Walk', kind: 'Low gravity', x: 1630, z: 0, deck: 'helios', yaw: 1.414, pitch: 0.158 },
  { name: gallery.name, kind: 'Observatory', deck: gallery.id, ...hallDoor },
  { name: park.name, kind: 'Ballpark', ...fieldDoor },
  {
    name: falls.name,
    kind: 'Waterfall',
    x: falls.x + 9.57,
    z: falls.z + falls.bridge,
    yaw: -2.953,
    pitch: 0.203,
  },
  exteriorSite,
  courts,
  { ...consolePin, name: 'Signal room', kind: 'Radio receiver' },
  ...terraces.map((d) => ({ ...terracePin(d), kind: 'Rail lookout' })),
  swimSite,
  { name: 'Laurel Lane', kind: 'Houses', x: 62.826, z: -24907.063, yaw: Math.PI * 0.5, pitch: 0.053 },
]
// Preserve the original pin index after the rides left the common.
// The bookmark opens on the public path, clear of the planted rows.
function peachOaks() {
  const plan = hamlet(-7, -8)
  const q = plan && meadows(plan)[0]
  const pt = q ? curve(q, q.a, q.b, q.garden.h * 0.36) : { x: -10637.35, z: -12551.18, slope: 0 }
  return {
    name: 'Peach Oaks',
    kind: 'Village green',
    x: pt.x,
    z: pt.z,
    yaw: Math.atan(pt.slope),
    pitch: -0.061,
    hour: 16.35,
  }
}
export function preparePlaces() {
  if (!places.some((q) => q.plot))
    places.push(
      ...landmarks(),
      ...tramPins,
      marketPin,
      ...airPins,
      trailhead,
      terminalDoor,
      balloonPin,
      exchange,
      ...highWalks(),
      peachOaks(),
      portAurora(),
    )
}
export function visit(v) {
  if (v.x === consolePin.x && v.z === consolePin.z && innerWidth < innerHeight) {
    const at = labPoint(0, 1.27)
    landAt(at.x, at.z, v.yaw, -0.112)
  } else landAt(v.x, v.z, v.yaw, v.pitch, v.alt)
  if (v.roadway && recallRoad(p, v.roadway, () => mode('drive'), blocked)) {
    p.zoom = 1
    return
  }
  if (v.upper) p.y = station.top + station.gallery + 1.72
  if (v.pod) {
    placeExplorer(p, v.pod, v.pod.terminal ? terminalDoor : places[10])
    if (v.pod.terminal) p.pod.terminal = true
    return
  }
  if (v.aerostat) startBalloon(p, v.aerostat)
  else if (v.plane && ports[v.plane.port]) boardFloat(p, ports[v.plane.port], v.plane)
  else if (v.streetcar) restoreRide(p, v.streetcar)
  else if (v.tram) boardTram(p, v.tram.from, v.tram)
  else if (v.rail) board(p, v.rail)
  else if (v.deck) recallDeck(p, v.deck, v.loft)
  else if (v.boat) launch(p, true)
  else if (v.dive && Number.isFinite(v.dive)) submerge(v.dive, true)
  else if (v.storey && p.mode === 'walk') p.y += rise + 0.51
  p.zoom = 1
}
