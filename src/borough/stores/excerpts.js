import { library, news } from '../../bell/market/library.js'
import { bound } from './ticket.js'

const samples = [
  [
    'At three in the morning my grandmother would lift the felt lid on the long case and I was allowed to breathe again. There it was, a single round pin in the middle of an enormous ring of brass.',
    '“This,” she said, “is all that’s keeping Wednesday from falling into Thursday.”',
    'She took it out and put it between my teeth while she reached for the oil. For a moment I had the whole week in my mouth.',
  ],
  [
    'If you have room for one box, build it the width of your window and deep enough to bury a dinner plate on edge. A narrow slat halfway along will keep the soil from bowing the front.',
    'I grow a row of chives against the glass. They are my gauge. The day they start to lean toward the kitchen I know it is time to clean the window.',
  ],
  [
    'On the east stair of the Exchange, find the spot on the rail where the brass is almost white. The foundry’s order book calls this part a return.',
    'The iron comes down in a long curve and turns back upon itself. Watch the hands of the people passing. Nearly everyone has to touch the bend.',
    'The rail went up a hundred years ago. They are still polishing it.',
  ],
  [
    'The small bird on the edge of the quay can look remarkably like a knot in the rope. Keep your glasses still and wait for it to run.',
    'When it stops, notice the white stitch above the eye. On the other shore the very same bird wears a black one. The boatmen will tell you which side raised it, though neither can say how it got across.',
  ],
  [
    'Walk 17 begins at the last light on the platform. Follow the outside of the curve until you reach the place where two trains appear to meet nose to nose.',
    'One is climbing toward the station. The other is three valleys away on the far side of the rim.',
    'Allow an extra quarter of an hour here. There is a bench.',
  ],
  [
    'The new palm came in on a freight trolley with a little envelope pinned to a leaf. Inside was a photograph of the room where it had grown up.',
    'We put the photograph on the wall of the potting shed. In the picture the window is open a hand’s breadth, so I arranged for a pane of the roof above its bed to be left open too.',
  ],
  [
    'The carriage was warm. Every seat held a folded coat and a pair of gloves, each pair tucked neatly under a sleeve. A ticket inspector was making his way down the aisle.',
    'He punched the tickets one by one, very carefully, and put them back in the breast pockets.',
    'When he got to me he looked up in surprise. “I thought you’d all got off,” he said.',
  ],
  [
    'XII  ·  Largo',
    'Leave the window open for this one. Hold the low note with your left hand until you hear something in the street answer it.',
    'Take that interval for the first chord. Keep it in your right hand all the way down the page.',
    'At the double bar, lift both hands. The room takes the rest.',
  ],
]
const issues = [
  news[0].paragraphs,
  [
    'The roast house at the top of the hill has found a use for the peel left over after the citrus fair. In the last minute before the beans go out to cool, the roaster drops a twist of it into the drum.',
    'Our correspondent ordered two cups, then stayed for a third in the interest of accuracy.',
  ],
  [
    'The first copies of the new posters came off the press at noon yesterday. A mistake in the blue block gave the lake a second horizon.',
    'The artist liked it so much she asked the printer to leave it in. There are twenty copies, all numbered in pencil on the back.',
  ],
  [
    'At six tomorrow morning the first car will carry sixty bulbs in clay pots from the nursery to the Exchange. Regular passengers are welcome to help unload.',
    'If you get there early, take a seat by a window. The driver has promised to slow down for the first glimpse of the water.',
  ],
]
export function sampleText({ kind, variant }) {
  if (kind === 'newspaper') return issues[variant % 4]
  if (bound(kind)) {
    const n = variant % 16
    return n < 8 ? library[n].paragraphs : samples[n - 8]
  }
}
