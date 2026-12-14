// A shelf of original Bellwether writing. The small illustrations use
// the same print plates that sit under the actual bookshop lights.
import { pin } from '../survey.js'
export const localSpot = (name, x, z, yaw = 0, pitch = 0, extra = {}) =>
  pin(name, 'Bellwether', x, z, yaw, pitch, { walkup: 1.91, ...extra })
export const leads = {
  lucent: localSpot('Lucent Camera Co.', 18.378, -21.231, 1.57, 0.038),
  paper: localSpot('The Daily Arc', -5.892, 26.947, -1.571, -0.17),
  post: localSpot('Parcel desk', -10.545, 26.29, 1.57, -0.135),
  platform: localSpot('Lakeside platform', -18.317, 2.231, -1.571, 0.032, { walkup: 3.38 }),
  cart: localSpot('Orchard fruit cart', -6.472, 7.761, -1.506, -0.109),
  fountain: localSpot('Orrery handwheel', 4.032, -0.279, 1.571, -0.156),
  book: localSpot('Mariner Books', -5.639, -20.162, -1.576, -0.162),
  lamp: localSpot('Upper gallery stairs', 12.434, -33.315, 3.14, 0.213),
  bakery: localSpot('Luna & Co.', 19.272, 21.876, 1.57, -0.117),
  sonata: localSpot('Palm Court music', -6.911, -2.631, -1.731, -0.112),
}
export const news = [
  {
    title: 'Back on the rails',
    author: 'Mara Tan  ·  Transport',
    sub: 'Garden line returns to the water after seven summers',
    art: 'rail',
    paragraphs: [
      'The first passenger through the gates this morning carried a small green ticket. Elsie Dore had bought it thirty years ago from her father, who worked on the old embankment. She was five then. She had never used it.',
      'At the platform a retired conductor produced the little brass punch he keeps on his key ring. The whole car cheered.',
      '“I’d forgotten how the rails sang just before we crossed Basin Bridge,” Dore said at the lake.',
      'Travel is free on the new line. Catch a car under the blue and yellow signs, west of the clock.',
    ],
    lead: 'platform',
  },
  {
    title: 'Winter citrus fair',
    author: 'Jon Wei  ·  Food',
    sub: 'A warm valley sends its first crop across the rim',
    art: 'visit',
    paragraphs: [
      'Nell Rao has lined up two hundred oranges by hand. “We turn the stems in. You want to stop one fruit bruising the next.”',
      'The fruit reached Bellwether in the small hours, packed in the sawdust of its own orchard. By breakfast, four crates had made it from the loading bay to the red and white awning in Palm Court.',
      'A few of the peels have gone to Luna & Co. for this afternoon’s batch of milk bread. Visitors can taste both at the fair.',
    ],
    lead: 'cart',
  },
  {
    title: 'The night watch',
    author: 'Mara Tan  ·  City',
    sub: 'A small wheel gives the court its evening sky',
    art: 'book0',
    paragraphs: [
      'For sixty years the planets above the fountain stood still. This week Ada Westing put the last pin through a bronze gear and gave her grandfather’s machine its first turn since the pumps went quiet.',
      'The mechanism taps the same pressure that lifts sixteen columns of water. It runs for thirty-six seconds on one wind.',
      'Westing left one instruction for visitors. “Stand between the clock and the bowl. The red wheel is just below your hand.”',
    ],
    lead: 'fountain',
  },
  {
    title: 'Music in Palm Court',
    author: 'Mina Flor  ·  Arts',
    sub: 'One tune for the journey, one for the way home',
    art: 'book7',
    paragraphs: [
      'The little tune before the departure bell has a second half. We know because Etta Rowan wrote it down in pencil, in the margin of a freight timetable.',
      'Last week Mariner Books found that timetable tucked into a copy of her Palm Court Songs. A tiny mark in the final bar tells the player to wait for the whistle of a train.',
      'Listen on the west side of the clock. The musicians there will take requests.',
    ],
    lead: 'sonata',
  },
  {
    title: 'A letter for the lake',
    author: 'The Exchange  ·  Notices',
    sub: 'The parcel desk is looking for local couriers',
    art: 'portrait',
    paragraphs: [
      'Every morning a new bundle of reading arrives at the station. Some goes straight into the hands of commuters. The rest travels a little further.',
      'The Daily Arc needs help carrying parcels to the traders, gardeners and boat crews around Bellwether. Ask at the numbered drawers on the back of this kiosk.',
      'A short round through the market makes a good first trip. Look for the red sign with the number twelve.',
    ],
    lead: 'post',
  },
]
export const library = [
  {
    title: 'The Half-Light',
    author: 'C. Rist',
    sub: 'A novel  ·  Chapter I',
    paragraphs: [
      'The last light went out in the house above us. We had learned the hour by its windows, all six of them, and we knew the order in which the woman went from room to room.',
      'I took my father’s field glasses out to the porch. Across thirty kilometres of air a pale figure stepped into the door. Against a white road I could just see an arm rise in greeting.',
      'I waved back. It was the first time it occurred to me that we were somebody’s sky.',
    ],
    lead: 'lamp',
  },
  {
    title: 'Citrus of the Ridge',
    author: 'J. Weir',
    sub: 'Field notes  ·  Plate XII',
    paragraphs: [
      'A ripe navel may still be green. In the warmer valleys the rind holds its colour long after the inside is sweet.',
      'Lift two of the same size and keep the heavier. Press a thumb against the skin by the stem. The scent you get on your hand comes from several thousand minute oil glands.',
      'The first trees here were carried as cuttings in damp cloth. One of those cuttings supplied the whole south orchard. A grower at the station will show you its fruit.',
    ],
    lead: 'cart',
  },
  {
    title: 'Under the Arch',
    author: 'Emil Llull',
    sub: 'Travels  ·  Bellwether',
    paragraphs: [
      'I arrived during the half hour when the upper gallery has all the light. A man leaned over the railing with a page of foolscap in his hand.',
      'He folded a boat and let it go. It fell in a slow spiral, struck the fountain, righted itself and sailed at an excellent pace into the spray.',
      'By the time I got upstairs the man was gone. The bench held a brass pencil sharpener, a pile of curled shavings and the first draft of a map.',
    ],
    lead: 'fountain',
  },
  {
    title: 'The Blue Mile',
    author: 'Isola Klein',
    sub: 'Poems  ·  The return',
    verse: true,
    paragraphs: [
      'The tide leaves small change on the steps,\na scatter of silver at the landing.',
      'When the car leans out over the lake\nwe can see where the rain has been.',
      'One blue mile of smooth water\nand a bright crease under the bridge.',
      'Across the aisle a child is drawing\nall the things she hopes are fish.',
    ],
    lead: 'platform',
  },
  {
    title: 'Aerial Survey',
    author: 'Survey Office  ·  No. 17',
    sub: 'How to read the land',
    paragraphs: [
      'On a clear day, find a straight avenue and follow it with your eyes. The first bend you see may belong to the land itself.',
      'The inhabited surface makes a circle a little over ninety-four kilometres around. Every two hundred and sixty-two metres along that circle, the direction you call up turns by a degree.',
      'At a station window, align the edge of a post with the distant road. Watch what happens as you walk to the other end of the gallery.',
    ],
    lead: 'lamp',
  },
  {
    title: 'The Green Room',
    author: 'May Leung',
    sub: 'Short fiction  ·  The apprentice',
    paragraphs: [
      'Every morning before the shutters came up, Jo put her ear to the warm face of the oven and listened. The loaves made a sound like a whole classroom writing with soft pencils.',
      '“That’s how you know they’re done?” I asked.',
      'She shook her head and pointed at the timer on the wall.',
      '“That’s how I know when to take them out. In a minute the first bus comes, and I won’t hear anything that quiet until tomorrow.”',
    ],
    lead: 'bakery',
  },
  {
    title: 'Rail Review',
    author: 'L. Imani  ·  Nº 33',
    sub: 'The line that came back',
    paragraphs: [
      'The garden platform has no turntable. Follow the twin steel lines out of the north gate and they swing west through the market. A broad curve brings the lake into view on the way to the quays.',
      'On the way home you pass the old foundry and a row of trees at Mill Park. By the time the central clock comes into sight, the car is pointing north again.',
      'For the longest view of the water, take a window on the outside of the loop.',
    ],
    lead: 'platform',
  },
  {
    title: 'Palm Court Songs',
    author: 'Etta Rowan',
    sub: 'A song for the evening car',
    verse: true,
    paragraphs: [
      'One bell to leave the garden,\ntwo to cross the stream.\nI kept a place beside me\nfor a friend I saw in dreams.',
      'The last car rounds the foundry.\nThe first lamp lights the square.\nI turn to lift your suitcase\nand I find you sitting there.',
      'Hold the final note until the whistle.',
    ],
    lead: 'sonata',
  },
].map((v, i) => ({ ...v, art: 'book' + i }))
