// Spring lines follow the exact horn positions including the floating
// angle of the launch. A length wound back on the pier goes slack before
// the running end falls, leaving the skipper a clear path aft.
import * as T from 'three'
import { outerTie, anchors, finish as F } from './pattern.js'
import { lineTension } from './boarding.js'
import { piers, clamp } from '../../land.js'
const { sin, cos, PI } = Math
const ready = piers.map((d) => ({
  at: d,
  lines: [0, 1].map(
    (i) =>
      new T.Vector3(
        -anchors[0] * d.v + anchors[2 + i] * d.u,
        anchors[1] + 0.046,
        anchors[0] * d.u + anchors[2 + i] * d.v,
      ),
  ),
}))
export function dockLine(mesh, mat) {
  const g = new T.BufferGeometry(),
    n = 19,
    h = 7,
    v = 2 * (n + 1) * (h + 1)
  const index = [],
    tint = []
  for (let i = 0; i < 2; i++)
    for (let j = 0; j <= n; j++)
      for (let k = 0; k <= h; k++) {
        const a = tint.length / 4
        tint.push(150 + (k % 2) * 33, 121 + (k % 2) * 39, 79 + (k % 2) * 37, F.cord)
        if (k && j) index.push(a - h - 2, a - h - 1, a, a - h - 2, a, a - 1)
      }
  const normal = new T.BufferAttribute(new Float32Array(v * 3), 3).setUsage(T.DynamicDrawUsage)
  const position = new T.BufferAttribute(new Float32Array(v * 3), 3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('normal', normal)
  g.setAttribute('position', position)
  g.setAttribute('uv', new T.BufferAttribute(new Uint8Array(v * 2), 2, true))
  g.setAttribute('tint', new T.Uint8BufferAttribute(tint, 4, true))
  g.setAttribute('reach', new T.Uint8BufferAttribute(new Uint8Array(v * 2).fill(216), 2, true))
  g.setIndex(index)
  const ob = mesh(g, mat, 1)
  ob.userData.kind = 'slip-lines'
  ob.userData.rigidRadius = 10
  const start = new T.Vector3(),
    end = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const a = new T.Vector3(),
    b = new T.Vector3(),
    axis = new T.Vector3()
  const q = new T.Vector3(),
    dir = new T.Vector3()
  return (boat, p, time, heading) => {
    ob.visible = false
    const m = lineTension(p, time)
    if (m < 0.01 || !boat.visible) return
    const d = ready.find(
      ({ at: { x, z } }) => Math.abs(x - boat.position.x) < 60 && Math.abs(z - boat.position.z) < 60,
    )
    if (!d || Math.hypot(p.x - boat.position.x, p.z - boat.position.z, p.y) > 60) return
    ob.visible = true
    ob.position.copy(boat.position)
    const side = cos(heading - d.at.yaw) > 0 ? 1 : -1
    let u = 0
    for (let i = 0; i < 2; i++) {
      end.set(...outerTie(side > 0 ? i : 1 - i, side)).applyQuaternion(boat.quaternion)
      start
        .copy(d.lines[i])
        .add(q.set(d.at.x, 0, d.at.z))
        .sub(boat.position)
      const reach = clamp(m * 1.25 - (i ? 0.25 : 0))
      end.lerpVectors(start, end, reach)
      end.y -= 0.55 * sin(PI * reach)
      const slack = (0.101 + 0.199 * (1 - reach)) * Math.min(1, reach * 3)
      for (let j = 0; j <= n; j++) {
        const t = j / n
        q.lerpVectors(start, end, t)
        q.y -= slack * 4 * t * (1 - t)
        axis.subVectors(end, start)
        axis.y -= 4 * slack * (1 - 2 * t)
        axis.normalize()
        a.crossVectors(axis, up).normalize()
        b.crossVectors(axis, a)
        for (let k = 0; k <= h; k++) {
          const spin = (k * 2 * PI) / h + 1.821 * t
          dir.copy(a).multiplyScalar(cos(spin)).addScaledVector(b, sin(spin))
          normal.setXYZ(u, dir.x, dir.y, dir.z)
          position.setXYZ(u++, q.x + dir.x * 0.014, q.y + dir.y * 0.014, q.z + dir.z * 0.014)
        }
      }
    }
    normal.needsUpdate = position.needsUpdate = true
  }
}
