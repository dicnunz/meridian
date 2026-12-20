// A small selection from the public map, city passport, pilot chart
// and country fair. Resolve live waypoints when a place is requested
// so street edits and festival moves only need one survey.
import { walks } from '../borough/guides/town.js'
import { hamlet } from '../mill/plan.js'
import { millPlots } from '../mill/plots.js'
import { villagePin } from '../counties/atlas.js'
import { invitations } from '../peach/sunday.js'
import { bookOfNames, landingSpots } from '../cays/directory.js'
import { streets, offset } from '../cays/lots.js'
import { landing } from '../cays/calls.js'
import { infrastructure } from '../parkway/rightOfWay.js'
import { signAt } from '../parkway/mapInk.js'
export const sections = ['Start here', 'Bellwether', 'Islands', 'Fairground', 'Games', 'Field trips']
export const count = 6
const picks = [
  [
    'dog',
    'Meet Basil',
    'Tailors’ Green',
    'D24',
    15.86,
    'Play fetch',
    'Hold the throw, aim across the grass, then let go. When Basil comes back, offer a biscuit or head out together.',
  ],
  [
    'bridge',
    'Starlight Bridge',
    'Marigold Ring',
    'R',
    17.45,
    'Change driving view',
    'Start in cruise on the approach to the suspension bridge. Steer to take over, or ride along and watch the far shore rise.',
    'C',
  ],
  [
    'miniature',
    'The model railway',
    'Upper Gallery',
    'D5',
    13.41,
    'Set the tracks',
    'Follow a tiny locomotive past the signal box. Switch the points and line up a route through the yard.',
  ],
  [
    'fluke',
    'The first crossing',
    'Victory Arch',
    'D28',
    21.05,
    'Play the sky organ',
    'A whale and calf pass over the arch. Play eight notes in the sky, record a loop and take home the music.',
  ],
  [
    'skiff',
    'Below the bridges',
    'Linen Island',
    'S5',
    16.62,
    'Launch a skiff',
    'Take the channel past the moored sailboats. Look for the round clock towers as you slip under the bridges.',
    'K',
  ],
  [
    'orbit',
    'Meridian in orbit',
    'Survey craft',
    'M13',
    13.37,
    'Circle the habitat',
    'See the entire rotating cylinder from outside. Try the cockpit view and look back along the collectors.',
    'R',
  ],
  [
    'orrery',
    'The orrery',
    'Palm Court',
    'D0',
    15.53,
    'Wind the fountain',
    'Turn the wheel beside the palm trees. Watch the globe spin up as the water climbs toward the station clock.',
  ],
  [
    'tram',
    'Lakeside Line',
    'Bellwether Central',
    'D1',
    16.8,
    'Wait or board',
    'Find a window seat, step onto the rear platform or walk the length of the car. Ride all the way to the water.',
  ],
  [
    'bakery',
    'The Saturday Table',
    'Glass Market',
    'D3',
    12.64,
    'Pack a basket',
    'Look over the market invitations. Choose fruit and bread at the counter and carry the basket out to lunch.',
  ],
  [
    'garden',
    'Dawn Garden',
    'Express lift',
    'D4',
    7.86,
    'Ride to the roof',
    'Go up above the street signs. Follow the garden paths across the roof for a view back into the city.',
  ],
  [
    'piano',
    'The Summer Players',
    'Basin Gardens',
    'D13',
    19.26,
    'Sit in on piano',
    'Follow the lights on the keyboard for eight bars. Record a part and listen back with the band.',
  ],
  [
    'camera',
    'Photo walks',
    'Lucent camera club',
    'D15',
    14.08,
    'Choose a walk',
    'Take a roll of assignments out into the Exchange. Come back to the darkroom and put your work on the wall.',
  ],
  [
    'flowers',
    'Flowers for seven gardens',
    'Citrine Market',
    'S16',
    15.55,
    'Arrange flowers',
    'At Tulip, read a letter from one of the gardens. Turn the vase, pick the stems and carry the finished arrangement to the fountain.',
  ],
  [
    'watch',
    'Watch Light',
    'North breakwater',
    'S1',
    18.96,
    'Climb the tower',
    'Climb the spiral beneath the rotating light. Use the glass to find six bearings and save a page from the keeper’s log.',
  ],
  [
    'red',
    'Aboard Firecrest',
    'Island Line',
    'B1',
    16.32,
    'Board the red line',
    'Cross the harbour from Citrine. Walk the saloon, sound the whistle from the helm or choose a landing on the stops board.',
  ],
  [
    'cycle',
    'Island by bicycle',
    'Citrine',
    'V',
    13.76,
    'Borrow a bicycle',
    'Follow the canal to an arched bridge. Stop to look back at the roofline or ring the bell on the way down.',
  ],
  [
    'blue',
    'Aboard Kingfisher',
    'Blue Line',
    'B4',
    19.28,
    'Board the blue line',
    'Set out from Long Wharf past the loading gantries. Change waterbuses at Citrine to take the east–west line.',
  ],
  [
    'coffee',
    'Coffee by the fountain',
    'Sapphire Garden',
    'A',
    10.29,
    'Take a table',
    'Sit beside a working model of the heavens. Stay for the turn of a copper moon or count the little jets of water.',
  ],
  [
    'mill',
    'Peach Oaks',
    'Elevator road',
    'H',
    13.11,
    'Walk the high street',
    'Look for the grain elevator, climb the mill steps and choose a parked car. The fair is just beyond the high street.',
    'W',
  ],
  [
    'wheel',
    'The Sun Wheel',
    'North Common',
    'F2',
    19.42,
    'Ride the wheel',
    'Watch the fair shrink to a ring of lights. Stop at the top to frame a photograph from your swinging car.',
  ],
  [
    'horse',
    'Flying Mares',
    'Carousel',
    'F3',
    18.95,
    'Ride the carousel',
    'Pick a painted horse and follow the rise and fall of the brass poles. Turn on the sound for the fairground organ.',
  ],
  [
    'ring',
    'Ring Toss',
    'The midway',
    'F0',
    16.18,
    'Try a throw',
    'Aim at a bottle on the shelf. Hold for power and release at the gold mark. Win a toy and keep your illustrated ticket.',
  ],
  [
    'star',
    'Lucky Star',
    'The midway',
    'F1',
    20.56,
    'Pop a balloon',
    'Choose a balloon and find the right angle. Use Assist for a little help with the hard shots.',
  ],
  [
    'comet',
    'Violet Comet',
    'The big top',
    'F4',
    21.24,
    'See the trapeze',
    'Take a seat and follow the swing into open air. Switch to the rafters and slow the catch down.',
  ],
  [
    'race',
    'Model regatta',
    'Rowing Basin',
    'D6',
    15.42,
    'Take the helm',
    'Bring a model boat through the gates. Change your view to read the course from the water.',
  ],
  [
    'chess',
    'Giant chess',
    'Warwick Square',
    'D7',
    17.14,
    'Play chess',
    'Walk onto the board in the square. Pick a piece and watch the paving light up with its possible moves.',
  ],
  [
    'soccer',
    'Penalty kicks',
    'North Common',
    'D8',
    16.16,
    'Take a penalty',
    'Aim for the corner, then watch the keeper. Vary the power and try the other side on the next kick.',
  ],
  [
    'court',
    'Grass court',
    'Fairfield Lawn',
    'D9',
    11.34,
    'Play tennis',
    'Serve down the line and come back to centre. A well-timed lob can bring a long rally to an end.',
  ],
  [
    'gantry',
    'Gantry shift',
    'Foundry Yard',
    'D11',
    16.53,
    'Drive the crane',
    'Bring the trolley over a loading pad, let the swing die down and lower the freight onto the lights.',
  ],
  [
    'bat',
    'Batting practice',
    'Larkspur Field',
    'M11',
    17.01,
    'Step up to bat',
    'Choose a direction and swing when the indicator turns gold. Switch to the ball camera to follow the hit.',
  ],
  [
    'aerostat',
    'Above the farm',
    'Haven Balloon',
    'M33',
    8.04,
    'Step into the basket',
    'Let the cable out over the fields. Move around the basket to see the barns and the far side of the world.',
  ],
  [
    'plane',
    'Across the lake',
    'Haven Air Dock',
    'M29',
    13.31,
    'Board the floatplane',
    'Cast off from the pontoon and watch the wake widen. Look for the mountains on the other side of the cylinder.',
  ],
  [
    'butterfly',
    'Butterfly club',
    'East Meadow',
    'D18',
    14.69,
    'Use the macro lens',
    'Search the meadow through a close-up lens. Follow the wing patterns and try to catch one at rest on a flower.',
  ],
  [
    'reef',
    'Sunfish Shoal',
    'Below lake level',
    'M20',
    13.62,
    'Toggle the dive lamp',
    'Begin beneath the surface. Turn the light on, change depth and follow the fish through the submerged garden.',
    'Z',
  ],
  [
    'mural',
    'Ghost Signs',
    'Station Square',
    'D27',
    15.86,
    'Ride the lift',
    'Clean the dust off an old pear label and make a postcard from the wall. There are fifteen more signs to find.',
  ],
  [
    'moons',
    'The moon dial',
    'Selene Steps',
    'D29',
    21.34,
    'Play the sky organ',
    'Look up from the steps as five moon jellies drift over the city. Try a low chord and watch the light travel down each arm.',
  ],
]
export const cards = picks.map(([key, title, area, code, hour, action, story, button = 'X'], id) => ({
  key,
  title,
  area,
  code,
  hour,
  action,
  story,
  button,
  id,
}))
export function ticket(card, places) {
  const n = Number(card.code.slice(1))
  switch (card.code[0]) {
    case 'D':
      return walks()[n].pin
    case 'F':
      return invitations[n]
    case 'S':
      return bookOfNames().marks[n]
    case 'B':
      return landingSpots[n]
    case 'M':
      return places[n]
    case 'H': {
      const town = hamlet(-7, -8)
      const place = villagePin(town)
      const { mill } = millPlots(town)
      return mill
        ? { ...place, x: mill.x + 36, z: mill.z - 39, yaw: Math.atan2(-36, -39), pitch: 0.249 }
        : place
    }
    case 'V':
      return bookOfNames().bicycles.find((q) => q.rack === 9600096)
    case 'A': {
      const o = streets().gardens.seats.find((o) => o.order > 0.531),
        pt = offset(o, 1.18, -0.06)
      return landing(card.title, 'Garden table', pt.x, pt.z, -o.a - 1.52, -0.48)
    }
    case 'R':
      return signAt(infrastructure().roads[0], 4943, 1, 'Starlight Bridge')
  }
}
