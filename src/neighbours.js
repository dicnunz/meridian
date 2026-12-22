import { clamp, hash, mod, smooth, wrap } from './land.js'

// Each line refers to a real place on the printed chart. Keep the place
// attached so players can take the speaker's directions with them.
const stories = [
  [
    'Haven Ridge',
    'My grandfather taught me to drive on Haven Ridge. The tractor’s still there, beside the barn.',
  ],
  [
    'Glasswater',
    'Try the causeway at Glasswater when the lights come on. You can see two towns, one in the lake.',
  ],
  [
    'Port Aurora',
    'My first job was on the waterfront at Port Aurora. I still go back for the view from the tower.',
  ],
  [
    'Larkspur Field',
    'Think you could reach the far seats at Larkspur Field? Best I’ve done is the third row.',
  ],
  ['Juniper Falls', 'We used to lean over the bridge at Juniper Falls and try to shout over the water.'],
  ['Solstice', 'When I was little I thought the skybridge at Solstice held the towers together.'],
  [
    'Cassini Hall',
    'The first time I saw Saturn was through the glass at Cassini Hall. I missed the last lift home.',
  ],
  [
    'Laurel Lane',
    'My sister just moved to Laurel Lane. She can watch the whole station on that little TV.',
  ],
  ['Helios Walk', 'I went up to Helios Walk yesterday. You should see how long a jump lasts up there.'],
  ['Marigold Downs', 'I’m heading out to Marigold Downs this weekend. The wheat’s almost ready to cut.'],
  [
    'Verdant Reach',
    'There’s a stretch of Verdant Reach where the trees hide the other side of the world. I like that.',
  ],
  ['Aurora Courts', 'I owe someone a rematch at the Aurora Courts. My backhand needs work.'],
  ['Signal room', 'You can hear more than static at the old receiver. Try the dial in the signal room.'],
  ['Sunfish Shoal', 'If you dive at Sunfish Shoal, try going very still. The fish swim right past you.'],
  ['Harbour Tram', 'I ride the Harbour Tram for the few seconds when the clouds are beneath my shoes.'],
  ['Sierra Tram', 'My mum takes the Sierra Tram twice a week. Still won’t stand on the glass.'],
  ['Lightwell Gallery', 'Take a photograph you like. You can put it up in the Lightwell Gallery.'],
  ['Juniper Books', 'When it rains I take a window seat at Juniper Books and watch the street.'],
  ['The Winter Garden', 'Sometimes I take my lunch to the Winter Garden. The leaves catch all the light.'],
  ['Copper Market', 'I should get over to Copper Market. I promised I’d bring something for dinner.'],
  ['Kestrel Heights', 'Kestrel Heights is where I go when I want to hear the wind.'],
  ['Haven Ridge', 'You can get up into the hayloft at Haven Ridge. Look for the ladder near the tractor.'],
  ['Laurel Lane', 'Whenever I pass Laurel Lane at dusk I like to see which lights come on first.'],
  ['Glasswater', 'My brother calls the Glasswater causeway the longest front porch in the world.'],
  [
    'Juniper Falls',
    'Follow the sound of the falls past the lake. You’ll hear it before you see the bridge.',
  ],
  ['Helios Walk', 'My old running club met up on Helios Walk once. We spent most of our time in the air.'],
  [
    'Larkspur Field',
    'I love the sound of a clean hit at Larkspur Field. There’s a moment before the crowd reacts.',
  ],
  [
    'Port Aurora',
    'Have you seen Port Aurora after rain? The traffic lights stretch halfway down the road.',
  ],
  ['Cassini Hall', 'My dad used to point out the rings from Cassini Hall. I never got tired of it.'],
  ['Verdant Reach', 'The best part of a walk in Verdant Reach is coming out into the light again.'],
  [
    'Lightwell Gallery',
    'I took a picture of my street last night. It’s going on the wall at the Lightwell Gallery.',
  ],
  ['Marigold Downs', 'When the air changes over Marigold Downs you can see a wave move through the wheat.'],
]
const gateStories = [
  [
    'Cassini Hall',
    'After the flight, try Cassini Hall at the other end of the station. Saturn fills the glass.',
  ],
  [
    'Helios Walk',
    'The lift ride feels light up here. Try a jump on Helios Walk and see how long you float.',
  ],
  ['Haven Ridge', 'My brother runs the farm on Haven Ridge. I still go back to help with the wheat.'],
  ['Alder Trail', 'I like a walk after a long flight. Take the path from Alder Trail down to the water.'],
]
const names = [
  [
    'Ben',
    'Omar',
    'Lee',
    'Evan',
    'August',
    'Rui',
    'Andre',
    'Francis',
    'Isaac',
    'Ken',
    'Leo',
    'Caleb',
    'Ari',
    'Dev',
    'Jon',
    'Rowan',
    'Amir',
    'Sam',
    'Ian',
    'Rafi',
    'Victor',
    'Drew',
    'Reed',
    'Oliver',
  ],
  [
    'Asha',
    'Min',
    'Robyn',
    'Eden',
    'Leila',
    'Val',
    'Hana',
    'Mari',
    'Emilia',
    'Sky',
    'Jun',
    'Lou',
    'Nia',
    'Fran',
    'Sasha',
    'Alice',
    'June',
    'Anita',
    'Jade',
    'Ana',
    'Kay',
    'Andrea',
    'Irene',
    'Alma',
  ],
]
const tau = 2 * Math.PI
const histories = new Map()
const delays = new Map()
let candidate = null,
  active = null
function canMeet(p) {
  return (
    (p.mode === 'walk' ||
      p.mode === 'tram' ||
      p.mode === 'rail' ||
      (p.mode === 'streetcar' && p.streetcar?.view === 0 && !p.streetcar.transfer)) &&
    !p.pod &&
    !p.scope &&
    !p.match &&
    !p.derby &&
    !p.lift &&
    !p.climb &&
    !p.tram?.outside &&
    !p.dive
  )
}
export function resetFocus(p) {
  candidate = null
  if (active && (!active.present || p.now < active.start || p.now > active.until || !canMeet(p)))
    active = null
  if (active) active.present = false
  if (delays.size) for (let [key, t] of delays) if (p.now < t || p.now > t + 27) delays.delete(key)
}
// A pedestrian can pause to greet a passer-by along the pavement.
// Return the lost seconds over a long stretch before the next crossing.
// The integral of the speed change is zero over the complete gesture.
export function walkDelay(seed, time) {
  if (!delays.size) return null
  const start = delays.get(seed)
  if (start === undefined) return null
  const s = time - start
  if (s < 0 || s >= 27) return null
  const ramp = 0.68,
    total = 5.1
  if (s < ramp) return { start, lag: (s * s) / (2 * ramp), speed: 1 - s / ramp }
  if (s < total) return { start, lag: s - ramp / 2, speed: 0 }
  if (s < total + ramp) {
    const f = (s - total) / ramp
    return { start, lag: total - 0.5 * ramp * (1 - f) * (1 - f), speed: f }
  }
  const recovery = 27 - total - ramp
  const t = (s - total - ramp) / recovery
  return { start, lag: total * (1 - t * t * (3 - 2 * t)), speed: 1 + (6 * total * t * (1 - t)) / recovery }
}
export function subjectKey(n, pose) {
  if (pose?.actor != null) return pose.actor
  if (pose?.seed != null) return pose.seed + 1
  if (pose?.shop != null) return 200000 + pose.shop * 53 + n
  const at = pose?.aboard
  return 8000000 + n + (at === 'tram' ? 1200 : at === true ? 800 : at === 'bench' ? 400 : 0)
}
export function listen(p, person, id, dx, vertical, dz, angle, pose, speed) {
  if (pose?.quiet || (p.streetcar ? pose?.cab !== p.streetcar.id : pose?.cab != null)) return
  if (!canMeet(p) || (pose?.aboard === 'tram') !== (p.mode === 'tram')) return
  const d = Math.hypot(dx, dz)
  if (d > 8) return
  const direction = mod(Math.atan2(-dx, -dz) - angle + Math.PI, tau) - Math.PI
  const seated =
    pose?.aboard ||
    (pose && !pose.walk && pose.role !== 'service' && pose.role !== 'maker' && pose.role !== 'vendor')
  const tilt = vertical - (seated ? 1.266 : 1.561)
  const locked = person === active?.key
  if (locked) {
    if (Math.abs(tilt) > 1.82) return
    const s = p.now - active.start
    active.present = true
    const settle = smooth(0.085, 0.682, s) * (1 - smooth(4.54, 5.379, s))
    const yaw = clamp(direction, -(seated ? 0.889 : 1.471), seated ? 0.889 : 1.471)
    const body = pose?.walk ? yaw * settle * (speed < 0.1 ? 0.594 : 0.138) : 0
    const face = clamp(yaw - body, -0.889, 0.889)
    return {
      s,
      settle,
      body,
      face,
      tilt: Math.atan2(tilt, d),
      seated,
      short: active.short,
      words: active.words,
    }
  }
  if (active || Math.abs(tilt) > 1.26 || d < 0.42 || d > 3.524) return
  if (Math.abs(direction) > (seated ? 1.705 : 2.241)) return
  const offset = mod(Math.atan2(dx, -dz) - p.yaw + Math.PI, tau) - Math.PI
  const y = Math.atan2(-tilt - 0.093, d) - p.pitch
  if (Math.abs(offset) > 0.318 || Math.abs(y) > 0.41) return
  const score = d + 8.2 * Math.abs(offset) + 2.108 * Math.abs(y)
  if (!candidate || candidate.score > score) {
    candidate = {
      score,
      id,
      key: person,
      short: !!seated || !!pose?.role,
      pause: pose?.pause,
      street: pose?.seed,
      role: pose?.role,
      seat: pose?.aboard,
      alias: pose?.alias,
      local: pose?.local,
    }
  }
}
export function speaker() {
  return active?.present ? active : null
}
export const inReach = () => !!candidate && !active
export function greet(p, places, hour, weather) {
  if (!candidate || active || !canMeet(p)) return null
  const { key, id, pause, street, short, seat, role } = candidate
  const chatted = histories.get(key) || 0
  const name = candidate.alias || givenName(id, key)
  const entries = stories
    .map(([name, line]) => [places.find((place) => place.name === name), line])
    .filter(([place]) => place && Math.hypot(wrap(p.x - place.x), p.z - place.z) > 160)
  if (!entries.length) return null
  const choose =
    chatted === 0 && (seat === 'tram' || seat === true)
      ? seat === 'tram'
        ? 'Sierra Tram'
        : 'Harbour Tram'
      : chatted === 0 && role === 'maker'
        ? 'Copper Market'
        : !chatted && weather >= 3
          ? 'Port Aurora'
          : null
  const fav = choose && entries.find(([place]) => place.name === choose)
  let k = (Math.floor(hash(key, 163, 347) * entries.length) + chatted) % entries.length
  const terminal = p.deck?.id === 'south' && !chatted
  const pick = terminal
    ? gateStories[role === 'crew' ? (id === 5 ? 0 : 1) : role === 'service' ? 3 : key % 4]
    : null
  const nearby = pick && places.find((q) => q.name === pick[0])
  const [place, line] =
    !chatted && candidate.local ? candidate.local : nearby ? [nearby, pick[1]] : fav || entries[k]
  const salutation =
    chatted % 3 === 1
      ? 'Hello again. '
      : hour < 11 && hour >= 5
        ? 'Morning. '
        : hour >= 18 && hour < 24
          ? 'Evening. '
          : 'Hi. '
  const words = salutation + line
  if (pause && street != null && !delays.has(street)) delays.set(street, p.now)
  active = {
    key,
    short,
    name,
    place,
    words,
    start: p.now,
    until: p.now + clamp(2 + words.length * 0.055, 6.25, 9.083),
    present: true,
  }
  p.waveAt = p.now
  histories.set(key, chatted + 1)
  candidate = null
  return active
}
function givenName(id, key) {
  const build = id % 4 === 1 || id % 6 === 2 || id % 6 === 5 ? 1 : 0
  return names[build][Math.floor(hash(key, 127, 39) * names[build].length)]
}
// The same person who normally takes orders can acknowledge a delivery.
export function thanks(p, words, place) {
  const id = 16,
    key = subjectKey(id, { role: 'service' })
  active = {
    key,
    short: true,
    name: givenName(id, key),
    place,
    words,
    start: p.now,
    until: p.now + 5.376,
    present: true,
  }
  p.talkingUntil = active.until
  candidate = null
}
export function remember() {
  if (!active || !active.present) return null
  active.pinned = true
  return active.place
}
