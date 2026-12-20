// The Hours Between. One local day in twenty-five cuts. The guide and
// the offline camera share every lens, clock, movement and eyepoint.
import { ground, homeZ, clamp, mix, wrap } from './land.js'
import { setCamera } from './tour.js'
import { pose, bearing } from './parkway/tape.js'
import { infrastructure } from './parkway/rightOfWay.js'
import { chassis } from './powertrain.js'
import { common, roundabout, tent, platform } from './peach/bearings.js'
import { stride } from './peach/trapeze.js'
import { rideView, rideState } from './peach/riding.js'
import { book, setList } from './bell/song/score.js'
import { shuttleAt } from './bell/yard/exhibition.js'
import { bench, height } from './bell/yard/track.js'
import { bell } from './bell/survey.js'
import { paddocks } from './hounds/yards.js'
import { terraces } from './borough/guides/gardens.js'
import { airspace } from './nocturne/venues.js'
import { sightline } from './nocturne/seat.js'
export { arriveByAir as porch } from './borough/dawn/express.js'

const { sin, cos, atan2, hypot, PI } = Math
export const scenes = [
  'First light',
  'Haven Ridge',
  'Aurora Mill',
  'High steel',
  'Marigold Ring',
  'Bellwether',
  'Hollis 150',
  'Palm Court',
  'One Bell',
  'The switch room',
  'Glass Market',
  'The lily pool',
  'Kite',
  'Dawn House',
  'Peach Oaks',
  'The midway',
  'Flying Mares',
  'Violet Comet',
  'Sun Wheel',
  'Basin Window',
  'Victory Lawn',
  'A sea of moons',
  'The crossing',
  'Mother and calf',
  'After hours',
]
export const span = 5
export const duration = span * scenes.length

// On an upright phone, widen the shorter side for close-ups and
// leave more of the stage in frame. The last five cuts depend on
// silhouettes so retain a larger proportion of their horizontal field.
export function tourFov(index, fov, aspect = 16 / 9) {
  const width =
    index >= 20
      ? [1.12, 1.193, 1.669, 1.263, 1.138][index - 20]
      : index === 8 || index === 12 || index === 16
        ? 0.794
        : index === 9 || index === 17 || index === 19
          ? 1.092
          : 0.851
  if (aspect >= width) return fov
  const t = (Math.tan((fov * PI) / 360) * width) / Math.max(0.397, aspect)
  return Math.min(index >= 20 ? 135 : 110, (Math.atan(t) * 360) / PI)
}

export function compose(time, settings, p, aspect) {
  const index = clamp(Math.floor(time / span), 0, scenes.length - 1)
  const t = clamp(time / span - index)
  const s = t * t * (3 - 2 * t)
  const m = 0.658 * t + 0.342 * s
  const a = span * (t - 0.5)
  const b = m - 0.5
  const shot = (hour, x, y, z, yaw, pitch, fov, options = {}) => {
    const {
      clock = time + 4,
      roll = 0,
      out = null,
      weather = 0,
      focus = 0,
      iris = 0.008,
      ...ride
    } = options
    setCamera(p, {
      x: wrap(x),
      y,
      z,
      yaw,
      pitch,
      roll,
      heading: yaw,
      takeTime: clock,
      alightAt: out,
      focusPlane: focus,
      filmIris: iris,
      ...ride,
    })
    Object.assign(settings, { hour, weather, fov: tourFov(index, fov, aspect), cycle: 0 })
  }
  const tracking = (hour, clock, camera, options = {}) => {
    const { x, y, z } = camera.eye
    shot(hour, x, y, z, camera.yaw, camera.pitch, camera.fov, { clock, roll: camera.roll, ...options })
  }
  const midway = (id, seat, view, clock, hour, out, options) => {
    const c = rideState(id, clock)
    Object.assign(c, { clock, slot: seat, view })
    tracking(hour, clock, rideView(c, 16 / 9), { out, ...options })
  }
  switch (index) {
    case 0: {
      // A slow crane rise from inside the ears of grain.
      const x = 14721.48 + 1.15 * m,
        z = -28203.4 - 1.87 * m
      shot(
        6.953 + 0.374 * s,
        x,
        ground(x, z) + 1.412 + 0.688 * m,
        z,
        -0.202 + 0.24 * m,
        -0.163 + 0.331 * s,
        55,
        {
          clock: 21.35 + a * 0.77,
          focus: 1.128 + 35.52 * s * s * s,
          iris: 0.0136 * (1 - s),
          out: [x, z, 0.038, 0.081],
        },
      )
      break
    }
    case 1: {
      const x = 7.72 - 3.681 * m,
        z = homeZ + 1.453 - 5.213 * m
      shot(7.84, x, ground(x, z) + 1.631 + 0.493 * m, z, -0.236 * b, 0.061 + 0.173 * s, 64, {
        out: [x, z, -0.21 * b, 0.125],
      })
      break
    }
    case 2:
      shot(
        9.1,
        -265.6 + 11.572 * m,
        24.496 + 16.516 * m,
        -21879.138 - 6.348 * m,
        2.534 + 0.383 * m,
        0.045 - 0.466 * m,
        58,
      )
      break
    case 3:
      shot(
        9.67,
        7006.797 + 144 * b,
        1041 + 62 * b,
        35140 - 201 * b,
        -0.6545 - 0.513 * b,
        -0.0211 - 0.169 * b,
        53,
        { roll: -0.048 * sin(PI * m), clock: 28.449 + a },
      )
      break
    case 4: {
      const v = 35.77,
        travel = 5564.45 + v * a
      const q = pose(infrastructure().roads[0], travel, 6.4)
      const yaw = bearing(q)
      shot(
        9.737,
        q.x,
        q.y + 1.51 + chassis[p.model][5],
        q.z,
        yaw + 0.237 * (1 - s) - 0.035,
        -0.158 + 0.09 * m,
        60,
        {
          mode: 'drive',
          driveCam: 3,
          heading: yaw,
          v,
          wheelTravel: travel,
          steer: 0,
          pressGas: 0.594,
          switchFoot: 0,
          braking: false,
        },
      )
      break
    }
    case 5:
      shot(
        9.938,
        -17891 - 99 * b,
        205.6 + 19 * b,
        8738.54 - 126 * b,
        -1.254 - 0.236 * b,
        -0.145 - 0.103 * b,
        61,
        { roll: 0.025 - 0.062 * m },
      )
      break
    case 6:
      shot(
        10.39,
        -18709.41 + 2.913 * m,
        44.627 + 0.446 * m,
        8308.824 + 0.766 * m,
        2.042 + 0.289 * s,
        0.073 - 0.06 * s,
        46,
        {
          clock: 89.198 + span * t,
          out: [-18709.09, 8308.831, 2.238, 0.034],
        },
      )
      break
    case 7:
      shot(
        14.97,
        -18409.3 + 2.466 * m,
        44.667 + 0.927 * m,
        8622.9 - 8.7 * m,
        0.069 - 0.094 * m,
        0.05 + 0.211 * s,
        66,
        { clock: 3.258 + a, out: [-18409.299, 8621.09, 0.056, 0.129] },
      )
      break
    case 8: {
      // Bars three and four of One Bell. Keep the player's requests
      // intact even if they have changed the pianist's set list.
      let clock = setList.origin + mix(book[0].bars[2], book[0].bars[4], t)
      for (let i = setList.index; i > 0 && i < book.length; i++) clock += book[i].duration
      shot(
        15.164,
        -18414.216 - 0.582 * b,
        45.24 - 0.471 * b,
        8591.103 - 0.675 * b,
        -1.768 - 0.346 * b,
        -0.386 + 0.118 * m,
        42,
        {
          clock,
          focus: 1.638 - 0.446 * m,
          iris: 0.0069,
          out: [-18414.03, 8591.138, -1.742, -0.38],
        },
      )
      break
    }
    case 9: {
      const clock = 6.07 + a,
        train = []
      shuttleAt(clock, train)
      const [u, v] = train[0]
      const tx = bell.x + bench[0] - v,
        ty = bell.top + bench[1] + height + 0.189,
        tz = bell.z + bench[2] + u - 0.048
      const x = bell.x + bench[0] - 1.092 + 0.23 * m,
        y = ty + 0.575 - 0.242 * m,
        z = bell.z + bench[2] - 1.205 + 1.815 * m
      const d = hypot(tx - x, tz - z)
      shot(15.195, x, y, z, atan2(tx - x, z - tz), atan2(ty - y, d), 38, {
        clock,
        focus: hypot(d, ty - y),
        iris: 0.012,
        out: [bell.x + 21.96, bell.z + 12.26, 1.462, -0.354, bell.top + bench[1] + 1.72],
      })
      break
    }
    case 10:
      shot(
        15.197,
        -18676.51 - 6.916 * m,
        45.417 - 0.553 * m,
        8259.53 - 0.785 * m,
        -1.374 + 0.192 * b,
        0.163 - 0.18 * m,
        65,
        { clock: 12.548 + a, out: [-18677.7775, 8259.074, -1.3389, 0.0741] },
      )
      break
    case 11:
      shot(
        15.258,
        -18211.943 + 0.392 * b,
        199.801 - 0.322 * b,
        8559.761 + 0.403 * b,
        2.865 + 0.594 * b,
        -0.808 + 0.136 * b,
        52,
        { clock: 37.71 + a, out: 'porch' },
      )
      break
    case 12: {
      const dog = paddocks[1].wait
      const yaw = 2.7168 - 0.57 * m,
        r = 3.418 - 1.673 * m
      const x = dog.x + r * sin(yaw),
        y = dog.y + 0.869 - 0.231 * m,
        z = dog.z + r * cos(yaw)
      shot(15.973, x, y, z, -yaw, atan2(dog.y + 0.479 - y, r), 44, {
        clock: 10.557 + a,
        focus: r - 0.194,
        iris: 0.0081,
        out: [paddocks[1].spot.x, paddocks[1].spot.z, -dog.base, -0.406],
      })
      break
    }
    case 13:
      shot(
        17.54,
        -18561.77 + 70 * b,
        138.4 + 38 * b,
        8444.25 - 117 * b,
        1.954 - 0.336 * b,
        -0.073 - 0.151 * b,
        65,
        { roll: 0.053 * b },
      )
      break
    case 14:
      shot(
        17.61,
        common.x - 59 + 28 * b,
        149.379 - 20 * b,
        common.z + 51 + 6 * b,
        0.743 - 0.335 * b,
        -0.403 + 0.145 * b,
        67,
        { clock: 4.982 + a },
      )
      break
    case 15:
      shot(
        17.751 + 2.098 * s,
        common.x - 14 + 0.45 * b,
        112.26,
        common.z + 48.34 - 12.75 * m,
        -0.052 * b,
        0.347 - 0.147 * m,
        67,
        { clock: 4.982 + a, out: [common.x - 14, common.z + 39, 0, 0.198] },
      )
      break
    case 16:
      midway(
        1,
        2,
        1,
        3.548 + a * 0.671,
        19.811,
        [common.x + roundabout.x - 9.416, common.z + roundabout.z, PI / 2, 0.153],
        { focus: 4.774, iris: 0.0056 },
      )
      break
    case 17:
      midway(
        2,
        0,
        1,
        stride * 2 + 0.23 * a + 0.042 * a * a * a,
        20.187,
        [common.x + tent.x + 8.11, common.z + tent.z, -PI / 2, 0.365],
        { focus: 3.339, iris: 0.0083 },
      )
      break
    case 18:
      midway(0, 5, 2, 65.147 + 3.814 * a, 20.284, [
        common.x - 14,
        common.z - 17.621,
        0,
        0.35,
        platform + 1.72,
      ])
      break
    case 19:
      shot(
        20.769,
        -19056.053 + 1.251 * b,
        31.715 - 0.318 * b,
        8448.16 - 0.494 * b,
        0.132 - 0.433 * b,
        -0.081 + 0.032 * b,
        54,
        {
          clock: ((48 + 8 * t) * 60) / 106 - 19.131,
          out: [bell.x - 648, bell.z - 149.51 + 7.386, 0, 0.041],
        },
      )
      break
    case 20:
      shot(
        20.81,
        -18221.429 - 2.674 * b,
        45.204 + 1.556 * s,
        8186.523 - 3.272 * m,
        0.024 - 0.042 * m,
        0.153 + 0.624 * s,
        62,
        { clock: 9 + a, out: [-18223.039, 8177.523, 0, 0.569] },
      )
      break
    case 21:
      shot(
        20.88,
        -18197.942 - 2.127 * b,
        45.205 + 2 * s,
        8749.923 - 2.321 * b,
        0.749 + 0.038 * m,
        0.934 + 0.201 * m,
        49 - 6 * m,
        {
          clock: 11 + a,
          roll: 0.195 * b,
          out: [-18197.942, 8749.923, PI / 4, 0.682],
        },
      )
      break
    case 22: {
      const where = airspace(terraces[0], 0),
        clock = 4.8 + a
      const near = sightline(where, clock, 1, 16 / 9, null, 0, 0, false, true)
      near.fov -= 4.93 * m
      tracking(20.967, clock, near)
      break
    }
    case 23: {
      const where = airspace(terraces[0], 0),
        clock = 9.8 + a
      const above = sightline(where, clock, 2, 16 / 9, null, 0, 0, false, true)
      above.fov += 12.4 * m + 1
      above.roll = 0.184 * b
      tracking(21.113, clock, above)
      break
    }
    case 24:
      shot(
        21.36,
        -17680 + 242 * b,
        1052 + 945 * b,
        9143 + 264 * b,
        -0.9223 - 0.178 * b,
        -0.8268 - 0.317 * b + 0.171 * (1 - m) ** 2,
        56.3 + 3.93 * s,
        { clock: 14.8 + a, roll: -0.112 + 0.144 * m },
      )
      break
  }
  return index
}
