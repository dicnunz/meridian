import { InstancedBufferAttribute, InstancedBufferGeometry, DynamicDrawUsage } from 'three'
import { bench, height, pitch, slot, span, cells, half } from './track.js'
import { yard as puzzle } from './keeper.js'
import { displayRun } from './exhibition.js'
import { bell } from '../survey.js'
import { smooth } from '../../land.js'
const groups = new Map()
const { sin, cos } = Math
const base = bench[1] + height
export function setupPieces(key, raw) {
  const g = new InstancedBufferGeometry()
  for (let [name, attr] of Object.entries(raw.attributes)) g.setAttribute(name, attr)
  g.setIndex(raw.index)
  const attr = () => new InstancedBufferAttribute(new Float32Array(4 * cells), 4).setUsage(DynamicDrawUsage)
  const fit = attr(),
    state = attr()
  g.setAttribute('fit', fit)
  g.setAttribute('orientation', state)
  g.instanceCount = 0
  groups.set(key, { g, fit, state, n: 0 })
  return g
}
function place(key, x, y, z, a, state = 0) {
  const b = groups.get(key)
  if (!b) return
  b.fit.setXYZW(b.n, bench[0] - z, base + y, bench[2] + x, bench[3] + a)
  if (key === 'axle') b.state.setXYZW(b.n, 0, 0, sin(state * 0.5), cos(state * 0.5))
  else b.state.setXYZW(b.n, 0, 0, 0, state)
  b.n++
}
let seen = -1,
  drawn = -1,
  oldFocus = -1,
  inPlay = false
export function updatePieces(p, t, fast) {
  if (!groups.size) return
  const d = (p.x - bell.x - bench[0]) ** 2 + (p.z - bell.z - bench[2]) ** 2 + (p.y - bell.top - base) ** 2
  if (!p.yard && (d >= (fast ? 13 * 13 : 24 * 24) || p.y < bell.top + 4)) {
    if (seen !== -1) {
      for (let g of groups.values()) g.g.instanceCount = 0
      seen = -1
    }
    return
  }
  // Show a running line to a passer-by. As soon as the player touches
  // the layout, leave their work on the table between visits.
  const film = p.takeTime !== undefined
  const idle = !p.yard && ((!puzzle.moves && !puzzle.playing && !puzzle.ended) || film)
  const yard = idle ? displayRun(t) : puzzle.update(t)
  const b = yard.board
  if (
    seen === yard.revision &&
    inPlay === yard.active &&
    oldFocus === yard.focus &&
    !yard.playing &&
    drawn > yard.anchor + 0.356
  )
    return
  seen = yard.revision
  drawn = t
  oldFocus = yard.focus
  inPlay = yard.active
  for (let g of groups.values()) g.n = 0
  for (let i = 0; i < cells; i++) {
    const [x, z] = slot(i)
    if (b.kind[i] < 0) {
      place((i + b.index * 3) % 5 === 0 ? 'cottage' : 'garden', x, 0.0, z, (i % 4) * half)
      continue
    }
    const phase = yard.anim(i, t) * half
    const dy = 0.0211 * sin(smooth(0, 0.239, t - yard.ticks[i]) * Math.PI)
    const live = !!(yard.test.mask & (1 << i))
    const chosen = inPlay && !yard.ended && !yard.playing
    const bit =
      (live ? 1 : 0) + (chosen && yard.focus === i ? 2 : 0) + (chosen && yard.hint?.i === i ? 4 : 0)
    place(b.kind[i] ? 'curve' : 'straight', x, dy, z, -phase, idle ? -2 : bit)
    if (b.stars.includes(i)) {
      // A marker always on the side opposite the curved track.
      const u = b.kind[i] ? 0.072 : 0,
        v = -0.114
      place(
        'star',
        x + u * cos(phase) - v * sin(phase),
        0.038 + dy,
        z + u * sin(phase) + v * cos(phase),
        0,
        live && !idle ? 1 : 0,
      )
    }
  }
  for (let side of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const current = side < 0 ? b.start : b.end
      const z = (j - 1.5) * pitch
      if (Math.abs(slot(current)[1] - z) > 0.1)
        place(
          (j + b.index + (side < 0 ? 1 : 0)) % 2 ? 'orchard' : 'lock',
          side * 1.571,
          0,
          z,
          side < 0 ? Math.PI : 0,
        )
    }
  place('depart', -span / 2, 0, slot(b.start)[1], Math.PI, idle ? -2 : 1)
  place('arrive', span / 2, 0, slot(b.end)[1], 0, idle ? -1 : yard.test.solved ? 1 : 0)
  for (let i = 0; i < 2; i++) {
    let [x, z, a] = yard.train[i]
    place(i ? 'tender' : 'engine', x, 0.071, z, -a)
  }
  const [x, z, a] = yard.train[0],
    [u, v, h] = yard.train[1]
  const spin = -yard.distance / 0.0348
  for (let j of [-0.089, -0.018, 0.053]) place('axle', x + cos(a) * j, 0.106, z + sin(a) * j, -a, spin)
  const offset = 0.012 * cos(spin)
  place('rod', x + cos(a) * offset, 0.106 + 0.012 * sin(spin), z + sin(a) * offset, -a)
  const m = x - 0.124 * cos(a),
    n = z - 0.124 * sin(a),
    r = u + 0.081 * cos(h),
    tender = v + 0.081 * sin(h)
  place('link', 0.5 * (m + r), 0.121, 0.5 * (n + tender), -Math.atan2(tender - n, r - m))
  for (let b of groups.values()) {
    b.g.instanceCount = b.n
    if (b.n) b.fit.needsUpdate = b.state.needsUpdate = true
  }
}
