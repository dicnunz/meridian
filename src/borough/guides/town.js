// One guide point, on the exact walking surface, for each outing.
// Pins go to the same side of the counter the visitor uses on foot.
// Changing paint or moving a park changes the corresponding entry.
import { bell, pin } from '../../bell/survey.js'
import { counters, hallPt } from '../../bell/market/address.js'
import { bars } from '../../bell/song/venue.js'
import { valve } from '../../bell/waterworks.js'
import { entrance, dawn } from '../dawn/design.js'
import { stopOutside } from '../suites/census.js'
import { waypoint } from '../stores/directory.js'
import { suggestTray } from '../gardens/picnic.js'
import { terraces } from './gardens.js'
import { stationList } from '../gardens/pastimes.js'
const { PI } = Math
export const sections = ['In town', 'Games', 'Arts', 'Discovery', 'Outdoors']
export const totalDays = sections.length * 6
const hall = (x, z, yaw, pitch, up = false) => pin('', '', x, z, yaw, pitch, { upper: up, walkup: 1.687 })
function counter(fit, x, z, angle = 0, pitch = -0.143) {
  const [u, , v, a] = hallPt(fit, x, 0, z)
  return hall(u, v, angle - a, pitch)
}
function bench(room) {
  return room ? stopOutside(room) : null
}
export const dayNumber = (i) => String(i + 1).padStart(2, '0')
let index = null
export function walks() {
  return index || []
}
export function surveyDays({ service, stops, courts }) {
  const book = []
  const place = (name, area, point, action, copy, r = 2.038) => {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z))
      throw Error('Missing arrival for ' + name)
    const id = book.length
    const pin = { ...point, name, kind: area, outing: id, walkup: point.walkup || r }
    book.push({ name, area, id, pin, action, copy, r })
  }
  const near = (kind, test = () => true) => stationList().find((s) => s.kind === kind && test(s))
  const here = (q, pitch = 0, dx = 0, dz = 0, yaw = q.at.yaw) => ({
    ...q.at,
    x: q.at.x + dx,
    z: q.at.z + dz,
    yaw,
    pitch,
  })
  const stage = (name) => {
    const s = near('Piano session', (a) => a.name === name && a.range === 2.573)
    return here(s, 0.041, 0, 0.652)
  }
  const court = (i) => ({
    ...courts[i],
    x: courts[i].x + 4.77,
    z: courts[i].z + 6.07,
    yaw: -0.412,
    pitch: -0.167,
  })
  const sample = near('Camera club', (v) => v.bed.id === 0 && v.bed.index === 0)
  const chess = near('Giant chess', (v) => v.range === 4.276 && v.side === 1)
  const bookshop = service.directory.lookup(409601)
  const central = pin('', '', -285, -335, 0, 0)
  const football = near('Penalty kicks', (v) => v.range > 5 && v.end.e === -1)
  place(
    'The orrery',
    'Palm Court',
    hall(valve.x - 1.426, valve.z + 0.04, 1.54, -0.19),
    'X   Wind the fountain',
    'Turn the red wheel under the station clock. The globe starts to spin as the water climbs, then coasts to a halt.',
  )
  place(
    'Lakeside Line',
    'Bellwether Central',
    stops[0],
    'X   Wait or board',
    'Catch the green streetcar under the glass roof. Punch your ticket at eight stops or step into the front cab and drive a turn.',
    5.51,
  )
  place(
    'The Guild Rooms',
    'Hearth & Vine',
    bench(service.rooms?.[1]),
    'X   Take the lift',
    'Visit a furnished room above the shops. Draw the curtains, put on a record and hang a photograph. Find all twelve addresses with 1.',
  )
  place(
    'The Saturday Table',
    'Glass Market',
    suggestTray(central, ['apple', 'lime', 'pear']),
    'X   Pack a basket',
    'Pick three things from the market stalls. Take your lunch to a free café table and keep the postcard. Press 4 for invitations.',
  )
  place(
    'Dawn Garden',
    'Express lift',
    { ...entrance, x: dawn.x - 4.683, pitch: 0.141 },
    'X   Ride to the roof',
    'Watch the rooftops fall away on the ride up. Feed the koi, ring the water chimes or try the telescope at the rail.',
    3.75,
  )
  place(
    'Model railway',
    'Upper Gallery',
    hall(21.811, 12.061, PI * 0.5, -0.356, true),
    'X   Set the tracks',
    'Stand beside the brass railway under the gallery lamps. Turn sections of track to give the miniature train a path through the yard.',
  )
  place(
    'Model regatta',
    'Rowing Basin',
    here(near('Model regatta'), -0.139),
    'X   Take the helm',
    'Read the flags, haul in the sheets and cross the starting line. Three courses wind through the buoys in the basin.',
  )
  place(
    'Giant chess',
    'Warwick Square',
    here(chess, -0.363, 0, 0.812),
    'X   Play chess',
    'Take either side, play with a friend on this screen or solve twelve chess problems on the marble board.',
    4.21,
  )
  place(
    'Penalty kicks',
    'North Common',
    here(football, -0.083, 0, 0, -PI * 0.5),
    'X   Take a penalty',
    'Pick a corner and time the strike. Then change ends and try to read the run-up from between the posts.',
    5.25,
  )
  place(
    'Grass court',
    'Fairfield Lawn',
    court(0),
    'X   Play tennis',
    'Walk onto the western court for a set on grass. Aim across the net and time the return to the bounce.',
    5.83,
  )
  place(
    'Clay court',
    'Fairfield Lawn',
    court(1),
    'X   Play tennis',
    'Try the red clay next door. Watch for the puff of dust under the ball, then drive it up the line or send a lob over the net.',
    5.83,
  )
  place(
    'Gantry shift',
    'Foundry Yard',
    here(
      near('Gantry shift', (v) => v.rig.i === 0),
      0.261,
    ),
    'X   Drive the crane',
    'Steer the trolley, let the load settle and lower it onto the lit pad. A second crane at Smithy Square has a different order of bays.',
  )
  place(
    'The chimes',
    'Palm Court',
    counter(bars, 0, 1.082, 0, -0.433),
    'X   Play the chimes',
    'Take a place beside the piano and join in. Step round to the player to request a different piece.',
  )
  place(
    'Basin Window',
    'Basin Gardens',
    stage('Basin Gardens'),
    'X   Sit in on piano',
    'Follow the chord lamps for eight bars and record your part with the Summer Players. Keep the mix as a stereo recording.',
  )
  place(
    'The Last Ferry',
    'Parade Ground',
    stage('Parade Ground'),
    'X   Sit in on piano',
    'A waltz on the bandstand. Listen for the brushes, then play along in three. Your take here has a reel of its own.',
  )
  place(
    'Photo walks',
    'Lucent',
    counter(counters.annex, 0.397, 3.66, 0, -0.024),
    'X   Choose a walk',
    'Follow a roll of photographic assignments through the Exchange. Develop the pictures, then look for your work on the wall.',
  )
  place(
    'The Arc',
    'Newsstand',
    counter(counters.daily, 0, 2.352, 0, -0.484),
    'X   Read the paper',
    'Open the local paper at the counter. The shelves around the corner hold a small lending library.',
  )
  place(
    bookshop.name,
    'Bookshop',
    waypoint(bookshop),
    'X   Open the bookshop',
    'Pick a book from the shelves. Read an excerpt or keep a copy in your cabinet. Press 1 to find other booksellers.',
  )
  place(
    'Butterfly club',
    'East Meadow',
    here(sample, -0.327),
    'X   Use the macro lens',
    'Photograph the twelve species in four glasshouses. Follow a butterfly from its perch to earn a star in your field album.',
  )
  place(
    'Optical relay',
    'Observatory Park',
    here(near('Optical relay'), 0.087),
    'X   Aim the telescope',
    'Line up the planets and bring their edges into focus. Record all eight to unlock a simulated view through the solar filter.',
  )
  place(
    'Parcel rounds',
    'Collection desk',
    counter(counters.daily, 0.49, -2.674, PI, -0.183),
    'X   Take a round',
    'Collect the first bundle behind the newsstand. Deliver it by hand and return for a route on both floors of the Exchange.',
  )
  place(
    'Luna & Co.',
    'Coffee counter',
    counter(counters.luna, -0.722, 3.441, 0.014, -0.321),
    'X   Try the bread',
    'Move along the case to choose from warm bread, croissants, spiral buns and lemon tarts. Take a bite on the way to the tables.',
  )
  place(
    'A world in relief',
    'Upper Gallery',
    hall(20.617, -11.958, PI * 0.5, -0.121, true),
    'X   Locate a landmark',
    'Find eight landmarks on a working model of the habitat. Each turn brings a new stretch of farmland, lakes and towns into the light.',
  )
  place(
    'The windmill',
    'Mill Park',
    pin('', '', -686.31, 173.183, 0.006, 0.163),
    'Walk through the mill',
    'Pass beneath the sails to see the drive shaft and stones. Walk straight through the building to the door on the far side.',
    5.23,
  )
  // Earlier editions saved positions 0–23. Append the new pages so an
  // existing passport always keeps the original places and visit dates.
  const lawns = [
    [
      'Basil',
      'This golden retriever waits in the long grass. Aim across the lawn, hold the throw to build power and let go.',
    ],
    [
      'Kite',
      'Try a low throw for the collie. Watch those ears as you offer a biscuit, then take a portrait for the gallery.',
    ],
    [
      'Penny',
      'Take the shepherd for a walk past the mill. Choose Walk together, then send her home when you’re ready to part.',
    ],
  ]
  for (const [name, copy] of lawns) {
    const lawn = near('Fetch', (q) => q.field.wait.name === name)
    place('Meet ' + name, lawn.name, here(lawn, -0.437), 'X   Play with ' + name, copy, 3.526)
  }
  const wall = near('Ghost Signs', (q) => q.wall.i === 0)
  place(
    'Ghost Signs',
    wall.wall.address,
    wall.at,
    'X   Ride the lift',
    'Wash the dust off an old pear label high above the pavement. Make a postcard, then open Ghost Signs for fifteen more walls.',
    4.188,
  )
  place(
    'Victory Arch',
    'Victory Lawn',
    terraces[0].here,
    'X   Play the sky organ',
    'A whale and calf swim over the gold vault after dusk. Play eight notes to send waves of colour through 3,490 lights.',
    4.5,
  )
  place(
    'The moon dial',
    'Selene Steps',
    terraces[1].here,
    'X   Play the sky organ',
    'Five moon jellies pulse above the marble steps. Record a tune, then look for your colours in the night sky over the dial.',
    4.123,
  )
  index = book
  return book
}
