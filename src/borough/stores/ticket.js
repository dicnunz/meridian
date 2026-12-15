import { jackets } from './titles.js'

// Small labels that the merchants keep by the register. The numbers
// correspond to the variants actually printed by the press.
export const editions = [
  'Orbit',
  'Orchard',
  'Viaduct',
  'Lakeside',
  'Survey',
  'Hillside',
  'Garden Line',
  'Dusk',
]
export const stocks = ['Lucent 400', 'Lucent 200', 'Argent 100', 'Nocturne 800']
export const hands = ['Dawn', 'Westing', 'Rim Works', 'Tempo']
export const newsprint = ['The Daily Arc', 'Cup & Saucer', 'Paper & Tin', 'Tracks']
const ties = ['Cotton No. 21', 'Basin linen', 'Crown twill', 'Glove silk']
const estate = [
  'Briar',
  'Fern Hollow',
  'Golden Hour',
  'Ridgeline',
  'Valley',
  'Pear & Fig',
  'Red Leaves',
  'Oriole',
]
const beans = ['Boulevard', 'West Rim', 'Ash & Oak', 'Vista Oro']
const tea = ['Golden lemon', 'Luna vanilla', 'Milk bread', 'Malt & oats']
const shelf = {
  espresso: [
    'Lever machine',
    'Copper & enamel',
    'Two handles, one boiler. When the pressure comes up the cups rattle on their little brass rail. You can hear it through the front door.',
  ],
  rangefinder: [
    'Rangefinder',
    '35 mm · Chrome',
    'A thin red line around the shutter helps you find it in the dark. Line up the two images in the little window and squeeze gently.',
  ],
  reflex: [
    'Reflex camera',
    '35 mm · Black enamel',
    'The mirror lifts for an instant. I like the tiny gap in the view while the negative catches up with the world.',
  ],
  tripod: [
    'Field camera',
    'Folding tripod',
    'We left the legs long enough to see over a parapet. The survey crews put a white mark on the front foot to find it in tall grass.',
  ],
  telephoto: [
    'Long lens',
    'Coated optical glass',
    'Useful for portraits across a crowded platform. For a different kind of portrait, aim straight overhead on a clear day.',
  ],
  contactPrint: [
    'Contact print',
    'Silver paper',
    'Made by pressing the negative against damp paper under glass. Each copy has a slightly different border.',
  ],
  slideCase: [
    'Slide case',
    'Grain leather · Brass',
    'My father kept a row of these in the hall. He could tell a year by the colour of the leather.',
  ],
  mantel: [
    'Mantel clock',
    'Eight-day movement',
    'On the old line every station keeper wound one of these on Monday. That extra day was for snow.',
  ],
  alarm: [
    'Bedside clock',
    'Spring alarm',
    'The bells are tuned just far enough apart to make the air between them tremble. A favourite of very early risers.',
  ],
  cider: [
    'Orchard press',
    'First pressing',
    'The first fruit goes straight from the fruit shed to the press. We hang the date on a string from the neck until the bottles are cool.',
  ],
  reserve: [
    'Cellar reserve',
    'Dark glass',
    'A thicker glass keeps the light out. Held against the window it turns the whole street a deep green.',
  ],
  preserve: [
    'Orchard jar',
    'Small batch',
    'The last of the orchard fruit, simmered down in a shallow copper pan. Warm the spoon under the tap first.',
  ],
  coffeeTin: [
    'Coffee tin',
    'Rolled seam',
    'We buy back the empty tins. A surprising number seem to end up full of buttons.',
  ],
  teaTin: [
    'Pantry tin',
    'Lidded stoneware',
    'Lift the lid slowly. A little cloud of ground spice usually comes up with it.',
  ],
  paperBag: [
    'Coffee parcel',
    'Folded paper',
    'We fold the top twice. One more turn each morning will keep the air out as the bag empties.',
  ],
  cup: [
    'Caffè latte',
    'House pour',
    'The first one of the morning goes to the driver who brings the milk. By the time it cools the next car is coming round the bend.',
  ],
  blackCup: [
    'Demitasse',
    'Turned stoneware',
    'Try the handle with just one finger. We changed the curve four times to keep a full cup level.',
  ],
  handmill: [
    'Coffee mill',
    'Hand crank',
    'There’s a little drawer for the grounds. Our neighbours used to bring their beans in every morning just to use this one.',
  ],
  pressPot: [
    'Table press',
    'Mesh plunger',
    'Five minutes by the clock. Push the plunger slowly when the last grounds have sunk below the surface.',
  ],
  loaf: [
    'Country loaf',
    'Hearth baked',
    'The flour in the scoring keeps its pale colour when the crust opens. Every baker in town has a signature cut.',
  ],
  rye: [
    'Dark rye',
    'Long ferment',
    'Slice this one thin. The sour starter came down on the first train to Bellwether in a chipped blue jar.',
  ],
  baguette: [
    'Long loaf',
    'Steam oven',
    'We keep a basket by the door for people catching the early car. Sometimes they leave both ends in the paper.',
  ],
  roll: [
    'Morning spiral',
    'Peel & spice',
    'Roll the dough toward you so the seam ends up underneath. The dark bit in the very middle is the best part.',
  ],
  cake: [
    'Celebration cake',
    'Butter cream',
    'My aunt always cuts the first slice with the back of the knife. She says it keeps the party going longer.',
  ],
  tart: [
    'Fruit tart',
    'Short pastry',
    'The fruit changes every few days. The little pastry shell comes out of the same tin we’ve always used.',
  ],
  hamper: [
    'Market hamper',
    'Plaited willow',
    'The damp willow bends around a wooden form. Once the basket dries the form comes out in three pieces.',
  ],
  milkLoaf: [
    'Milk bread',
    'Pan loaf',
    'Two rises and a brush of milk. The family who taught us used to leave one on every doorstep on the last day of winter.',
  ],
  carafe: [
    'Table carafe',
    'Slip glaze',
    'Hold it low on the neck. The slight flare at the lip keeps the last drop off your tablecloth.',
  ],
  bowl: [
    'Footed bowl',
    'Wheel thrown',
    'A thumb leaves a hollow under the foot as the piece comes off the wheel. I look for it when I pick one up.',
  ],
  teapot: [
    'Round teapot',
    'Glazed stoneware',
    'The potter tests every spout with a cup of cold water. A pot that dribbles goes home with the apprentice.',
  ],
  urn: [
    'Shouldered urn',
    'Fired clay',
    'The shoulders close a little in the heat. The second firing brings out the colour in the bands.',
  ],
  vase: [
    'Stem vase',
    'Studio pottery',
    'The narrow neck holds a single flower upright. Fill it halfway to bring the weight down into the foot.',
  ],
  lantern: [
    'Coach lantern',
    'Brass cage',
    'A little version of the lights that used to hang on the last car of the ridge train. I keep one on my stairs.',
  ],
  libraryLamp: [
    'Reading lamp',
    'Desk series',
    'We made the first pair for two sisters who shared a desk and disagreed about when to go to sleep.',
  ],
  shade: [
    'Table lamp',
    'Silk shade',
    'Turn the seam towards the wall. The light through the silk makes even a blue room feel warm.',
  ],
  opal: [
    'Opal lamp',
    'Milk glass',
    'The glassmaker rolls a second layer over the first. Look for the line where the two meet near the socket.',
  ],
  aloe: [
    'Aloe',
    'Succulent',
    'Give this one a very bright window and let the soil dry right out. The little shoots around the base make good presents.',
  ],
  bouquet: [
    'Market bouquet',
    'Seasonal cuttings',
    'The florist brings the stems in wrapped in yesterday’s paper. A little fresh water buys you another day or two.',
  ],
  poppies: [
    'Poppies',
    'Glasshouse blooms',
    'The petals came out crumpled like tissue this morning. They’ll be wide open by the time you get home.',
  ],
  daisies: [
    'Daisies',
    'Field flowers',
    'We keep a row of them by the till. Children count the petals and ask for the one with the most.',
  ],
  bay: [
    'Dwarf orange',
    'Clipped standard',
    'Turn the pot a quarter turn each week so the crown grows evenly. The zest of one fruit will scent the whole kitchen.',
  ],
  palm: [
    'Parlour palm',
    'Nursery grown',
    'A cousin of the tall palms at the Exchange. Wipe the dust from each frond with a damp cloth once a week.',
  ],
  straw: [
    'Summer boater',
    'Plaited straw',
    'The first batch was meant for the lake crews. Then the passengers saw them and wanted their own.',
  ],
  fedora: [
    'Soft hat',
    'Pressed felt',
    'Pick it up by the brim. If you keep pinching the crown in the same place the felt will remember.',
  ],
  bolt: [
    'Pattern roll',
    'Printed cloth',
    'Follow a line to the edge of the roll. The little marks at the selvage tell the printer when the colours are in register.',
  ],
  bundle: [
    'Cloth bundle',
    'End of the bolt',
    'We put these aside for people who mend things. One will cover two elbows, or a very small window.',
  ],
  spool: [
    'Thread spool',
    'Dyed yarn',
    'Choose a thread a shade darker than the cloth. Pulled tight, it catches the light along every stitch.',
  ],
  shirt: [
    'Work shirt',
    'Cut & sewn',
    'We sew a little extra cloth into the back so you can reach up to the luggage rack without pulling the cuffs tight.',
  ],
  checkShirt: [
    'Pattern shirt',
    'Printed cotton',
    'The pattern continues across the front placket. It takes a little more cloth and a very steady hand.',
  ],
  mannequin: [
    'Dress form',
    'Tailor’s stand',
    'The pattern cutters measure from the little mark at the nape. Most of the coats on this street began on one of these.',
  ],
  sewingMachine: [
    'Crown machine',
    'Cast iron',
    'Turn the wheel toward you for the first stitch. Our old one still hums in time with the tram going past.',
  ],
  cardRack: [
    'Postcard set',
    'Six views',
    'The first cards were sold under the station clock. Travellers would write with the card balanced on a suitcase.',
  ],
  newspaper: [
    'Morning paper',
    'Street edition',
    'The first copies arrive at the Exchange before sunrise. There’s usually a puzzle on the back page.',
  ],
  film: [
    'Film',
    '35 mm · 36 exposures',
    'Keep the little box end in the slot on the camera back. It saves a lot of guessing when you pick it up next week.',
  ],
  textile: [
    'Thread packet',
    'Haberdashery',
    'The wrappers go into a drawer under the counter. People bring scraps in to match the colours years later.',
  ],
  beans: [
    'Coffee beans',
    'Whole bean',
    'Put a few beans in your palm and rub them between your fingers. The warm ones tell you more about the roast.',
  ],
  carton: [
    'Pantry box',
    'Dry goods',
    'We still use the tall boxes. The shelf at the back of the bakehouse was built to fit them.',
  ],
  landscape: [
    'Landscape',
    'Framed edition',
    'This one came off the press in four passes. The last block puts the dark shapes in the foreground.',
  ],
  poster: [
    'Travel poster',
    'Letterpress',
    'The transit office asked for something you could recognise on the far side of a platform. The painter came back with eight.',
  ],
  easel: [
    'Study on easel',
    'Artist’s proof',
    'The printer keeps the first copy of each view under the little brass clip until the whole edition is dry.',
  ],
}
export const bound = (kind) =>
  kind === 'book' || kind === 'upright' || kind === 'flatBook' || kind === 'folio'
const prints = new Set(['poster', 'easel', 'landscape', 'contactPrint'])
const variantLabel = {
  mantel: hands,
  alarm: hands,
  film: stocks,
  newspaper: newsprint,
  cider: estate,
  reserve: estate,
  preserve: estate.slice(0, 4),
  coffeeTin: beans,
  paperBag: beans,
  beans,
  teaTin: tea,
  carton: tea,
  bundle: ties,
  bolt: ties,
  textile: ties,
  poster: editions,
  easel: editions,
  landscape: editions,
  contactPrint: editions,
}
const shades = {
  espresso: 1,
  rangefinder: 2,
  reflex: 2,
  tripod: 2,
  telephoto: 2,
  slideCase: 12,
  loaf: 6,
  rye: 6,
  baguette: 6,
  roll: 1,
  tart: 1,
  cake: 1,
  hamper: 1,
  milkLoaf: 1,
  handmill: 1,
  pressPot: 1,
  cardRack: 1,
  sewingMachine: 1,
  checkShirt: 4,
  poppies: 5,
  bouquet: 5,
  daisies: 1,
}
export function titleOf({ kind, variant }) {
  if (bound(kind)) return jackets[variant % 16][0]
  const set = variantLabel[kind]
  if (set && (kind === 'film' || kind === 'newspaper' || prints.has(kind))) return set[variant % set.length]
  return shelf[kind][0]
}
export const edition = ({ kind, variant }) => (bound(kind) ? 'volume' + (variant % 16) : kind)
export function shelfKey({ kind, variant }) {
  if (bound(kind)) return edition({ kind, variant })
  const n = variantLabel[kind]?.length || shades[kind] || 12
  return kind + (variant % n)
}
export function byline({ kind, variant }) {
  if (bound(kind)) return jackets[variant % 16][1]
  if (kind === 'film') return ['Daylight', 'Sunset', 'Fine grain', 'Fast colour'][variant % 4] + ' · 35 mm'
  if (prints.has(kind)) return shelf[kind][0] + ' · ' + shelf[kind][1]
  const set = variantLabel[kind]
  return (set ? set[variant % set.length] + ' · ' : '') + shelf[kind][1]
}
export function annotation({ kind, variant }) {
  return (bound(kind) ? jackets[variant % 16] : shelf[kind])[2]
}
