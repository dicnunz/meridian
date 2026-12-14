import { drawbar } from './running.js'
import { layout, solve, check, distance, slot, span, cells, stages, columns, rows, step } from './track.js'
const stepKey = 'meridian.yard.2'
const { min, max, abs } = Math
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
// An engine at rest leaves room for its tender on the approach track.
const origin = 0.213
export function yardkeeper(storage = () => localStorage) {
  const medals = {}
  const k = {
    revision: 0,
    focus: -1,
    last: -1,
    active: false,
    medals,
    at: 0,
    start: 0,
    playing: false,
    ended: false,
    anchor: -1,
    train: [],
    audio: [],
    index: 0,
  }
  const angles = new Float32Array(cells),
    ticks = new Float32Array(cells),
    prev = new Float32Array(cells)
  const touch = () => ++k.revision
  let prior = 0,
    back = []
  function save() {
    try {
      storage().setItem(stepKey, JSON.stringify({ medals, index: k.index }))
    } catch {}
  }
  function chirp(key) {
    if (k.active && k.audio.length < 8) k.audio.push({ at: k.at, key })
  }
  let id = 0
  try {
    const body = JSON.parse(storage().getItem(stepKey))
    if (Number.isInteger(body.index) && body.index >= 0 && body.index < stages) id = body.index
    for (let i = 0; i < stages; i++)
      if (Number.isInteger(body.medals[i]) && body.medals[i] > 0 && body.medals[i] < 10000)
        medals[i] = body.medals[i]
  } catch {}
  function load(i, ring = true) {
    k.index = (i + stages) % stages
    const b = (k.board = layout(k.index))
    k.test = check(b)
    k.playing = k.ended = false
    k.start = 0
    k.length = 0
    k.moves = 0
    k.anchor = -1
    k.focus = b.start
    k.hint = null
    k.last = -1
    back = []
    angles.set(b.turn)
    ticks.fill(-3)
    prev.set(angles)
    if (ring) {
      save()
      chirp('switch')
    }
    touch()
  }
  function setFocus(i) {
    if (i < 0 || i >= cells || k.board.kind[i] < 0 || k.focus === i) return
    k.focus = i
  }
  function go(d) {
    let i = k.focus
    for (let a = 0; a < Math.max(rows, columns); a++) {
      let j = step(i, d)
      if (j < 0) {
        for (let u = step(i, (d + 2) % 4); u >= 0; u = step(u, (d + 2) % 4)) i = u
        j = i
      }
      if (k.board.kind[j] >= 0) {
        setFocus(j)
        return
      }
      i = j
    }
  }
  function anim(i, when) {
    const pos = angles[i]
    const u = ease((when - ticks[i]) / 0.241)
    return prev[i] + (pos - prev[i]) * u
  }
  function turn(i, d = 1, undoing = false) {
    if (k.playing || k.ended || i < 0 || i >= cells || k.board.kind[i] < 0) return false
    if (!undoing) back.push([i, d])
    k.last = i
    k.anchor = k.at
    setFocus(i)
    k.moves = back.length
    prev[i] = anim(i, k.at)
    ticks[i] = k.at
    angles[i] += d
    k.board.turn[i] = (k.board.turn[i] + d) & 3
    k.test = check(k.board)
    k.hint = null
    if (k.test.solved) {
      k.playing = true
      k.start = k.at + 0.414
      k.length = distance(k.test.path) - 0.097 - origin
      k.duration = k.length / 1.184 + 0.418
      prior = -1
    }
    touch()
    chirp(undoing ? 'undo' : 'turn')
    return true
  }
  function undo() {
    if (k.playing || k.ended || !back.length) return false
    let [i, d] = back.pop()
    return turn(i, -d, true)
  }
  function help() {
    if (k.playing || k.ended) return
    const best = solve(k.board)
    const n = best.steps?.find((it) => it.move)
    if (!n) return
    k.hint = { ...n, cost: best.cost }
    setFocus(n.i)
    touch()
    chirp('hint')
    return k.hint
  }
  function end() {
    k.ended = true
    k.playing = false
    k.record = !medals[k.index] || k.moves < medals[k.index]
    if (k.record) {
      medals[k.index] = k.moves
      save()
    }
    touch()
    chirp('arrival')
  }
  function update(t) {
    if (t < k.at - 0.166) {
      const delta = t - k.at
      if (k.playing) k.start += delta
      for (let i = 0; i < cells; i++) ticks[i] += delta
    }
    k.at = t
    let s = 0
    if (k.playing) {
      let v = max(0, min(1, (t - k.start) / k.duration))
      // Short, smooth acceleration ramps with a uniform cruising speed.
      const a = 0.367 / k.duration
      let u =
        (v < a ? (0.5 * v * v) / a : v > 1 - a ? 1 - a - (0.5 * (1 - v) ** 2) / a : v - 0.5 * a) / (1 - a)
      s = k.length * u
      let pulse = Math.floor(s * 4.834)
      if (t >= k.start && pulse !== prior) {
        chirp(!pulse ? 'whistle' : pulse % 2 ? 'clack' : 'train')
        prior = pulse
      }
      if (v >= 1) end()
    }
    if (k.ended) s = k.length
    if (k.ended || k.playing) {
      drawbar(k.test.path, s + origin, k.train)
    } else {
      let z = slot(k.board.start)[1]
      k.train[0] = [-span / 2 - 0.199, z, 0]
      k.train[1] = [-span / 2 - 0.442, z, 0]
    }
    k.distance = s
    return k
  }
  Object.assign(k, { turn, help, undo, update, load, go, setFocus, anim, angles, ticks })
  load(id, false)
  update(0)
  return k
}
export const yard = yardkeeper()
