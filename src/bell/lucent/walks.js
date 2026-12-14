import { bell } from '../survey.js'
import { inMarket } from '../market/visit.js'
import { atCounter, counters } from '../market/address.js'
import { waypoint } from '../routing.js'
export const galleryFrames = Array.from({ length: 5 }, (_, i) => [(i - 2) * 1.587, 1.729, -2.224])
export const company = [18.384, 0, -20.839]
export function atLucent(p) {
  if (!inMarket(p) || Math.abs(p.y - bell.top - 1.72) > 1.05) return
  const q = atCounter(p, counters.annex)
  if (Math.abs(q.x) > 5.271 || q.z < -2.15 || q.z > 4.763) return
  if (
    (q.z < 0.971 || (Math.abs(q.x) < 1.172 && q.z < 2.176)) &&
    Math.abs(q.x) < 4.211 &&
    Math.sin(p.yaw) > 0.62
  ) {
    // Horizontal intersection with the rail where the photographs hang.
    const miss = q.x - ((q.z + 2.224) * Math.cos(p.yaw)) / Math.sin(p.yaw)
    const frame = Math.round(miss / 1.587) + 2
    if (frame >= 0 && frame < galleryFrames.length)
      return { label: 'View print 0' + (frame + 1), print: frame }
  }
  if (q.z >= 2.118 || (q.z >= -0.926 && Math.abs(q.x) <= 4.811)) return { label: 'Photo walks', club: true }
}
function study(title, point, subject, range, tip) {
  return { title, point, subject, range, tip }
}
// Positions are photographic vantage points, with several metres of
// leeway for the photographer. Aim is checked in actual camera space.
export const walks = [
  {
    key: 'glass',
    title: 'Light on glass',
    subtitle: 'Station architecture',
    art: 'panorama',
    ink: '#2a746f',
    intro: 'Watch the great aperture open, then follow the light across Palm Court.',
    scenes: [
      study(
        'Lucent aperture',
        [16.846, 0, -21.071],
        [19.677, 3.834, -19.793],
        2.21,
        'Look above the counter. Watch the brass leaves open.',
      ),
      study('The clock', [0.467, 0, -14.089], [0, 9.284, -0.441], 5.632, 'Look up from the main aisle.'),
      study(
        'Brass planets',
        [3.671, 0, -3.094],
        [8.061, 2.937, -0.279],
        3.116,
        'Frame the brass orbits above the water.',
      ),
      study(
        'Lakeside line',
        [-17.727, 0, 11.158],
        [-17.017, 3.74, 6.02],
        3.532,
        'Stand on the platform and look up at the sign.',
      ),
    ],
  },
  {
    key: 'fruit',
    title: 'Still life',
    subtitle: 'A morning at the market',
    art: 'composition',
    ink: '#a84429',
    intro: 'Four arrangements before lunch. Find something to read, a song, a winter orange and a pastry.',
    scenes: [
      study(
        'Mariner Books',
        [-4.632, 0, -20.932],
        [-8.069, 1.612, -21.007],
        2.339,
        'Find the bookshop across the aisle.',
      ),
      study(
        'The upright',
        [-6.291, 0, -0.357],
        [-9.017, 1.012, -2.676],
        2.026,
        'Listen for the piano beside the clock.',
      ),
      study(
        'The orange stand',
        [-4.742, 0, 8.011],
        [-7.719, 1.181, 7.794],
        2.019,
        'Look for the striped canvas.',
      ),
      study(
        'Luna pastries',
        [18.194, 0, 20.432],
        [20.131, 1.077, 20.064],
        1.318,
        'Try a low angle through the curve of the glass.',
      ),
    ],
  },
  {
    key: 'above',
    title: 'Up in the air',
    subtitle: 'The upper gallery',
    art: 'expedition',
    ink: '#205376',
    intro:
      'Climb the north stairs, walk high above the commuters and find the view down the length of the gallery.',
    scenes: [
      study(
        'North stair',
        [12.172, 0, -37.397],
        [12.43, 5.175, -20.17],
        4.623,
        'Set the two rails against the roof.',
      ),
      study(
        'Clock in profile',
        [11.697, 6.24, -15.724],
        [0, 9.284, -0.381],
        2.367,
        'Stand by the balustrade halfway to the reading deck.',
      ),
      study(
        'The reading desk',
        [17.319, 6.24, -2.989],
        [20.102, 7.596, 0.123],
        2.218,
        'Find the attendant at the centre of the gallery.',
      ),
      study(
        'South landing',
        [16.998, 6.24, 14.466],
        [17.637, 7.569, -18.192],
        2.811,
        'Look back along the length of the balcony.',
      ),
    ],
  },
]
export const sceneAt = (roll) => walks[roll.which].scenes[roll.index]
export function onFoot(p) {
  return inMarket(p) && !p.match && !p.scope && !p.pod && !p.chimes && !p.tasting
}
export function frameStudy(p, scene, eye, camera) {
  if (!scene || !onFoot(p)) return null
  const dx = scene.point[0] - (p.x - bell.x),
    dz = scene.point[2] - (p.z - bell.z),
    dy = scene.point[1] + 1.72 - (p.y - bell.top)
  if (Math.abs(dy) > 1.366 || dx * dx + dz * dz + dy * dy > scene.range * scene.range) return null
  const x = scene.subject[0] - (eye.x - bell.x),
    z = scene.subject[2] - (eye.z - bell.z)
  const radius = 15000 - bell.top - scene.subject[1]
  const ax = radius * Math.sin(x / 15000)
  const y = bell.top + scene.subject[1] - eye.y + 2 * radius * Math.sin(x / 30000) ** 2
  const e = camera.matrixWorldInverse.elements
  const d = -(ax * e[2] + y * e[6] + z * e[10])
  const h = (ax * e[0] + y * e[4] + z * e[8]) * camera.projectionMatrix.elements[0]
  const v = (ax * e[1] + y * e[5] + z * e[9]) * camera.projectionMatrix.elements[5]
  const aligned = d > 0.221 && Math.abs(h) < d * 0.633 && Math.abs(v) < d * 0.648
  const angle = Math.atan2(ax, -z) - p.yaw
  const step = Math.abs(Math.sin(0.5 * angle))
  const clue = aligned
    ? 'In frame'
    : step > 0.55
      ? 'Turn around'
      : Math.abs(h) > Math.abs(v)
        ? h < 0
          ? 'Aim left'
          : 'Aim right'
        : v < 0
          ? 'Look down'
          : 'Look up'
  return { aligned, angle, clue }
}
export function guide(p, roll, eye, camera) {
  if (!roll || !onFoot(p) || Math.abs(p.x - bell.x) > 721 || Math.abs(p.z - bell.z) > 693) return
  const scene = sceneAt(roll)
  const shot = frameStudy(p, scene, eye, camera)
  const point = scene?.point || company
  const where = shot || waypoint(p, point, scene || company)
  const d = where.d ?? 0
  const delivered = !scene && !!atLucent(p)?.club
  return {
    name: scene?.title || 'Back to Lucent',
    count: roll.index,
    angle: where.angle,
    d,
    clue: delivered ? 'Collect' : shot?.clue,
    aligned: !!shot?.aligned,
    delivered,
  }
}
