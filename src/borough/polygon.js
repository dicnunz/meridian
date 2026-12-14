import { ShapeUtils, Vector2 } from 'three'
import { lerp, corner } from './axis.js'
// Split both halves at exactly the same points. Keep the outer street
// samples so a small change of grade cannot expose the field underneath.
export function slice(shape, axis, where) {
  const a = [],
    b = []
  const side = (p) => (Math.abs(p[axis] - where) < 1e-8 ? 0 : p[axis] - where)
  let q = shape.at(-1),
    d = side(q)
  for (let p of shape) {
    const h = side(p)
    if (h * d < 0) {
      const x = lerp(q, p, d / (d - h))
      x[axis] = where
      a.push(x)
      b.push(x)
    }
    if (h <= 0) a.push(p)
    if (h >= 0) b.push(p)
    d = h
    q = p
  }
  return [a, b]
}
export function divide(shape, axis, cuts, emit) {
  if (shape.length < 3) return
  if (!cuts.length) return emit(shape)
  let left = Infinity,
    right = -Infinity
  for (let p of shape) {
    left = Math.min(left, p[axis])
    right = Math.max(right, p[axis])
  }
  let remain = shape
  for (let k of cuts) {
    if (k >= right - 0.00001) break
    if (k <= left + 0.00001) continue
    const [a, b] = slice(remain, axis, k)
    if (a.length >= 3) emit(a)
    remain = b
    if (remain.length < 3) return
  }
  emit(remain)
}
// Most cut-outs consist of four corners. Only the concave cells
// along a curved block need ear clipping. Return indices facing up.
export function triangles(shape, emit) {
  if (shape.length < 3) return
  let convex = true
  let a = shape.at(-2),
    b = shape.at(-1)
  for (let p of shape) {
    if (corner(a, b, p) < -0.0000001) {
      convex = false
      break
    }
    a = b
    b = p
  }
  if (convex) {
    for (let i = 2; i < shape.length; i++)
      if (corner(shape[0], shape[i - 1], shape[i]) > 0.0000001) emit(0, i, i - 1)
  } else {
    const data = shape.map((q) => new Vector2(q[0], q[1]))
    for (let [i, j, k] of ShapeUtils.triangulateShape(data, [])) {
      if (corner(shape[i], shape[j], shape[k]) > 0) emit(i, k, j)
      else emit(i, j, k)
    }
  }
}
