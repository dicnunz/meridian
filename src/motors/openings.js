// Front jamb measured from the centre of the wheelbase. Share the
// same cuts with the shut lines on the body and the door motion.
import { axleStation, halfWidth } from './platform.js'
function opening(variant) {
  const gt = variant === 5,
    utility = variant === 1,
    sport = gt || variant === 7,
    high = utility || variant === 4
  const front = gt ? 0.668 : high ? 0.938 : 0.929
  const back = utility ? -0.559 : gt ? -0.521 : -1.173
  const post = sport ? -0.529 : -0.164
  const frontSill = gt ? 0.663 : 0.879
  const rearSill = gt || utility ? (utility ? -0.516 : -0.764) : -0.91
  const paired = !utility && !gt
  const scale = 1 + (axleStation(variant) - 1.44) / 0.968
  // The fastback's lower shoulder turns in 54 mm earlier than the
  // flank at the wheel arch. Recess the pair of pins on the same
  // vertical line and advance the axis clear of the shut line.
  const hinge = front * scale + (gt ? 0.036 : -0.039)
  const end = (paired ? post : back) * scale
  const span = hinge - end
  const side = halfWidth(variant) - (gt ? 0.145 : variant === 7 ? 0.101 : 0.091)
  return { front, back, post, frontSill, rearSill, paired, hinge, end, span, side }
}
export const doors = Array.from({ length: 8 }, (_, i) => opening(i))
