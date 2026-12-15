// Directions from residents. A suggestion carries the same waypoint
// as the shop sign, the platform guide or the lift over the courtyard.
import { leads } from '../../bell/market/library.js'
import { bell } from '../../bell/survey.js'
import { rooms, stopOutside } from '../suites/census.js'
import { waypoint } from '../stores/directory.js'
import { hash } from '../../land.js'
const { floor } = Math
const homes = [
  'The book in the Bindery has a stain on page three. My daughter tried to press a flower in it.',
  'I’d go up to Hearth & Vine if I were you. You can watch a whole train go under the glass.',
  'All my pots end up at Wild Briar. There’s a shelf under the citrus tree that gets the best light.',
  'We slept over at Woven House once. From the upstairs bed you can tell the hour by the shadows.',
  'The first one home at Cedar Hill puts the kettle on. Just listen for the whistle.',
  'Do me a favour at Lantern Court. Switch the lights off and look out at the city for a minute.',
  'My uncle made the clocks at the Pendulum. Turn the hands up there and the whole city follows.',
  'There’s a good mirror upstairs at Silk & Worsted. Take your new coat up for a look.',
  'I’d keep that bowl in the cabinet at Clay Works. The morning light brings out the blue in a glaze.',
  'I lost a whole afternoon reading at Starlight. The big chair’s far too comfortable.',
  'Try the little camera in Silver Salt. Look for a frame by the window to hang your print.',
  'Up at the Atelier, put on First Bloom for me. My sister wore that record right through.',
]
const trains = [
  'I’ve had the controls all the way round from Central. The hard part is stopping right by the mark.',
  'The shortest run I know is out of Central. Get off one stop along at North Gate.',
  'I buy flowers for Mum on the way to Glass Market. When she sees a train coming she puts water on for tea.',
  'Basin Bridge was the end of the line when I was little. Now we ride right on down to the water.',
  'I propose we both call in sick and catch a car to the Quays. You can see the water from your seat.',
  'My first shift was at Foundry Lane. I’d finish in time to see the sun on the glass going home.',
  'If you’re learning to drive, try the climb out of Mill Park. Watch your speed coming into the curve.',
  'Mind the bend at Exchange Square. You’ll want to get up before the train gets to the big clock.',
]
const station = [
  ['cart', 'My boy grew the oranges you’ll see on the cart in Palm Court. Ask for a slice.'],
  ['post', 'I did a parcel round for Ivo and came back knowing the whole station by heart.'],
  ['book', 'We used to leave notes in the books at Mariner. We were both too shy to talk.'],
  ['lamp', 'I like to sit upstairs in the station. Look down when the train comes in.'],
  ['fountain', 'It takes just one turn of the big handwheel to set all the planets going.'],
  ['sonata', 'When my wife plays the piano in Palm Court, I take the long way home to hear the end.'],
  ['lucent', 'I took a picture of the Quays in a storm. Lucent printed it for me while I waited.'],
  ['bakery', 'Try the bread at Luna while you’re out. I’ve already been twice today.'],
  ['paper', 'That story on the front page at the station is true. I was there when they opened the gates.'],
  ['platform', 'Try sitting up front next time you take a streetcar. They’ll even let you ring the bell.'],
]
const traders = [
  'They let you read a page before you decide.',
  'I collect the bottles. Hold one up to the light and turn it round.',
  'They’ll wrap the flowers for you to take home.',
  'Go and look at the weave up close. I used to work one of those looms.',
  'If you haven’t had breakfast, save room for something from the oven.',
  'I always stop outside to see what’s lit up in the window.',
  'That’s where I go to set my watch.',
  'Try something on before you leave. They made the clothes for half the street.',
  'Pick up a bowl and turn it over. I can tell who made it by the foot.',
  'Order a cup for the walk. It’s a long way to the far side of town.',
  'They’ll put a camera in your hands if you want to try one.',
  'See the pictures while you’re here. I keep finding new things in them.',
]
export function directions(directory, platforms) {
  // One small list per trade. Sort by the actual door position, never
  // the building centre (the two can be on opposite streets).
  let guilds
  function shop(actor, x, z) {
    if (!guilds) {
      guilds = traders.map(() => [])
      for (let r of directory.index()) guilds[r.trade].push(r)
    }
    const trade = floor(12 * hash(actor, 3271))
    let best,
      distance = Infinity
    for (let r of guilds[trade]) {
      const d = (r.place[0] - x - bell.x) ** 2 + (r.place[1] - z - bell.z) ** 2
      if (d > 16 * 16 && d < distance) {
        distance = d
        best = r
      }
    }
    if (best) return [waypoint(best), 'Have you been to ' + best.name + '? ' + traders[trade]]
  }
  return function story(actor, x, z) {
    const u = hash(actor, 3711)
    const k = hash(actor, 5684)
    if (u < 0.38 && directory) {
      const suggestion = shop(actor, x, z)
      if (suggestion) return suggestion
    }
    if (u < 0.61 && rooms.length) {
      const r = rooms[floor(k * rooms.length)]
      return [stopOutside(r), homes[r.trade]]
    }
    if (u < 0.81 && platforms.length) {
      const i = floor(k * platforms.length)
      return [platforms[i], trains[i]]
    }
    const [key, words] = station[floor(k * station.length)]
    return [leads[key], words]
  }
}
