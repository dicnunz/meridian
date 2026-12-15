// Cooperative chess search. Iterative deepening keeps the last complete
// principal move available while yielding the frame to the rest of town.
import {
  king,
  queen,
  rook,
  bishop,
  knight,
  pawn,
  fileOf,
  rankOf,
  check,
  legal,
  nextBoard,
  signature,
  bare,
  longMove,
} from './law.js'
const { abs, max, min, sign, floor } = Math
const material = [0, 100, 316, 327, 506, 918, 0]
export const mate = 30000
const centre = (i) => 7 - abs(fileOf(i) - 3.5) - abs(rankOf(i) - 3.5)
const table = Array.from({ length: 7 }, (_, t) =>
  Int16Array.from({ length: 64 }, (_, i) => {
    const c = centre(i),
      f = fileOf(i),
      r = rankOf(i),
      middle = 3.5 - abs(f - 3.5)
    const home = r === 0
    if (t === pawn)
      return [0, -3, 3, 12, 21, 32, 65, 0][r] + middle * (r > 1 ? 4 : 1) + (middle > 2 && r === 1 ? -17 : 0)
    if (t === knight) return 9 * c + (home ? -17 : 0) + (f === 0 || f === 7 ? -12 : 0)
    if (t === bishop) return 4 * c + (home ? -11 : 0) + 9 * (r === 1 && (f === 1 || f === 6))
    if (t === rook) return (r === 6 ? 22 : 0) + (f === 3 || f === 4 ? 7 : 0)
    if (t === queen) return c * 2 + (r > 2 ? -4 : 0)
    if (t === king) return -(r >= 2 ? 48 : 23 * r) + (home && [1, 2, 6].includes(f) ? 39 : -4 * middle)
    return 0
  }),
)
const filePawns = new Int8Array(20)
export function worth(p) {
  const { board, side } = p
  let value = 0,
    wb = 0,
    bb = 0,
    forces = 0
  filePawns.fill(0)
  for (let i = 0; i < 64; i++) {
    const a = board[i]
    if (!a) continue
    const k = abs(a),
      s = sign(a)
    const index = s === 1 ? i : i ^ 56
    value += s * (material[k] + table[k][index])
    if (k === pawn) filePawns[(s === 1 ? 1 : 11) + fileOf(i)]++
    else {
      if (k === bishop) {
        if (s > 0) wb++
        else bb++
      }
      forces += material[k]
    }
  }
  if (wb >= 2) value += 32
  if (bb >= 2) value -= 32
  const stage = max(0, 1 - forces / 3571)
  for (let i = 0; i < 64; i++) {
    const a = board[i]
    if (!a) continue
    const k = abs(a)
    if (k !== pawn && k !== rook && k !== king) continue
    const s = sign(a),
      file = fileOf(i)
    const own = (s === 1 ? 1 : 11) + file,
      enemy = (s === 1 ? 11 : 1) + file
    const index = s === 1 ? i : i ^ 56
    if (k === pawn) {
      const stacked = filePawns[own] > 1
      let bonus = stacked ? -12 : 0
      if (!filePawns[own - 1] && !filePawns[own + 1]) bonus -= 13
      if (!filePawns[enemy - 1] && !filePawns[enemy] && !filePawns[enemy + 1]) {
        const rank = rankOf(index)
        bonus += rank * rank * (1.117 + stage * 1.824)
      }
      if ((file > 0 && board[i - 1 - 8 * s] === a) || (file < 7 && board[i + 1 - 8 * s] === a)) bonus += 9
      value += s * bonus
    } else if (k === rook) {
      if (!filePawns[own]) value += s * (filePawns[enemy] ? 10 : 22)
    } else {
      value += s * stage * (centre(i) * 9 - table[k][index])
      if (board[i + 8 * s] === s * pawn) value += s * (1 - stage) * 9
    }
  }
  return side * value + 6
}
const book = [
  'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6',
  'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6',
  'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6',
  'e2e4 e7e6 d2d4 d7d5 b1c3 f8b4',
  'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6',
  'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7',
  'c2c4 e7e5 b1c3 g8f6 g2g3 d7d5',
  'g1f3 d7d5 d2d4 g8f6 c2c4 e7e6',
].map((s) => s.split(' '))
function byBook(game, r) {
  if (game.played.length > 7) return
  const played = game.played.map(({ m }) => longMove(m))
  const options = book.filter((row) => played.every((v, i) => row[i] === v) && row.length > played.length)
  if (!options.length) return
  const line = options[floor(r() * options.length)]
  return game.moves.find((m) => longMove(m) === line[played.length])
}
const code = (m) => m.from + (m.to << 6) + (m.upgrade << 12)
export const limits = [
  { depth: 2, nodes: 1424, drop: 212 },
  { depth: 4, nodes: 16213, drop: 22 },
  { depth: 5, nodes: 35787, drop: 0 },
]
export function think(game, level = 1, r = Math.random, bookAllowed = true, overrides = null) {
  const { p } = game
  const config = overrides || limits[level]
  const choice = bookAllowed && byBook(game, r)
  const state = {
    answer: choice || game.moves[0],
    score: 0,
    depth: 0,
    nodes: 0,
    done: !!choice || !!game.end,
  }
  const tt = new Map(),
    history = new Int32Array(4096)
  const line = game.keys.slice(0, -1)
  const killers = new Int32Array(64)
  function order(m, prime, ply) {
    const k = code(m)
    if (k === prime) return 1000000
    if (m.upgrade) return 45000 + material[m.upgrade]
    if (m.take) return 21000 + material[m.take] * 9 - material[m.role]
    if (k === killers[ply]) return 17500
    if (m.rookFrom >= 0) return 13500
    return min(11000, history[k]) + centre(m.to) * 3
  }
  function rank(moves, prime, ply) {
    for (let m of moves) m.priority = order(m, prime, ply)
    moves.sort((a, b) => b.priority - a.priority)
  }
  const repeated = (sig, half) => {
    if (half < 4) return false
    let count = 0
    for (let i = line.length - 2; i >= max(0, line.length - half); i -= 2)
      if (sig === line[i] && ++count >= 2) return true
    return false
  }
  function* search(p, depth, alpha, beta, ply) {
    state.nodes++
    if (!(state.nodes % 15)) yield
    const checked = check(p)
    const quiet = depth <= 0
    if (!checked && quiet) {
      const test = worth(p)
      if (test >= beta) return test
      if (test > alpha) alpha = test
    }
    const moves = legal(p, quiet && !checked)
    if (!moves.length) {
      if (checked) return ply - mate
      if (!quiet || (depth === 0 && !legal(p).length)) return 0
      return alpha
    }
    if (p.half >= 100 || bare(p)) return 0
    if (depth <= -4) return checked ? worth(p) : alpha
    const sig = signature(p, moves)
    if (repeated(sig, p.half)) return 0
    const record = tt.get(sig)
    if (record && record.depth >= depth && abs(record.score) < mate - 100) {
      if (
        record.flag === 0 ||
        (record.flag < 0 && record.score <= alpha) ||
        (record.flag > 0 && record.score >= beta)
      )
        return record.score
    }
    rank(moves, record?.pick ?? -1, ply)
    line.push(sig)
    const window = alpha
    let best = -mate,
      pick = -1
    for (let m of moves) {
      const result = -(yield* search(nextBoard(p, m), depth - 1, -beta, -alpha, ply + 1))
      if (result > best) {
        best = result
        pick = code(m)
      }
      if (result > alpha) alpha = result
      if (alpha >= beta) {
        if (!m.take && !m.upgrade) {
          killers[ply] = code(m)
          history[code(m)] += max(1, depth * depth)
        }
        break
      }
    }
    line.pop()
    if (depth > 0)
      tt.set(sig, { depth, score: alpha, pick, flag: alpha <= window ? -1 : alpha >= beta ? 1 : 0 })
    return alpha
  }
  function* deepen() {
    const moves = game.moves.map((m) => ({ ...m }))
    line.push(game.keys.at(-1))
    const bias = new Map()
    for (let m of moves) bias.set(code(m), (r() - 0.5) * config.drop)
    for (let depth = 1; depth <= config.depth; depth++) {
      rank(moves, code(state.answer), 0)
      let best = -Infinity,
        answer
      for (let m of moves) {
        const offset = bias.get(code(m))
        const alpha = max(-mate, best - offset)
        const val = -(yield* search(nextBoard(p, m), depth - 1, -mate, -alpha, 1))
        const total = val + offset
        if (total > best) {
          best = total
          answer = m
        }
      }
      state.depth = depth
      state.answer = answer
      state.score = best - bias.get(code(answer))
      if (abs(state.score) > mate - 42) break
    }
  }
  const work = deepen()
  state.pump = (ms = 1.85) => {
    if (state.done) return true
    const deadline = performance.now() + ms
    do {
      if (work.next().done || state.nodes >= config.nodes) {
        state.done = true
        break
      }
    } while (performance.now() < deadline)
    return state.done
  }
  return state
}
