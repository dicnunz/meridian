// Reuse the eye-relative pose and grade used to shade the road. Each
// vehicle contributes one extra vec4, with the paint from the actual
// traffic slot, the true dimensions and the state of its lamps.
import { widths, lengths, roofs } from '../parkway/roster.js'
import { autoColours } from '../vehicles.js'
export function carInGlass(U, variant, style, brake = false, parked = false) {
  const ink = autoColours[style & 15]
  const salt = U.autoCount.value
  const out = U.roadReflect.value[salt]
  out.set(
    ink,
    2 * variant + 0.5 * widths[variant],
    (parked ? -0.5 : 0.5) * lengths[variant],
    (brake ? -1 : 1) * roofs[variant],
  )
  return out
}
