// The Meridian Motor Club closes one carriageway for each run. The
// gates are in chainage metres on the real network. The fastest times
// and the ghost both use the axle centre, independent of camera pose.
import { run, gapAlong } from '../itinerary.js'
import { exitId } from '../guideposts.js'
import { pose, bearing } from '../tape.js'
import { stripes } from '../plans.js'
import { clamp } from '../../land.js'

const { max } = Math
export const names = ['Left', 'Middle', 'Right', 'Branch', 'Bend', 'Finish']
export const penalties = 3
export const badges = ['Finished', 'Bronze', 'Silver', 'Gold']
export const badgeInk = ['#d8dfdf', '#df9962', '#c4e0ed', '#ffd66e']
export const number = (i) => String(i + 1).padStart(2, '0')

function section(id, start, dir, length) {
  return run(id, start, dir, length, 6.4)
}
// Link a start and finish apron by one or more real ramps. The short
// paired loops are separated by a through road of only 179 m. Store
// the turn on the approach so displays never mistake a near-side A
// exit for the B ramp on the far side of the same junction.
function via(net, before, links, after) {
  const legs = []
  let previous
  for (let id of links) {
    const l = net.lanes[id].link,
      a = l.from
    const start = previous ? previous.s : a.s - a.side * before
    const length = previous ? gapAlong(a.road, start, a.s, a.side) : before
    const g = run(a.route, start, a.side, length, previous ? 16 : 6.4, !!previous, true)
    g.exit = exitId(l)
    g.branch = id
    g.turn = l.kind
    g.destination = l.to.road.course.code
    legs.push(g, run(id, 0, 1, l.lane.len, 0))
    previous = l.to
  }
  legs.push(run(previous.route, previous.s, previous.side, after, 16, true, false))
  return legs
}

function make(index, name, sub, caption, hour, weather, legs, early, late = []) {
  const gates = [],
    closed = []
  let total = 0
  const add = (at, lane) => {
    const section = legIndex(legs, at)
    const leg = legs[section]
    gates.push({
      i: gates.length,
      at,
      lane,
      section,
      narrow: lane <= 2,
      // Full-width splits on single lanes, plus a chequered finish.
      offset: lane <= 2 ? stripes[lane] : lane === 3 ? 15.96 : lane === 4 ? 0 : 6.41,
      width: lane === 5 ? 11.39 : lane === 3 ? 4.81 : lane === 4 ? 4.17 : 3.481,
      code: lane === 3 ? leg.exit : '',
    })
  }
  for (let leg of legs) {
    leg.at = total
    total += leg.length
    closed[leg.id] = (closed[leg.id] || 0) | (leg.dir === 1 ? 1 : 2)
  }
  for (let [d, lane] of early) add(d, lane)
  for (let g of legs) {
    if (g.exit) add(g.at + g.length - 12, 3)
    else if (g.id >= 4) add(g.at + g.length * 0.513, 4)
  }
  for (let [d, lane] of late) add(legs.at(-1).at + d, lane)
  add(total, 5)
  return {
    index,
    name,
    sub,
    caption,
    hour,
    weather,
    gates,
    closed,
    plan: { legs, from: null, to: null, slot: 1, distance: total },
  }
}
export function courses(net) {
  return [
    make(
      0,
      'First light',
      'Starlight Bridge',
      'Follow the light gates over the sound. Tap left or right to switch lanes. Each miss costs three seconds.',
      6.91,
      0,
      [section(0, 4630, 1, 1900)],
      [
        [221, 1],
        [530, 0],
        [887, 1],
        [1255, 2],
        [1597, 1],
      ],
    ),
    make(
      1,
      'Scarlet wings',
      'Red Sail Sound',
      'Run west into the evening light. Shift across two lanes in one move before the main span.',
      17.76,
      1,
      [section(2, 63120, -1, 2625)],
      [
        [223, 1],
        [493, 2],
        [845, 0],
        [1113, 1],
        [1338, 2],
        [1621, 1],
        [1928, 0],
        [2304, 2],
      ],
    ),
    make(
      2,
      'True north',
      'Northway · Polar turn',
      'Stay on the inside of the great northern bend. Lane assist follows the turn as you accelerate.',
      13.82,
      0,
      [section(3, 38100, 1, 2980)],
      [
        [206, 1],
        [472, 2],
        [776, 1],
        [1055, 2],
        [1284, 2],
        [1506, 1],
        [1827, 0],
        [2188, 2],
        [2452, 1],
        [2687, 0],
      ],
    ),
    make(
      3,
      'The flying mile',
      'Mooring Sound · 3A',
      'Move right for the first ramp to the Northway. Hold right as the exit opens, then follow the sweeping bend.',
      15.44,
      0,
      via(net, 1332, [4], 1545),
      [
        [218, 1],
        [429, 0],
        [698, 1],
        [922, 2],
      ],
      [
        [243, 2],
        [505, 1],
        [826, 0],
        [1141, 2],
        [1358, 1],
      ],
    ),
    make(
      4,
      'High wire',
      'The Great Divide',
      'A long run between the towers of Ridge Parkway. Watch for rapid reversals and a double lane change at the far end.',
      17.49,
      0,
      [section(1, 75974, 1, 4430)],
      [
        [242, 1],
        [439, 2],
        [707, 0],
        [913, 1],
        [1136, 0],
        [1441, 2],
        [1630, 1],
        [1827, 2],
        [2058, 1],
        [2278, 0],
        [2570, 2],
        [2775, 1],
        [3006, 2],
        [3206, 1],
        [3455, 0],
        [3682, 1],
        [3901, 2],
        [4186, 0],
      ],
    ),
    make(
      5,
      'Double take',
      'Highwater · Two loops',
      'Let the first slip road pass. Take the second exit twice, holding right through the two linked hairpins.',
      10.28,
      1,
      via(net, 1895, [21, 27], 1570),
      [
        [192, 1],
        [428, 2],
        [728, 0],
        [973, 1],
        [1210, 1],
        [1440, 2],
      ],
      [
        [230, 2],
        [452, 1],
        [677, 0],
        [908, 1],
        [1105, 0],
        [1394, 2],
      ],
    ),
    make(
      6,
      'Liquid silver',
      'Pearl Channel',
      'Run the coast in a downpour. Blue gates cut through the spray. Leave room to settle over each wet stripe.',
      16.91,
      3,
      [section(2, 858, 1, 3875)],
      [
        [263, 2],
        [548, 0],
        [767, 1],
        [998, 2],
        [1336, 0],
        [1546, 1],
        [1772, 0],
        [2049, 2],
        [2255, 1],
        [2512, 0],
        [2804, 2],
        [3058, 1],
        [3260, 2],
        [3520, 0],
        [3686, 1],
      ],
    ),
    make(
      7,
      'Round midnight',
      'Northway · The seam',
      'Sweep past the end of the road counter at midnight. The kilometre posts return to zero on the turn east.',
      23.9,
      1,
      [section(3, net.roads[3].len - 1680, 1, 3290)],
      [
        [197, 0],
        [445, 1],
        [675, 2],
        [957, 0],
        [1177, 1],
        [1368, 2],
        [1570, 1],
        [1790, 0],
        [2115, 2],
        [2326, 1],
        [2552, 2],
        [2869, 0],
        [3076, 1],
      ],
    ),
    make(
      8,
      'Whiteout',
      'Winter Isles · Northway',
      'A misty sprint between islands, with the road rising out of the cloud. Pick a lane early after each split.',
      9.51,
      4,
      [section(3, 252565, -1, 4700)],
      [
        [203, 1],
        [458, 2],
        [704, 1],
        [917, 0],
        [1243, 2],
        [1472, 1],
        [1720, 2],
        [2047, 0],
        [2233, 1],
        [2450, 2],
        [2659, 1],
        [2823, 0],
        [3109, 2],
        [3319, 1],
        [3618, 0],
        [3815, 1],
        [4083, 2],
        [4389, 0],
        [4526, 1],
      ],
    ),
    make(
      9,
      'Four-leaf final',
      'Mooring Sound · All four loops',
      'Take 3B, then hold right all the way around four cloverleaf turns. Release after the fourth to finish on Marigold Ring.',
      18.21,
      0,
      via(net, 2640, [5, 11, 9, 7], 2450),
      [
        [251, 1],
        [473, 0],
        [678, 1],
        [922, 2],
        [1236, 0],
        [1490, 1],
        [1695, 0],
        [1990, 1],
        [2187, 2],
      ],
      [
        [203, 2],
        [437, 1],
        [662, 0],
        [865, 1],
        [1114, 2],
        [1409, 0],
        [1623, 1],
        [1826, 2],
        [2109, 0],
        [2307, 1],
      ],
    ),
  ]
}

export function legIndex(legs, at, previous = 0) {
  let index = clamp(previous, 0, legs.length - 1)
  while (index > 0 && legs[index].at > at) index--
  while (index < legs.length - 1 && legs[index + 1].at <= at) index++
  return index
}
export function clubPoint(net, course, at, offset = 0, out = {}, section = legIndex(course.plan.legs, at)) {
  const leg = course.plan.legs[section],
    r = net.lanes[leg.id]
  const s = leg.start + leg.dir * clamp(at - leg.at, 0, leg.length)
  pose(r, s, leg.dir * offset, out)
  out.heading = bearing(out, leg.dir)
  out.side = leg.dir
  out.section = section
  out.id = leg.id
  return out
}

export function clock(seconds, precision = 2) {
  if (!Number.isFinite(seconds)) return '—'
  const power = 10 ** precision
  const ticks = Math.round(max(0, seconds) * power)
  const minutes = Math.floor(ticks / (60 * power))
  const rem = ticks % (60 * power)
  const whole = String(Math.floor(rem / power)).padStart(2, '0')
  return minutes + ':' + whole + (precision ? '.' + String(rem % power).padStart(precision, '0') : '')
}
export const difference = (delta) =>
  !Number.isFinite(delta) ? '—' : (delta < -0.005 ? '−' : '+') + Math.abs(delta).toFixed(2)
