// The same walking destinations travel with a spoken recommendation,
// a pinned direction on the map and each of the canal transport stops.
import { global, beacon } from './book.js'
import { citrine } from './crosshall.js'
const { PI } = Math
export function landing(name, kind, x, z, yaw, pitch = 0) {
  return { ...global(x, z), name, kind, yaw, pitch, canal: true, local: true }
}
export const arcade = landing('Citrine Market', 'Fruit & flowers', citrine.x, -82.971, PI, 0.338)
export const watch = landing('Watch Light', 'Lighthouse', beacon.x, beacon.z + 11.172, 0, 0.314)
export const shipyard = landing('Plover Docks', 'Freight quay', -410.319, -591.665, -0.487, 0.48)
export const elmo = landing('Saint Elmo', 'Tide clock', -38.716, -214.157, 2.113, 0.68)
export const cathedral = landing('Cathedral', 'Stained glass', 255.312, -80.406, 3.092, 0.721)
export const launchSite = landing('Linen Island', 'Skiff landing', -125.219, -47.623, 1.246, 0.046)
export const westBank = landing('The Sluice', 'Bridge walk', -197.124, -169.517, 1.277, 0.217)
export const exchange = landing('Salt Exchange', 'Towers', 216.243, -457.321, 2.353, 0.794)
export const florist = landing('Tulip', 'Citrine • florist', -5.618, -62.411, 1.453, 0.143)
export const bakery = landing('Fen', 'Citrine • bakery', -8.111, -53.194, -1.472, 0.143)
export const tangerine = landing('Gold & Green', 'Citrine • grocer', -8.241, -62.02, -1.421, 0.108)
export const pips = [arcade, watch, shipyard, elmo, cathedral, launchSite, westBank, exchange]
export const invitations = [
  [
    arcade,
    'Every orange in that market came across the lake this morning. Smell the peel on your hands all day.',
  ],
  [watch, 'My dad loved the light at Watch. He could tell it from a star by counting the flashes.'],
  [shipyard, 'Stand by the yellow shunter at Plover and look up. A whole freight box goes over your head.'],
  [elmo, 'Both tide clocks keep good time. We’ll find out which one runs fast when we get a tide.'],
  [cathedral, 'On a sunny day the rose window goes almost white. Go back tonight for the blue.'],
  [
    launchSite,
    'My favourite run is right down the middle in a skiff. Keep to the high arches and mind the masts.',
  ],
  [westBank, 'We used to race paper boats here. My brother always folded a coin into the bottom of his.'],
  [exchange, 'The oldest salt sheds stood where those towers are now. My window faced west.'],
  [florist, 'The florists bring their cuttings in on the same boat I take to work. Try the scarlet ones.'],
  [bakery, 'If Fen has any rye left, take it. I’ve been getting up earlier every week.'],
  [tangerine, 'A wedge of that bitter orange goes in my coffee. I know how it sounds. Try it once.'],
  [
    watch,
    'Take the narrow bridge at Watch and look out to sea. On a clear day you can count the trestles.',
  ],
  [elmo, 'A red pin holds the hands on the old tower. It’s as big as my head.'],
  [launchSite, 'See the numbers on the lamps? That’s how the post gets round the islands. Start on Linen.'],
  [
    cathedral,
    'At the east end of the channel, just past the bell tower, the domes catch the last of the sun.',
  ],
  [shipyard, 'My aunt signs for cargo at Plover. She knows every ship by the colour of its funnel.'],
  [arcade, 'I like the sound in Citrine when it rains. The glass and the roof tiles play different notes.'],
  [bakery, 'The loaves in the back row are for tomorrow’s ferry crews. They make a good lunch.'],
  [florist, 'They grew the first flowers here under a skylight in an empty warehouse. Now look.'],
  [
    tangerine,
    'My grandfather used to count the tiles from the ferry to the fruit stand. Only way he’d let us go alone.',
  ],
  [exchange, 'When the lights come on at Salt Exchange you can read a book on the quayside.'],
  [westBank, 'Best spot to watch the boats is across the north wall. No wind on your collar.'],
]
export const traders = [
  [tangerine, 'Peaches sell first. I always save the ones with a bruise for jam.'],
  [watch, 'I have three boxes of lemons to send over to Watch. They make a good cordial there.'],
  [florist, 'I grow the sweet peas. Over at Tulip they make the arrangements.'],
  [bakery, 'We put a little of Fen’s old starter in our orange rolls. He gets the first one.'],
  [shipyard, 'Those are brass, all of them. They came out of a ship’s galley at Plover.'],
  [
    arcade,
    'I was planting pears on the far wall when they opened this place. Haven’t missed a market day since.',
  ],
  [cathedral, 'Every Sunday I take six packets of pasta east. There’s a long table behind the dome.'],
  [watch, 'The light keeper always asks for yellow. I put in one scarlet stem for luck.'],
  [tangerine, 'Try a drop of orange oil with the darker roasts. Two stalls over, on the other side.'],
  [arcade, 'My first batch of plum jam set so hard we sold it as candy. Still get asked for it.'],
  [
    cathedral,
    'There’s an ice house underneath the square over there. My grandfather delivered blocks by boat.',
  ],
  [
    launchSite,
    'My brother takes the empty bottles back across the cut in a little boat. Best job in the family.',
  ],
  [bakery, 'Fen uses my tomatoes on flatbread. He says they’re too sweet for sauce.'],
  [shipyard, 'I’m up when the first box comes off the coaster. The dough takes all morning to rise.'],
  [exchange, 'The blue glaze always comes out different. It’s the salt from the old exchange.'],
  [florist, 'I keep trying to trade a bucket of dahlias for those striped tulips. No luck yet.'],
]
