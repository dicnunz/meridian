// Local axes: +X follows the skyline to the viewer's right. The chart is
// pitched back towards the audience, so an upward-looking spectator can
// still read the profile. Tilt is measured on the central meridian.
import { fade } from './fleet.js'
const { sin, cos, atan2, hypot } = Math

export const performances = [
  {
    name: 'The First Crossing',
    place: 'Victory Lawn',
    rise: 208,
    reach: 127,
    scale: 1,
    shift: 0,
    escort: 8,
    hour: 19.814,
  },
  {
    name: 'A Sea of Moons',
    place: 'Selene Steps',
    rise: 326,
    reach: 176,
    scale: 1.35,
    shift: 9.82,
    escort: 2200,
    hour: 20.513,
  },
]
export function airspace(terrace, id) {
  const { here, height } = terrace
  const setup = performances[id]
  const { rise, reach, scale } = setup
  const yaw = here.yaw
  const tilt = atan2(rise, reach)
  const sinYaw = sin(yaw),
    cosYaw = cos(yaw),
    sinPitch = sin(tilt),
    cosPitch = cos(tilt)
  const x = here.x + reach * sinYaw,
    y = height + rise,
    z = here.z - reach * cosYaw
  function point(u, v, w, result = {}) {
    const d = scale * (sinPitch * v + cosPitch * w)
    result.x = x + scale * u * cosYaw - d * sinYaw
    result.y = y + scale * (cosPitch * v - sinPitch * w)
    result.z = z + scale * u * sinYaw + d * cosYaw
    return result
  }
  return { ...setup, x, y, z, yaw, tilt, id, point, distance: hypot(rise, reach), here, height }
}
export function nightProgram(hour, day, storm) {
  return (
    fade(18.71, 19.44, hour) *
    fade(23.612, 23.514, hour) *
    (1 - fade(0.07, 0.384, day)) *
    (1 - fade(0.38, 0.76, storm))
  )
}
