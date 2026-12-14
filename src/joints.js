import * as T from 'three'
import { clamp } from './land.js'
const normal = new T.Vector3(),
  axis = new T.Vector3()
const knee = new T.Vector3(),
  end = new T.Vector3()
const down = new T.Vector3(0, -1, 0),
  quaternion = new T.Quaternion()
function link(out, from, to) {
  axis.subVectors(to, from).normalize()
  quaternion.setFromUnitVectors(down, axis)
  out.makeRotationFromQuaternion(quaternion).setPosition(from)
}
// Project the preferred knee/elbow direction onto the plane perpendicular
// to the chord, then solve the triangle from the two segment lengths.
export function solve(m, i, a, b, from, to, pole) {
  normal.subVectors(to, from)
  const d = clamp(normal.length(), Math.abs(a - b) + 0.001, a + b - 0.0001)
  normal.normalize()
  pole.addScaledVector(normal, -normal.dot(pole)).normalize()
  const advance = (d * d + a * a - b * b) / (2 * d)
  knee
    .copy(from)
    .addScaledVector(normal, advance)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - advance ** 2)))
  end.copy(from).addScaledVector(normal, d)
  link(m[i], from, knee)
  link(m[i + 1], knee, end)
  return end
}
