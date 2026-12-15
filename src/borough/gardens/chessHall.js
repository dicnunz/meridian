import { bell } from '../../bell/survey.js'
import { mesh, U } from '../../render.js'
import { smooth, mix } from '../../land.js'
import { drawList } from '../placements.js'
import { job } from '../roadside.js'
import { boardBorder, chessCard, carving, crust, tile, squareSize, cx, cz } from './chessmen.js'
import { first, check, kingOf, rankOf, fileOf, knight } from './law.js'
const { abs, hypot, sin, PI, floor } = Math

export function chessHall(plan, draw, paint) {
  const s = plan.game
  draw('board', boardBorder, [
    [2, 12, 6, 0, 0],
    [1, 44, 25, 0, 0],
    [0, 286, 159, 0, 0],
  ])
  draw('playbill', chessCard, [
    [1, 29, 12, 17, 6],
    [0, 193, 108, 91, 41],
  ])
  const X = bell.x + s.x,
    Z = bell.z + s.z,
    Y = s.y + crust
  const masks = new Float32Array(64)
  const ready = first()
  let batches = []
  function batch(build, tier, name) {
    const geo = job(build, tier)
    const { mesh: g } = drawList(geo, { n: 64 })
    const data = g.attributes.siting.data
    const o = mesh(g, paint, 0.096)
    o.position.set(X, Y, Z)
    o.userData.rigidRadius = 8.917
    o.userData.kind = 'board-' + name
    return { g, data, o, n: 0 }
  }
  let dirty = true
  function put(id, make, tier, name, x, y, z, a, k, u, v, w, scale = 1) {
    let b = batches[id]
    if (!b) b = batches[id] = batch(make, tier, name)
    const i = b.n++ * 12,
      A = b.data.array
    A[i] = x
    A[i + 1] = y
    A[i + 2] = z
    A[i + 3] = a
    A[i + 4] = A[i + 5] = A[i + 6] = scale
    A[i + 7] = 0
    A[i + 8] = k
    A[i + 9] = u
    A[i + 10] = v
    A[i + 11] = w
  }
  const molds = Array.from({ length: 7 }, (_, role) => (role ? carving(role) : null))
  let wasNear = false,
    prev
  const tiles = new Float32Array(64 * 3)
  const where = (x, z) => {
    const u = floor(x / squareSize + 4),
      v = floor(-z / squareSize + 4)
    return u < 0 || u >= 8 || v < 0 || v >= 8 ? -1 : u + v * 8
  }
  return (p) => {
    const eye = U.eye.value
    const dis = hypot(eye.x - X, eye.y - Y, eye.z - Z)
    if (dis > 167) {
      if (wasNear) for (let b of batches) if (b) b.o.visible = false
      wasNear = false
      return
    }
    const play = p.pastime?.chess
    const simple = dis > 42
    const state = play?.game || ready
    if (!play && wasNear && simple && prev === ready && !dirty) return
    prev = state
    wasNear = true
    dirty = !simple
    for (let b of batches) if (b) b.n = 0
    const { board, side } = state.p
    const swipe = play?.animation
    const last = state.played.at(-1)?.m
    tiles.fill(0)
    function place(role, x, y, z, scale = 1) {
      if (!role || scale < 0.006) return
      const distance = hypot(eye.x - X - x, eye.y - Y - y, eye.z - Z - z)
      const quality = distance < 5.116 ? 2 : distance < (play ? 32.16 : 21.314) ? 1 : 0
      const r = abs(role)
      put(
        2 + r * 3 + quality,
        molds[r],
        quality,
        'man',
        x,
        y,
        z,
        role > 0 ? PI : 0,
        role,
        0,
        0,
        (r - 3) * 0.093,
        scale,
      )
      let i = where(x, z)
      const energy = (0.579 * scale) / (1 + 5 * abs(y))
      if (i >= 0 && tiles[3 * i + 2] < energy) {
        tiles[3 * i] = (x - cx(i)) / squareSize
        tiles[3 * i + 1] = (cz(i) - z) / squareSize
        tiles[3 * i + 2] = energy
      }
    }
    masks.fill(0)
    for (let i = 0; i < 64; i++) {
      const moving = swipe && (i === swipe.m.to || i === swipe.m.rookTo)
      if (!moving) place(board[i], cx(i), 0, cz(i))
    }
    if (swipe) {
      const { m, t, prev } = swipe
      const u = smooth(0.081, 0.938, t),
        high = sin(PI * u)
      const x = mix(cx(m.from), cx(m.to), u),
        z = mix(cz(m.from), cz(m.to), u)
      if (m.take) {
        const i = m.remove >= 0 ? m.remove : m.to
        place(prev.board[i], cx(i), 0, cz(i), 1 - smooth(0.227, 0.731, t))
      }
      if (m.rookFrom >= 0)
        place(
          prev.board[m.rookFrom],
          mix(cx(m.rookFrom), cx(m.rookTo), u),
          0.137 * high,
          mix(cz(m.rookFrom), cz(m.rookTo), u),
        )
      let jump = m.role === knight ? 1.128 : m.rookFrom >= 0 ? 1.187 : 0.196
      place(
        m.upgrade && u > 0.648 ? board[m.to] : prev.board[m.from],
        x,
        high * jump,
        z,
        m.upgrade ? 0.12 + 0.88 * abs(2 * smooth(0.531, 0.837, u) - 1) : 1,
      )
    }
    if (last) {
      masks[last.from] = 4
      masks[last.to] = 4
    }
    if (play && !play.panel) {
      if (play.hint) {
        masks[play.hint.from] = 1
        masks[play.hint.to] = 5
      }
      const pick = play.selected
      if (pick >= 0) {
        masks[pick] = 1
        for (let m of state.moves) if (m.from === pick) masks[m.to] = m.take ? 3 : 2
      }
      if (check(state.p)) masks[kingOf(state.p, side)] = 6
      if (play.cursor >= 0 && !swipe) masks[play.cursor] += 16
    }
    for (let i = 0; i < 64; i++) {
      const k = (rankOf(i) + fileOf(i)) % 2
      put(
        k,
        tile,
        k,
        'tile',
        cx(i),
        0,
        cz(i),
        0,
        masks[i],
        tiles[3 * i],
        tiles[3 * i + 1],
        tiles[3 * i + 2],
      )
    }
    for (let b of batches) {
      if (!b) continue
      b.o.visible = b.n > 0
      if (!b.n) continue
      b.g.instanceCount = b.n
      b.data.clearUpdateRanges()
      b.data.addUpdateRange(0, b.n * 12)
      b.data.needsUpdate = true
    }
  }
}
