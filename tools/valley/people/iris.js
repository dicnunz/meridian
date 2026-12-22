import { contacts } from './shell.js'
import assert from 'node:assert/strict'
import { localPose, field } from './crossCut.js'
import { citizen } from '../../../src/figure.js'
// Only the outer skin should obscure the eye. The narrow return from
// the wet edge to the back of the lids continues behind the cap.
// Find the two rings on this inner surface by following the UV seam.
function inner(g) {
  const { position: p, uv, tint: T } = g.attributes,
    tri = g.index.array
  const corner = (i) => [p.getX(i), p.getY(i), p.getZ(i)].join(',')
  const line = new Set(),
    base = g.userData.neck.vertices
  const isSkin = (i) => Math.round(T.getW(i)) === 9
  for (let i = base; i < p.count; i++) {
    if (isSkin(i) && uv.getX(i) === 0 && Math.abs(uv.getY(i) - 0.5) < 0.01) line.add(corner(i))
  }
  const border = new Set()
  for (let i = base; i < p.count; i++) {
    if (isSkin(i) && uv.getX(i) !== 0 && line.has(corner(i))) border.add(i)
  }
  const omit = new Set(border)
  for (let k = g.userData.neck.indices; k < tri.length; k += 3) {
    const a = tri[k],
      b = tri[k + 1],
      c = tri[k + 2]
    if (border.has(a) || border.has(b) || border.has(c)) {
      omit.add(a)
      omit.add(b)
      omit.add(c)
    }
  }
  assert.equal(border.size, 56)
  assert.equal(omit.size, 112)
  return omit
}

let pairs = 0,
  collisions = 0,
  checks = 0,
  shots = 0,
  over = 0,
  closed = 0
// Rotate the posed head about the centres of the orbits. Test each
// face from the ground and over the shoulder as well as straight on.
function turn(v, x, yaw, pitch) {
  if (!pitch && !yaw) return v
  const shifted = v.slice(),
    u = Math.sin(yaw),
    a = Math.cos(yaw),
    w = Math.sin(pitch),
    b = Math.cos(pitch)
  for (let j = 0; j < v.length; j += 3) {
    const dx = v[j] - x,
      dy = v[j + 1] - 0.1235,
      dz = v[j + 2] - 0.096
    const z = a * dz - u * dx
    shifted[j] = x + a * dx + u * dz
    shifted[j + 1] = 0.1235 + b * dy - w * z
    shifted[j + 2] = 0.096 + b * z + w * dy
  }
  return shifted
}
for (let i = 0; i < 24; i++) {
  const g = citizen(i, 2),
    omit = inner(g)
  const { tint: T, position: P, uv } = g.attributes
  const pick = (a, b, c) => {
    const k = Math.round(T.getW(a))
    if (k === 8) return 1
    if (k !== 9 || uv.getX(a) === 0 || omit.has(a) || omit.has(b) || omit.has(c)) return 0
    if (P.getY(a) < 0.091 || P.getY(a) > 0.166 || P.getZ(a) < 0.055) return 0
    return -1
  }
  const poses = [
    [0, 0, 0, 0],
    [0.054, 0.077, 0.151, 0.242],
    [0.237, 0.769, 0.411, 0.265],
    [0.647, 0.11, 0.027, 0.521],
    [1, 0, 0, 0],
    [1, 0.41, 0.621, 0.782],
  ]
  const frames = poses.map((values) => localPose(g, ...values))
  // Additional contact probes at eighths of the closing stroke.
  const stress = [...frames]
  for (let j = 0; j <= 8; j++)
    for (let v of [
      [1, 1, 1],
      [1, 0, 0],
      [0, 0, 0],
      [0, 0.76, 0.63],
      [0.54, 0.28, 0.34],
    ])
      stress.push(localPose(g, j * 0.125, ...v))
  for (let [k, pose] of stress.entries()) {
    const stats = contacts(g, pose, pick, g.userData.neck.indices)
    pairs += stats.pairs
    collisions += stats.collisions
    if (stats.collisions) console.log(i, k, stats)
  }
  if (process.argv.includes('--quick')) continue
  for (let side of [-1, 1]) {
    const x = side * 0.0315
    for (let [yaw, pitch] of [
      [0, 0],
      [-0.412, 0],
      [0.412, 0.13],
      [0, -0.323],
      [0, 0.339],
    ]) {
      let visible = 1e10
      for (let [k, pose] of frames.entries()) {
        if (k !== 0 && k !== 3 && k !== 4 && (yaw || pitch)) continue
        const v = turn(pose, x, yaw, pitch)
        const row = field(g, v, 8, x, 0.1235, 0.042, 0.043, pitch || yaw ? 0.00016 : 0.0001, omit)
        shots++
        checks += row.count
        over += row.failed
        if (k >= 4) closed += row.free
        // At oblique angles an exposed eye can overlap a sliver of
        // receding skin in projection. Use the surface test above to
        // distinguish this from collision. Normal views must be clean.
        if (!yaw && !pitch) assert.equal(row.failed, 0)
        if (k >= 4 && row.free)
          console.log(
            'inspect',
            i,
            side,
            k,
            yaw,
            pitch,
            row.failed,
            row.free,
            row.where.map((x) => +(x * 1000).toFixed(2)),
          )
        if (k === 0) assert(row.free > (pitch || yaw ? 2400 : 11000))
        assert(row.free <= visible)
        visible = row.free
      }
    }
  }
}
console.log({ shots, checks, over, closed, pairs, collisions })
assert.equal(closed, 0)
assert.equal(collisions, 0)
