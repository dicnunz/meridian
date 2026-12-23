// Heading and elevation are in radians in the player's local frame.
// Each panorama visits a live stop or uses a normal flight or tram position.
const original = [
  {
    slug: 'intake',
    name: 'Haven Water and Power',
    type: 'Lake Intake No. 4',
    hour: 16.11,
    time: 3.731,
    at: [43.53, -25811.58],
    yaw: -0.1184,
    pitch: 0.054,
    angle: 88,
    detail: 'Four steam engines stand above the water channel. The far stair in the workshop leads to the gallery and a terrace on the lake.',
  },
  // These two entrances are ordinary positions on foot. Keep the key
  // and the seat change with the player, as on the walk from the hall.
  {
    slug: 'pier',
    name: 'Haven Pier',
    type: 'Launch berth',
    hour: 16.186,
    time: 37.45,
    at: [99.2, -25839.44],
    yaw: -0.8356,
    pitch: -0.271,
    angle: 85,
    detail: 'The port side of the pier faces the engine house across the water.',
  },
  {
    slug: 'yard',
    name: 'Haven Water and Power',
    type: 'Visitor parking',
    hour: 16.37,
    time: 26.392,
    at: [37.621, -25798.83],
    yaw: -0.8752,
    pitch: -0.223,
    angle: 86,
    detail: 'The service road runs past the water board truck and up to the farm.',
  },
  {
    slug: 'ridge',
    name: 'Haven Ridge',
    type: 'Farmstead',
    pin: 1,
    hour: 16.54,
    time: 100,
    yaw: -0.12,
    pitch: 0.115,
    angle: 98,
    detail:
      'A farm road descends past wheat fields and a wind pump. Whole valleys rise overhead on the far side of the cylinder.',
  },
  {
    slug: 'dock',
    name: 'Haven Air Dock',
    type: 'Lakeside',
    pin: 30,
    hour: 14.15,
    time: 21.31,
    angle: 96,
    detail: 'A yellow floatplane is moored at the landing. A narrow road runs out over the water.',
  },
  {
    slug: 'hart',
    name: 'Alder Trail',
    type: 'Woodland',
    pin: 32,
    hour: 10.51,
    time: 58.21,
    yaw: -3.164,
    pitch: -0.024,
    angle: 77,
    at: [-17438.941054704515, -38922.60888038799, 1.16],
    y: 25.47171487633014,
    detail:
      'A stag stands in a glade at the edge of the trees. Look across the grass for the rest of the herd.',
  },
  {
    slug: 'cabin',
    name: 'Zenith Tram',
    type: 'In transit',
    pin: 27,
    hour: 14.28,
    time: 256.1310965368317,
    yaw: 2.784,
    pitch: -0.124,
    angle: 95,
    seat: {
      x: 10869.661672776607,
      z: 331.5,
      yaw: 2.78,
      pitch: -0.124,
      tram: { from: 0, age: 154.72109653683174, x: -0.876, z: -4.41, seat: -1 },
    },
    detail:
      'Halfway across a 34.5 kilometre cable ride, the curved landscape passes beneath a window in the floor.',
  },
  {
    slug: 'lake',
    name: 'Glasswater',
    type: 'Causeway',
    pin: 3,
    hour: 17.43,
    time: 25.45,
    yaw: Math.PI / 2,
    pitch: 0.135,
    angle: 93,
    detail:
      'Four roads meet in the middle of a lake. Fine cables climb to the red towers of the suspension bridge.',
  },
  {
    slug: 'rain',
    name: 'Port Aurora',
    type: 'Waterfront',
    pin: 2,
    hour: 21.47,
    time: 24.45,
    weather: 3,
    yaw: 1.57,
    pitch: 0.148,
    angle: 92,
    detail:
      'After dark in Port Aurora, reflections of the shopfronts and towers stretch across the rain-soaked tarmac.',
  },
  {
    slug: 'flight',
    name: 'Above Haven',
    type: 'Free flight',
    pin: 1,
    hour: 13.43,
    time: 22.4,
    yaw: 0.417,
    pitch: -0.228,
    angle: 99,
    at: [24, -25180, 8845],
    detail:
      'Almost nine kilometres above the farm, a belt of cloud traces the curve of the habitat. Look down for the blue lake.',
  },
  {
    slug: 'north',
    name: 'North Aperture',
    type: 'End wall',
    pin: 8,
    hour: 21.47,
    time: 30.45,
    weather: 1,
    yaw: -0.265,
    pitch: 0.38,
    angle: 85,
    detail:
      'Saturn hangs beyond the round end wall. Turn around to look down the length of the station at night.',
  },
]
const additions = [
  {
    slug: 'court',
    name: 'Palm Court',
    type: 'Bellwether Central',
    pin: 35,
    hour: 15.5,
    time: 0.016,
    at: [-18409.299, 8621.09],
    yaw: 0.056,
    pitch: 0.129,
    angle: 91,
    detail:
      'The iron arches frame the station clock. Turn to the steps, then look up through the palms for farms on the far side of the cylinder.',
  },
  {
    slug: 'green',
    name: 'Market Street',
    type: 'Lakeside Line',
    pin: 35,
    hour: 9.42,
    time: 96.05000626671035,
    at: [-18709.090454627694, 8308.831],
    yaw: 2.238202507,
    pitch: 0.02768,
    angle: 79,
    detail:
      'The first car of the morning waits outside Glass Market. Look along the brass track for the other platform.',
  },
  {
    slug: 'glass',
    name: 'Glass Market',
    type: 'Bellwether',
    pin: 35,
    hour: 15.197,
    time: 12.548,
    at: [-18677.77745463, 8259.074],
    yaw: -1.338895,
    pitch: 0.07408,
    angle: 91,
    detail:
      'Vendors set out bread and fruit under a vaulted glass roof. Look up through the shadows of the trusses.',
  },
  {
    slug: 'dawn',
    name: 'Above Bellwether',
    type: 'Free flight',
    pin: 35,
    hour: 7.5,
    time: 6.52,
    at: [-18558.887454628, 8400.36, 115],
    yaw: 1.917,
    pitch: 0.025,
    angle: 97,
    detail:
      'Rooftop gardens catch the first light above the Exchange. Follow the line of rooftops to the edge of the city.',
  },
  {
    slug: 'whale',
    name: 'Victory Lawn',
    type: 'After dark',
    pin: 35,
    hour: 19.782,
    time: 4.5,
    at: [-18223.039454628, 8181.423],
    yaw: 0,
    pitch: 0.849,
    angle: 76,
    detail:
      'Two whales pass over Victory Arch. Thousands of tiny aircraft trace the flukes, eyes and pleats under the jaw.',
  },
  {
    slug: 'buoy',
    name: 'Firecrest',
    type: 'Citrine landing',
    pin: 41,
    hour: 17.2,
    time: 2.01,
    at: [-20092, 28810, 1],
    yaw: 2.0076725763063656,
    pitch: -0.10514537151779106,
    angle: 74,
    detail:
      'The red waterbus is coming alongside. Look through the bridge for the long west channel and back at the glass roof of the landing.',
    y: 5.068,
  },
  {
    slug: 'parade',
    name: 'Bunting day',
    type: 'Lantern Islands',
    pin: 41,
    hour: 17.12,
    time: 14.21,
    at: [-20324, 28912, 1],
    yaw: 1.542635,
    pitch: 0.043476,
    angle: 78,
    detail:
      'Paper flags cross the street between the big shop clocks. Look for a bicycle against the pavement and the line of water through the trees.',
    y: 4.91,
  },
  {
    slug: 'citrine',
    name: 'Citrine Market',
    type: 'Lantern Islands',
    pin: 41,
    hour: 16.441,
    time: 14.21,
    at: [-20065.057, 28866.624],
    yaw: 3.03670559,
    pitch: 0.103,
    angle: 91,
    detail:
      'Strings of paper lanterns lead down the central aisle. Find tulips, flowers and citrus fruit under the coloured roof.',
  },
  {
    slug: 'watch',
    name: 'Watch Light',
    type: 'North breakwater',
    pin: 41,
    hour: 19.91,
    time: 17.03,
    at: [-20499, 28838.5, 1],
    yaw: 0.492486,
    pitch: -0.196,
    angle: 95,
    detail:
      'An iron staircase winds around the brick daymark. Look past the crown towards the quays, or down into the channel below the footbridge.',
    y: 31.793,
  },
  {
    slug: 'luna',
    name: 'Garden of moons',
    type: 'Lantern Islands',
    pin: 41,
    hour: 20.38,
    time: 14.21,
    at: [-19995.3764432, 29252.1222, 1],
    yaw: 0.876058,
    pitch: 0.24105,
    angle: 90,
    detail: 'Water arcs into a circular basin. Above it, a little ring of moons circles the amber lamp.',
    y: 4.905,
  },
  {
    slug: 'mill',
    name: 'Peach Oaks',
    type: 'Elevator road',
    pin: 40,
    hour: 15.04,
    time: 21.5,
    at: [-10656.902, -12511.97],
    yaw: -2.39617,
    pitch: 0.249,
    angle: 81,
    detail:
      'The Crown grain elevator towers over the shop signs. The railway on the tall concrete piers makes a full circuit of the habitat.',
  },
  {
    slug: 'sunwheel',
    name: 'Peach Oaks',
    type: 'The common',
    pin: 40,
    hour: 20.777,
    time: 4.982,
    at: [-10636.287895, -12568.577],
    yaw: -0.148,
    pitch: 0.34,
    angle: 94,
    detail:
      'Footpaths meet beneath the trees at the edge of the old town.',
  },
]
const survey = new Map([...original, ...additions].map((o) => [o.slug, o]))
export const sectors = ['Bellwether', 'Lantern Islands', 'The countryside', 'Far horizons']
export const perSector = 5
export const locations =
  'court green glass dawn whale buoy parade citrine watch luna ridge hart dock mill sunwheel lake rain cabin flight north'
    .split(' ')
    .map((key) => survey.get(key))

// Use the same camera survey for a plate and the playable landing.
// Only known stations are selectable. Links can turn the camera without
// being able to relocate the player or change the vehicle state.
export function stationView(s, api) {
  const { p, places, settings, landAt, visit } = api
  if (s.seat) visit(s.seat)
  else if (s.at) {
    const [x, z, h] = s.at
    landAt(x, z, s.yaw, s.pitch, h)
    if (s.y !== undefined) p.y = s.y
  } else visit(places[s.pin - 1])
  p.yaw = s.yaw ?? p.yaw
  p.pitch = s.pitch ?? p.pitch
  p.roll = 0
  p.zoom = 1
  settings.weather = s.weather ?? 0
  settings.hour = s.hour
}
export function matchingView(params) {
  const key = params.get('look')
  const original = survey.get(key)
  if (!original) return
  const station = { ...original }
  for (const [name, field, limit] of [
    ['az', 'yaw', Math.PI],
    ['el', 'pitch', Math.PI / 2],
  ]) {
    const value = params.get(name)
    if (!value || !/^-?\d(?:\.\d{1,12})?$/.test(value)) continue
    const f = Number(value)
    if (Math.abs(f) <= limit + 0.000005) station[field] = Math.min(limit, Math.max(f, -limit))
  }
  return station
}
export const margin = 1.0234375
export const bearings = [
  [0, 0],
  [Math.PI / 2, 0],
  [Math.PI, 0],
  [-Math.PI / 2, 0],
  [0, Math.PI / 2],
  [0, -Math.PI / 2],
]
