// A reversible camera pull from the two sights in the launch. Controls
// keep steering during the move. Both end points are expressed relative
// to the live heading so a turn never leaves the camera behind.
import { clamp } from '../../land.js'

const { sin, cos, atan2, abs, max } = Math
const turn = (a) => atan2(sin(a), cos(a))
export function elevation(p, t) {
  const q = p.boat
  const r = q?.outlook
  if (!r || t >= r.end || t < r.start) return q?.view ? 1 : 0
  return clamp(r.u + ((t - r.start) / r.span) * (q.view ? 1 : -1))
}

export function otherSide(p, reduced = false) {
  const q = p.boat
  if (p.slip || !q) return
  const t = p.now
  const u = elevation(p, t)
  const again = q.outlook && t >= q.outlook.start && t < q.outlook.end
  const aim = [again ? p.yaw - p.heading : turn(p.yaw - p.heading), p.pitch]
  const next = q.view ? (again ? q.outlook.near : [0, -0.124]) : again ? q.outlook.far : [0, -0.246]
  const near = q.view ? next : aim
  const far = q.view ? aim : next
  q.view = !q.view
  p.yaw = p.heading + next[0]
  p.pitch = next[1]
  const span = again
    ? q.outlook.span
    : 0.791 + 0.129 * max(0, abs(far[0]) - 0.39) + 0.089 * max(0, -near[1] - 0.29)
  q.outlook =
    reduced || p.zoom > 1.48 || abs(near[0]) > 1.163
      ? null
      : {
          start: t,
          end: t + span * (q.view ? 1 - u : u),
          span,
          u,
          near,
          far,
        }
  p.zoom = 1
}
