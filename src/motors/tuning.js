import { axleStation, halfTrack, halfWidth, halfLength } from './platform.js'

// Station vehicles have separate power-to-weight, weight distribution,
// tyre compounds and steering travel. Distances in metres, power at the
// contact patch in kW. The centre of the artwork is midway between axles.
//     kg   kW front   cg   front torque  mu  lock    rack    transfer    drag area    redline   ratios
const specifications = [
  [1565, 157, 0.573, 0.518, 0.81, 0.998, 0.574, 1.0, 1.0, 0.618, 6520, 1.023],
  [2118, 196, 0.557, 0.752, 0.34, 0.92, 0.582, 0.844, 1.22, 1.171, 5680, 0.88],
  [1723, 146, 0.551, 0.558, 0.57, 0.962, 0.572, 0.96, 1.09, 0.725, 6260, 0.977],
  [1265, 116, 0.616, 0.512, 1, 0.971, 0.608, 1.13, 0.924, 0.649, 6770, 1.135],
  [1970, 181, 0.542, 0.691, 0.53, 0.938, 0.571, 0.894, 1.193, 0.886, 6130, 0.945],
  [1583, 338, 0.498, 0.447, 0.236, 1.131, 0.556, 1.12, 0.682, 0.667, 7270, 1.164],
  [1874, 221, 0.521, 0.533, 0.215, 1.006, 0.598, 0.978, 1.063, 0.619, 6430, 1.052],
  [1654, 271, 0.505, 0.467, 0.295, 1.075, 0.555, 1.09, 0.779, 0.626, 6990, 1.117],
]
export const fleet = specifications.map(
  ([mass, kw, front, cg, drive, grip, lock, response, softness, drag, limit, primary], id) => {
    const length = 2 * axleStation(id)
    const a = length * (1 - front),
      b = length * front
    const half = halfLength(id),
      width = halfWidth(id)
    return {
      mass,
      kw,
      front,
      cg,
      drive,
      grip,
      lock,
      response,
      softness,
      limit,
      primary,
      length,
      a,
      b,
      offset: (b - a) * 0.5,
      half,
      width,
      track: halfTrack(id),
      drag: (0.5 * 1.201 * drag) / mass,
      inertia: (half * half + width * width) * 0.281,
      wheelPower: (1000 * kw) / mass,
      ratio: (primary * 60) / (2 * Math.PI * 0.37),
      idle: Math.round(714 * primary + 93),
    }
  },
)
