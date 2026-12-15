import { between } from './itinerary.js'
import { crossRoute, slowRoad } from './drives.js'
import { crossings } from './crossings.js'

// The listings are independent of the player's current sky. Distances,
// arrival advice, transfers and the list of spans are computed live.
const scenic = [
  [
    'Starlight',
    'Cross the water beneath the red towers of Starlight Bridge. Keep an eye on the fields overhead as you come ashore.',
    { c: 0 },
  ],
  [
    'Home to Bellwether',
    'Leave Lake Heath and follow the white bridge towards the city. Look up for trains on the high line.',
    [12, 11],
  ],
  [
    'Four leaves',
    'At Mooring Sound, take the second turn. The loop sweeps through three quarters of a circle above the lake.',
    [29, 1],
  ],
  [
    'The Three Sisters',
    'Three yellow arches lead from Hampton to Kingsbeech. Look down between the ribs to see the old coast road.',
    [22, 23],
  ],
  [
    'The Great Divide',
    'Take the high road through the clouds. The longest suspension span on the Ridge is just ahead.',
    { c: 7 },
  ],
  [
    'Cross country',
    'Leave the city on the Ridge Parkway. At Highwater the turn for Linden curls back over the fields.',
    [11, 31],
  ],
  [
    'Along the coast',
    'Start at Bronze Hill. Pass three bridges and take the right turn at Aurora West for White Pier.',
    [26, 33],
  ],
  [
    'Northbound',
    'Ride from Stone Point to Haven Ridge by way of the Northway. The last leg crosses two bridges on the Marigold Ring.',
    [16, 4],
  ],
  [
    'The far wall',
    'Trace the curve of the northern cap. Look across the water between Northlight Bridge and White Sands.',
    { id: 3, s: 7300, skip: 41000 },
  ],
  [
    'Across the seam',
    'Watch the kilometre posts return to zero as you leave Delphi. Pearl Channel is on the far side of the map.',
    [27, 16],
  ],
]
export function touring(net) {
  return scenic.map(([title, caption, q], id) => {
    const plan = Array.isArray(q)
      ? between(net, ...q)
      : q.c != null
        ? crossRoute(net, crossings[q.c])
        : slowRoad(net, q.id, q.s, 1, q.skip)
    return { id, title, caption, plan, photo: id, route: true }
  })
}
