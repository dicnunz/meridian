// Original studies for the club at Warwick Square. Each card has
// one key move. In the two-movers every legal defence admits mate.
// Use an illustrative reply and accept any mating continuation.
import { first, make, openGame, longMove, legal, nextBoard, check } from './law.js'
export const studies = [
  ['Long file', '5Brk/n4p2/1K2R3/8/B7/8/2p5/8 w', 'e6h6'],
  ['Opposition', '4q3/8/8/8/2P5/3k4/7b/5K2 b', 'e8e2'],
  ['Corner seat', 'k7/6p1/K7/5P2/8/6P1/1R6/3B4 w', 'd1f3'],
  ['Broken guard', '8/7r/8/1k6/7n/5P2/2p3P1/7K b', 'h4f3'],
  ['Four choices', '8/1PkN4/8/1p1Q4/8/1K6/8/8 w', 'b7b8q'],
  ['A clear line', '7k/n1N5/5K2/8/8/5R2/1QB5/8 w', 'f6f7'],
  ['Two doors', '8/4n3/k7/7n/8/4P3/7K/4q3 b', 'e1f2', 'h2h1'],
  ['The battery', '8/k7/1p5B/1p4R1/8/7N/4R2K/8 w', 'g5g7', 'a7a6'],
  ['Empty diagonal', '8/q7/8/2b5/8/4k3/1P6/6K1 b', 'e3f3', 'g1f1'],
  ['Bridgework', '1k2n3/3P2b1/8/K6P/8/8/3B4/4Q3 w', 'd7e8q', 'b8a7'],
  ['Out of time', '6k1/1p2p2R/6K1/6N1/8/8/8/8 w', 'g5f7', 'g8f8'],
  ['The quiet move', '8/8/8/3q3k/8/5P2/p7/5Kb1 b', 'd5d2', 'f1g1'],
].map(([name, fen, key, reply]) => ({ name, fen: fen + ' - - 0 1', key, reply, count: reply ? 2 : 1 }))
export const albumName = 'meridian-warwick-games-v1'
export const puzzleChoice = (game, card) => {
  if (!game.played.length) return game.moves.find((m) => longMove(m) === card.key)
  if (game.played.length === 1) return game.moves.find((m) => longMove(m) === card.reply)
  return game.moves.find((m) => mates(game.p, m))
}
export const mates = (p, m) => {
  const q = nextBoard(p, m)
  return check(q) && !legal(q).length
}
export function recall(data) {
  try {
    const { mode, seat, puzzle, moves } = data
    if (
      ![0, 1, 2, 3].includes(mode) ||
      ![1, -1].includes(seat) ||
      !studies[puzzle] ||
      !Array.isArray(moves) ||
      moves.length > 800
    )
      return
    const task = mode === 3 ? studies[puzzle] : null
    const game = first(task?.fen || openGame)
    for (let choice of moves) if (!make(game, choice)) return
    return { mode, seat, puzzle, game }
  } catch {}
}
export function clubLog() {
  let wins = [0, 0],
    finished = [],
    recent
  try {
    const data = JSON.parse(localStorage.getItem(albumName))
    if (data) {
      for (let k = 0; k < 2; k++) wins[k] = Math.max(0, Math.min(99999, +data.wins[k] || 0))
      finished = studies.map((_, i) => !!data.studies[i])
      recent = recall(data.recent)
    }
  } catch {}
  function write(mode, seat, puzzle, game) {
    try {
      const recent = { mode, seat, puzzle, moves: game.played.map(({ m }) => longMove(m)) }
      localStorage.setItem(albumName, JSON.stringify({ wins, studies: finished, recent }))
      return true
    } catch {
      return false
    }
  }
  return { wins, finished, recent, write }
}
