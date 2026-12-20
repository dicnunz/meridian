import { millPlots } from '../mill/plots.js'
import { townName, elevator, labels } from '../mill/works.js'
// A short local walk is one possible answer to a greeting here.
// Pins land in front of the actual display the person remembers.
import { point, lots } from './lots.js'
import { pigments, doorway } from './shell.js'
import { shopping } from './trade.js'
import { subject } from './showcase.js'
import { hash } from '../land.js'

const windows = {
  print: [
    'I got a Saturday job at @ when I was sixteen. I had to carry those books in when the sun got too bright.',
    'Look in the window at @. I learnt to read by sounding out the words on those covers.',
    'My brother works at @. Never finishes a book. He reads the last page first and puts it back.',
    'We used to queue at @ for the morning edition. By the time you got a copy you knew all the news.',
  ],
  album: [
    'My first wages went straight to @. Bought a record two months before I could afford a record player.',
    'If you go by @, have a look at the sleeves. My wife used to paint them on our kitchen table.',
    'Somewhere in that window at @ is a record with me on it. Three notes on the piano.',
    'You know the tune the band plays in the park? I had to hum it to the man at @ to get a copy.',
  ],
  pantry: [
    'Every time I pass @ I remember the old shop. It was half the size and it always smelt of cloves.',
    'Mum sends me to @ for one thing and I come back with a week’s shopping.',
    'Don’t let me go past @ again. I’ve got a cupboard full of those tins already.',
    'My dad reckons he could stack the shelves at @ in half the time it takes me. I’d like to see him try.',
  ],
  music: [
    'I gave my mother a set like the one you’ll see at @. She still tunes it by ear.',
    'On a clear night we get stations from both ends of the valley. Mine’s an old radio from @.',
    'The twins at @ can mend any radio here. One takes it apart and the other puts it together.',
    'Follow the aerials in the window at @. We used a bit of wire like that to hear the first launch.',
  ],
  silk: [
    'My mother made her wedding dress from a bolt of cloth she saw at @. That’s why I always stop and look.',
    'Some of that cloth at @ comes from the looms over at Foundry Lane.',
    'I remember carrying a tailor’s dummy all the way home from @. People kept wishing it a good morning.',
    'I’ve been meaning to call at @. My son’s grown another inch since we had those trousers taken up.',
  ],
  florist: [
    'I bought a little plant in a pot at @. It’s halfway up the wall of the house now.',
    'You see those little pots at @? You should see the roots when you take the plants out.',
    'My first date ended outside @. We were still talking when they came to water the plants next morning.',
    'If you look in at @, those little pots come from a kiln at the other end of the station.',
  ],
  poster: [
    'I used to change the posters at @. Take a look. I think they’ve finally got them hanging straight.',
    'I’ve got one of the old prints from @ over my bed. Paid a week’s pocket money for it.',
    'Stop for a minute outside @. The posters are lovely once you’re close enough to see the ink.',
    'We used to draw the posters at @ on the pavements after school. They’d last till the next rain.',
  ],
}
export function invitation(b) {
  const c = pigments(b)
  const name = shopping[c.stripe - 400]
  const kind = subject(c.stripe)
  const { x, z } = point(b, doorway(b, c), b.d * 0.5 + 2.813)
  const yaw = Math.atan2(-b.b, b.a)
  return { x, z, yaw, pitch: -0.07, name, walkup: 3.76, kind: 'Shop window', trade: kind }
}
export function millDoor(p, b) {
  const { brand, hall } = elevator(b)
  const { x, z } = point(b, hall.x + 5.173, 16.398)
  const name = labels[brand][0].toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
  return {
    x,
    z,
    yaw: Math.atan2(-b.b, b.a),
    pitch: 0.1,
    name,
    walkup: 3.92,
    kind: 'Mill office',
    town: townName(p),
  }
}
export function tip(plan, x, z, actor) {
  const select = hash(actor, 186)
  if (select < 0.271) return null
  const district = plan.mill ? millPlots(plan) : lots(plan)
  if (district.mill && select > 0.672) {
    const place = millDoor(plan, district.mill)
    const sayings = [
      'We painted that sign over at @ one summer. Had to lower our brushes on a bit of string to get them washed.',
      'Just follow the double yellow lines through %. You’ll see the towers of @ before you hear the fans.',
      'I had the first shift at @ for eleven years. You could tell what field a load came from by the colour of the dust.',
      'I’d give you directions, but in % we just say how far things are from the mill.',
      'Dad used to make a seesaw out of a plank and a sack of flour. He was the man on the scales at @.',
      'I used to cycle down to @ in the mornings. Forty minutes back up the hill with a sack on the rack.',
      'We played hide and seek behind the silos at @. Grown-ups always gave us away.',
      'Take a look at the ladders on those silos. My daughter used to go up there to watch the rains come through.',
    ]
    return [
      place,
      sayings[Math.floor(hash(actor, 4189) * sayings.length)]
        .replace('@', place.name)
        .replace('%', place.town),
    ]
  }
  const plots = district.plots
  let right,
    score = Infinity
  for (let b of plots) {
    if (b.kind !== 'shops') continue
    const d = (x - b.x) ** 2 + (z - b.z) ** 2
    if (d < 14 * 14 || d > 614 * 614) continue
    const f = d + hash(actor, b.seed, 14) * 25148
    if (f < score) {
      right = b
      score = f
    }
  }
  if (!right) return null
  const place = invitation(right)
  const line = windows[place.trade][Math.floor(hash(actor, right.seed, 542) * 4)]
  const title =
    place.name === place.name.toUpperCase()
      ? place.name.toLowerCase().replace(/\b\w/g, (k) => k.toUpperCase())
      : place.name
  return [place, line.replace('@', title)]
}
