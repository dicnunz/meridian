import assert from 'node:assert/strict'
import {
  legal,
  make,
  undo,
  first,
  fenOf,
  readTable,
  nextBoard,
  openGame,
  longMove,
  souvenir,
  tileAt,
  signature,
  check,
} from '../src/borough/gardens/law.js'
import { mates, studies, puzzleChoice, clubLog, recall } from '../src/borough/gardens/diagrams.js'
import { think, worth } from '../src/borough/gardens/clubPlayer.js'
import { carving, crest, boardBorder, chessCard, tile } from '../src/borough/gardens/chessmen.js'
import { measure } from './gardens/shapes.js'
import { composition } from '../src/borough/gardens/seats.js'
// Established move-generator test positions, including checks,
// promotions, unprotected rooks and discovered checks on en passant.
let leaves = 0
const cases = [
  [openGame, 20, 400, 8902, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 48, 2039, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 14, 191, 2812, 43238],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 6, 264, 9467],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 44, 1486, 62379],
]
function perft(p, n) {
  const before = fenOf(p)
  const m = legal(p)
  assert.equal(before, fenOf(p))
  if (n === 1) return m.length
  let total = 0
  for (let move of m) total += perft(nextBoard(p, move), n - 1)
  return total
}
for (let [fen, ...counts] of cases) {
  const p = readTable(fen)
  assert.equal(fenOf(p), fen)
  for (let i = 0; i < counts.length; i++) {
    let got = perft(p, i + 1)
    assert.equal(got, counts[i], fen + ' depth ' + (i + 1))
    leaves += got
  }
}
console.log('Perft verified', leaves)
function play(list, fen) {
  const g = first(fen)
  for (let t of list.split(' ')) assert(make(g, t), t)
  return g
}
let g = play('e2e4 h7h6 e4e5 d7d5 e5d6')
assert.equal(g.played.at(-1).text, 'exd6')
assert.equal(g.p.board[tileAt('d5')], 0)
assert.equal(g.p.board[tileAt('d6')], 1)
assert(undo(g))
assert(g.moves.some((m) => m.remove >= 0))
assert(!first('6k1/8/8/K2pP2r/8/8/8/8 w - d6 0 1').moves.some((m) => m.remove >= 0))
assert(!first('4kr2/8/8/8/8/8/8/4K2R w K - 0 1').moves.some((m) => m.rookFrom >= 0))
let castled = play('e1g1 e8c8', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
assert.equal(castled.p.rights, 0)
assert.deepEqual(
  castled.played.map((y) => y.text),
  ['O-O', 'O-O-O'],
)
const opening = play('e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7')
assert.equal(opening.end.label, 'Checkmate')
assert.equal(opening.end.winner, 1)
assert.match(souvenir(opening, 'Ada', 'Leo'), /4\. Qxf7# 1-0/)
const repetition = play('g1f3 b8c6 f3g1 c6b8 g1f3 b8c6 f3g1 c6b8')
assert.equal(repetition.end.label, 'Threefold repetition')
const stalemate = first('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')
assert.equal(stalemate.end?.label, 'Stalemate')
const hundred = play('b1b2', '5k2/8/8/8/6K1/8/8/1R6 w - - 99 79')
assert.equal(hundred.end.label, 'Fifty moves')
assert.equal(first('8/8/k7/8/8/3K4/8/B7 b - - 0 1').end.label, 'Insufficient material')
let answers = 0
for (let card of studies) {
  const game = first(card.fen)
  assert(!check(game.p) && !check(game.p, -game.p.side))
  assert(!game.end)
  const correct = game.moves.filter((m) => {
    if (card.count === 1) return mates(game.p, m)
    const after = nextBoard(game.p, m)
    const replies = legal(after)
    assert(!mates(game.p, m))
    if (!replies.length) return false
    return replies.every((r) => {
      const last = nextBoard(after, r)
      return legal(last).some((move) => mates(last, move))
    })
  })
  assert.deepEqual(correct.map(longMove), [card.key], card.name)
  for (let k = 0; k < card.count * 2 - 1; k++) {
    const m = puzzleChoice(game, card)
    assert(m && make(game, m), card.name)
    answers++
  }
  console.log(card.name, game.played.map((q) => q.text).join(' '))
  assert.equal(game.end?.label, 'Checkmate')
  assert.equal(
    recall({
      mode: 3,
      puzzle: studies.indexOf(card),
      seat: 1,
      moves: game.played.map(({ m }) => longMove(m)),
    }).game.end.label,
    'Checkmate',
  )
}
assert(!clubLog().write(0, 1, 1, g))
assert(!recall({ mode: 1, puzzle: 0, seat: -1, moves: ['e6f8'] }))
let seed = 261439
function r() {
  return ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}
let states = 0,
  searches = 0,
  nodes = 0
for (let start = 0; start < 12; start++) {
  let game = first(),
    fen = fenOf(game.p)
  for (let i = 0; i < 100 && !game.end; i++) {
    const s = signature(game.p)
    const score = worth(game.p)
    assert(Number.isFinite(score))
    assert.equal(signature(game.p), s)
    let m = game.moves[Math.floor(r() * game.moves.length)]
    if (i % 16 === 3) {
      const q = think(game, i % 48 === 3 ? 1 : 0, r, false)
      while (!q.pump(1.3)) {}
      assert(q.depth >= 1)
      assert.equal(signature(game.p), s)
      nodes += q.nodes
      searches++
      m = q.answer
    }
    assert(make(game, m))
    assert(!check(game.p, -game.p.side))
    states++
  }
  while (undo(game)) {}
  assert.equal(fen, fenOf(game.p))
}
for (let role = 1; role <= 6; role++) {
  const variants = measure(carving(role), 3, [570, 2220, 7500], 'role ' + role)
  for (let shape of variants) assert(Math.abs(crest[role] - shape.hi[1]) < 0.02)
}
measure(boardBorder, 3, [33, 1100, 4100])
measure(chessCard, 3, [240, 600, 600])
let angles = 0
for (let [w, h] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [840, 620],
  [845, 605],
  [3440, 1440],
  [1536, 780],
  [812, 375],
  [1600, 1200],
  [2560, 1080],
  [580, 310],
  [1080, 1920],
]) {
  for (let flip of [true, false])
    for (let flat of [true, false]) {
      globalThis.innerWidth = w
      globalThis.innerHeight = h
      const c = composition({ x: 0, z: 0, y: 0 }, { flip, flat, game: first() })
      c.camera({ set() {} }, { rotation: { set() {} }, updateProjectionMatrix() {} })
      for (let i = 0; i < 64; i++) {
        const [x, y] = c.center(i)
        assert(x > 0 && x < w && y > 0 && y < h, [w, h, x, y])
        if (i === 7) {
          const span = x - c.center(0)[0]
          assert(Math.abs(span) > Math.min(w, h) * 0.44, [w, h, span])
        }
        assert.equal(c.tile(x, y), i, [w, h, flip, flat, i])
        angles++
      }
    }
}
console.log({ leaves, answers, states, searches, nodes, angles })
