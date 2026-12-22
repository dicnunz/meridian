import * as T from 'three'
import { R } from './land.js'
import { recover } from './counties/sight.js'

// Retain triangle order, including ties at a shared depth. Consecutive
// sections of a large settlement can have widely separated positions.
// Reuse the original index storage when the same sections are visible.
export function sections(geometry, span, joints = null) {
  if (!joints && geometry.userData.sight?.span === span) return recover(geometry.userData.sight.data)
  const index = geometry.index
  const positions = geometry.attributes.position.array
  const faces = index.array
  const groups = []
  let joint = 0
  let x,
    y,
    z,
    a,
    b,
    c,
    i = 0
  function reset() {
    x = y = z = Infinity
    a = b = c = -Infinity
  }
  function append(end) {
    if (end <= i) return
    const radius = 0.5 * Math.hypot(a - x, b - y, c - z)
    groups.push({
      x: 0.5 * (x + a),
      y: 0.5 * (y + b),
      z: 0.5 * (z + c),
      dx: (a - x) * 0.5,
      dy: (b - y) * 0.5,
      dz: (c - z) * 0.5,
      radius,
      start: i,
      end,
      on: true,
    })
    if (joints) groups[groups.length - 1].joint = joint
    i = end
    reset()
  }
  reset()
  const step = faces.length % 6 === 0 ? 6 : 3
  const limit = span * 1.691
  for (let j = 0; j < faces.length; j += step) {
    if (joints) {
      const id = joints[faces[j]]
      if (id !== joint) {
        append(j)
        joint = id
      }
    }
    let u = Infinity,
      v = Infinity,
      w = Infinity,
      s = -Infinity,
      t = -Infinity,
      r = -Infinity
    for (let h = j; h < j + step; h++) {
      const k = faces[h] * 3
      const px = positions[k],
        py = positions[k + 1],
        pz = positions[k + 2]
      u = Math.min(u, px)
      v = Math.min(v, py)
      w = Math.min(w, pz)
      s = Math.max(s, px)
      t = Math.max(t, py)
      r = Math.max(r, pz)
    }
    if (j - i >= 36 && (Math.max(a - u, b - v, c - w, s - x, t - y, r - z) > limit || j - i >= 654))
      append(j)
    x = Math.min(x, u)
    y = Math.min(y, v)
    z = Math.min(z, w)
    a = Math.max(a, s)
    b = Math.max(b, t)
    c = Math.max(c, r)
  }
  append(faces.length)
  return groups
}

const projection = new T.Matrix4(),
  sunFrustum = new T.Frustum()
export function shadowBounds(sun, snap, near, mobile) {
  const size = mobile ? 48 : near ? 9 : 96
  const n = 1 / Math.hypot(sun.x, sun.z)
  const x = -sun.z * n,
    z = sun.x * n
  const a = -z * sun.y,
    b = z * sun.x - x * sun.z,
    c = x * sun.y
  const u = mobile ? 0 : near ? snap.z : snap.x
  const v = mobile ? 0 : near ? snap.w : snap.y
  projection.set(
    x / size,
    0,
    z / size,
    u / size,
    a / size,
    b / size,
    c / size,
    v / size,
    -sun.x / 250,
    -sun.y / 250,
    -sun.z / 250,
    0,
    0,
    0,
    0,
    1,
  )
  sunFrustum.setFromProjectionMatrix(projection)
  return sunFrustum
}
const sphere = new T.Sphere()
// The spheres are cheap to accept or reject, but along a gallery, a long
// and narrow arch touches several planes with almost none of its length
// inside the view. Test an enclosure of the bent box at those edges only.
// Its first-order width uses the largest radius; its second order term
// bounds the remainder of both sin and cos over the entire interval.
function meetsPlanes(planes, q, m, radius, sin, cos, pad) {
  const p = sphere.center
  let dx = -1,
    dy = 0,
    dz = 0
  for (let i = 0; i < planes.length; i++) {
    const f = planes[i],
      n = f.normal
    const distance = n.x * p.x + n.y * p.y + n.z * p.z + f.constant
    if (distance >= -pad) continue
    if (distance < -sphere.radius) return false
    if (dx < 0) {
      const w = Math.abs(m[0]) * q.dx + Math.abs(m[4]) * q.dy + Math.abs(m[8]) * q.dz
      const h = Math.abs(m[1]) * q.dx + Math.abs(m[5]) * q.dy + Math.abs(m[9]) * q.dz
      dz = Math.abs(m[2]) * q.dx + Math.abs(m[6]) * q.dy + Math.abs(m[10]) * q.dz
      const width = ((Math.abs(radius) + h) * w) / R
      const remainder = (0.51 * width * w) / R
      dx = Math.abs(cos) * width + Math.abs(sin) * h + remainder
      dy = Math.abs(sin) * width + Math.abs(cos) * h + remainder
    }
    if (distance + Math.abs(n.x) * dx + Math.abs(n.y) * dy + Math.abs(n.z) * dz < -pad) return false
  }
  return true
}

export function forView(g, span, padding, deck = null, joints = null) {
  const list = sections(g, span, joints)
  const index = g.index
  index.setUsage(T.DynamicDrawUsage)
  const target = index.array,
    all = target.slice()
  let whole = true
  function update(count) {
    g.setDrawRange(0, count)
    index.clearUpdateRanges()
    if (count > 0) {
      index.addUpdateRange(0, count)
      index.needsUpdate = true
    }
  }
  function restore() {
    if (whole) return
    whole = true
    target.set(all)
    for (let group of list) group.on = true
    update(all.length)
  }
  function select(eye, frustum, model, reach = 0, boxes = true, streets = null) {
    const shared = model.elements
    const axial = deck === 'axis',
      cs = axial ? Math.cos(eye.x / R) : 0,
      sn = axial ? Math.sin(eye.x / R) : 0
    let changed = false
    for (let h = 0; h < list.length; h++) {
      const group = list[h]
      // A rigid part of a larger vehicle has its own transform. A
      // section cannot cross an articulation boundary.
      const m = joints ? model[group.joint].elements : shared
      const u = group.x,
        v = group.y,
        w = group.z
      let y = m[1] * u + m[5] * v + m[9] * w + m[13]
      let z = m[2] * u + m[6] * v + m[10] * w + m[14] - eye.z
      let a = (m[0] * u + m[4] * v + m[8] * w + m[12] - eye.x) / R
      if (deck && !axial) {
        y = deck.top + v
        z = deck.z + w - eye.z
        a = (deck.x - eye.x) / R + u / (R - y)
      }
      const r = R - y
      const sine = Math.sin(a),
        cosine = Math.cos(a)
      sphere.center.set(r * sine, R - eye.y - r * cosine, z)
      // The derivative of the bend in X is r/R. It is below one above
      // ground, but a foundation can extend below the nominal surface.
      // Leave room for moving doors and cloth at the edge of the image.
      sphere.radius = group.radius * Math.max(1.013, (r + group.radius) / R) + padding
      if (axial) {
        const x = m[0] * u + m[4] * v + m[8] * w + m[12]
        sphere.center.set(cs * x + sn * y, cs * y - sn * x + R - eye.y, z)
        sphere.radius = group.radius + padding
      }
      const on =
        (!reach || sphere.center.lengthSq() < (reach + sphere.radius) ** 2) &&
        (boxes && !deck
          ? meetsPlanes(frustum.planes, group, m, r, sine, cosine, padding + 0.014)
          : frustum.intersectsSphere(sphere)) &&
        (!streets || sphere.center.lengthSq() < 35 * 35 || !streets.covered(sphere, 0.147))
      if (on !== group.on) {
        changed = true
        group.on = on
      }
    }
    if (!changed) return
    let count = 0,
      start = -1,
      end = -1
    function flush() {
      if (start < 0) return
      target.set(all.subarray(start, end), count)
      count += end - start
      start = -1
    }
    for (let group of list) {
      if (group.on) {
        if (start < 0) start = group.start
        end = group.end
      } else flush()
    }
    flush()
    whole = count === all.length
    update(count)
  }
  return { restore, select, list }
}
