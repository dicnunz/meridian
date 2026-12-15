import { hash } from '../land.js'

const cityTalk = [
  [
    'The gallery looks best when someone’s playing upstairs. I used to take my drawing book and sit by that window.',
    'At Lightwell I always start at the other end of the room. You see something different walking back.',
    'My dad hung his first picture at Lightwell. The woman next door still has it.',
    'Walk slowly through the gallery. You can hear the sound change as you come off the steps.',
  ],
  [
    'I’ve been buying the same atlas from Juniper every few years. I like seeing which streets have appeared.',
    'My kid fell asleep on the steps of Juniper once. Woke up holding his book on the right page.',
    'Try Juniper Books. The owner gave me my first box of pencils to get me through drawing school.',
    'They had to move a whole row of books at Juniper when I was little. Found my lunch box behind them.',
  ],
  [
    'My first flat was opposite the Winter Garden. White curtains, full of morning light.',
    'They let us take cuttings at the Winter Garden one spring. Mine’s up to my kitchen ceiling.',
    'When the weather turns I walk home through the Winter Garden. You can come out the other side.',
    'Try the Winter Garden. When the lamps come on the shelves look like a row of little stages.',
  ],
  [
    'Copper Market used to be my morning walk before work. I kept the walk when I retired.',
    'My brother worked the first shift at Copper Market. Came home every day smelling of coffee.',
    'Try Copper Market. I can still hear the old manager singing to the early customers.',
    'We used to race to the steps at Copper Market. Last one there carried the shopping home.',
  ],
]
const view = [
  'Look for the lift at the market end of the hall. On a clear day you can see the streets climbing above your head.',
  'My friend and I go up to the roof when the street lamps switch on. You can watch the whole block come to life.',
  'Try the lift if you get a minute. All that traffic down here fits in the palm of your hand from the roof.',
  'Go up to the garden on the roof. You can count the other gardens from up there.',
]
export function tradingTips(town, x, z, actor) {
  const r = hash(actor, 1829)
  if (r < 0.239) return null
  let d,
    weight = 1e9,
    side = 1
  for (let w of town.wards) {
    if (!w.entry) continue
    let s = w.z > z ? -1 : 1
    let v = w.z + s * (w.toe + 1.476)
    if ((x - w.x) ** 2 + (z - v) ** 2 < 625) continue
    let candidate = (x - w.x) ** 2 + (z - v) ** 2 + hash(w.id, actor, 38) * 46247
    if (r > 0.63 && w.entry.lift) candidate *= 0.431
    if (candidate < weight) {
      d = w.entry
      weight = candidate
      side = s
    }
  }
  if (!d) return null
  const roof = d.lift && r > 0.682
  const place = {
    x: d.a,
    z: d.b + side * (d.ends[0].toe + 1.342),
    yaw: side > 0 ? 0 : Math.PI,
    pitch: 0.027,
    walkup: 4.17,
    name: d.name,
    kind: roof ? 'Garden lift' : 'Arcade',
  }
  let line = (roof ? view : cityTalk[d.kind])[(actor + d.key) % 4]
  if (roof && (actor + d.key) % 4 === 0 && d.kind !== 3)
    line =
      'Look for the lift at ' +
      d.name +
      '. On a clear day you can see the streets climbing above your head.'
  return [place, line]
}
