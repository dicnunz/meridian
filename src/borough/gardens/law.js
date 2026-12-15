// Warwick Square. Files run west to east and White comes up the board.
// Represent the sides by the sign of each piece. No external service,
// random dice or timing dependency in the rules or the move record.
const { abs, min, sign } = Math
export const pawn = 1,
  knight = 2,
  bishop = 3,
  rook = 4,
  queen = 5,
  king = 6
export const roles = ['', 'Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King']
export const symbols = ' PNBRQK'
export const fileOf = (i) => i & 7,
  rankOf = (i) => i >> 3
export const files = 'abcdefgh'
export const square = (i) => files[fileOf(i)] + (rankOf(i) + 1)
export const tileAt = (s) => files.indexOf(s[0]) + 8 * (Number(s[1]) - 1)
export const openGame = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const straight = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
const across = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
]
const jumps = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
]
const rays = Array.from({ length: 64 }, (_, i) => {
  const path = ([u, v]) => {
    const result = []
    for (let x = fileOf(i) + u, z = rankOf(i) + v; x >= 0 && x < 8 && z >= 0 && z < 8; x += u, z += v)
      result.push(x + z * 8)
    return result
  }
  const starts = (jump) =>
    jump
      .map(path)
      .filter((a) => a.length)
      .map((a) => a[0])
  const lateral = straight.map(path)
  const diagonal = across.map(path)
  const land = [...lateral, ...diagonal]
  return {
    lateral,
    diagonal,
    land,
    neighbours: starts([...straight, ...across]),
    knight: starts(jumps),
    white: starts([
      [-1, 1],
      [1, 1],
    ]),
    black: starts([
      [-1, -1],
      [1, -1],
    ]),
  }
})
const wings = 'KQkq'
export function readTable(fen = openGame) {
  const [rows, side, castle, en, half, number] = fen.split(' ')
  const board = new Int8Array(64)
  const lines = rows.split('/').reverse()
  if (lines.length !== 8) throw Error('Ranks')
  const kings = [-1, -1]
  for (let rank = 0; rank < 8; rank++) {
    let col = 0
    for (let c of lines[rank]) {
      if (Number(c) > 0) {
        col += Number(c)
        continue
      }
      const r = symbols.indexOf(c.toUpperCase())
      if (r < 1 || col >= 8) throw Error('Square')
      const s = c.toUpperCase() === c ? 1 : -1
      const p = 8 * rank + col++
      board[p] = s * r
      if (r === king) kings[s === 1 ? 0 : 1] = p
    }
    if (col !== 8) throw Error('File count')
  }
  if (min(...kings) < 0) throw Error('King missing')
  let rights = 0
  for (let i = 0; i < 4; i++) if (castle.includes(wings[i])) rights |= 1 << i
  return {
    board,
    side: side === 'w' ? 1 : -1,
    white: kings[0],
    black: kings[1],
    rights,
    ep: en === '-' ? -1 : tileAt(en),
    half: +half || 0,
    number: +number || 1,
  }
}
export function fenOf(state) {
  const { board, side, rights, ep, number, half } = state
  const lines = []
  for (let rank = 7; rank >= 0; rank--) {
    let line = '',
      gap = 0
    for (let i = rank * 8; i < rank * 8 + 8; i++) {
      const role = board[i]
      if (role === 0) {
        gap++
        continue
      }
      if (gap) line += gap
      gap = 0
      line += role > 0 ? symbols[role] : symbols[-role].toLowerCase()
    }
    if (gap) line += gap
    lines.push(line)
  }
  const castles = [...wings].filter((c, k) => rights & (1 << k)).join('') || '-'
  return [lines.join('/'), side === 1 ? 'w' : 'b', castles, ep < 0 ? '-' : square(ep), half, number].join(
    ' ',
  )
}
export function attacked(board, i, enemy) {
  const ray = rays[i]
  for (let x of enemy === 1 ? ray.black : ray.white) if (board[x] === enemy * pawn) return true
  for (let x of ray.knight) if (board[x] === enemy * knight) return true
  for (let x of ray.neighbours) if (board[x] === enemy * king) return true
  for (let j = 0; j < 8; j++) {
    for (let x of ray.land[j]) {
      const n = board[x]
      if (!n) continue
      if (n === enemy * queen || n === enemy * (j < 4 ? rook : bishop)) return true
      break
    }
  }
  return false
}
export const kingOf = (p, side) => (side > 0 ? p.white : p.black)
export const check = (p, side = p.side) => attacked(p.board, kingOf(p, side), -side)
const permissions = new Uint8Array(64).fill(15)
permissions[4] = 12
permissions[60] = 3
permissions[0] = 13
permissions[7] = 14
permissions[56] = 7
permissions[63] = 11
export function nextBoard(p, m) {
  const { from: a, to: b, upgrade, remove, rookFrom, rookTo, role } = m
  const board = p.board.slice(),
    s = p.side
  board[a] = 0
  if (remove >= 0) board[remove] = 0
  if (rookFrom >= 0) {
    board[rookFrom] = 0
    board[rookTo] = s * rook
  }
  board[b] = (upgrade || role) * s
  return {
    board,
    side: -s,
    white: role === king && s > 0 ? b : p.white,
    black: role === king && s < 0 ? b : p.black,
    rights: p.rights & permissions[a] & permissions[b],
    ep: role === pawn && abs(a - b) === 16 ? (a + b) >> 1 : -1,
    half: role === pawn || m.take ? 0 : p.half + 1,
    number: p.number + (s < 0 ? 1 : 0),
  }
}
// Test candidate moves on the current array and restore each changed
// square before yielding a legal choice. This also catches discovered
// checks where en passant vacates both squares on the same rank.
export function legal(p, tactical = false) {
  const { board, side: s, ep, rights } = p
  const anchor = kingOf(p, s),
    result = []
  let from, role
  function play(to, upgrade = 0, remove = -1, rookFrom = -1, rookTo = -1) {
    const target = board[to]
    const take = remove >= 0 ? pawn : abs(target)
    if (tactical && !take && !upgrade) return
    const before = board[from]
    board[from] = 0
    board[to] = s * (upgrade || role)
    if (remove >= 0) board[remove] = 0
    if (rookFrom >= 0) {
      board[rookFrom] = 0
      board[rookTo] = s * rook
    }
    const illegal = attacked(board, role === king ? to : anchor, -s)
    board[from] = before
    board[to] = target
    if (remove >= 0) board[remove] = -s * pawn
    if (rookFrom >= 0) {
      board[rookFrom] = s * rook
      board[rookTo] = 0
    }
    if (!illegal) result.push({ from, to, role, take, upgrade, remove, rookFrom, rookTo })
  }
  function walk(to) {
    if (to < 8 || to >= 56) {
      play(to, queen)
      play(to, rook)
      play(to, bishop)
      play(to, knight)
    } else play(to)
  }
  for (from = 0; from < 64; from++) {
    role = board[from] * s
    if (role <= 0) continue
    const ray = rays[from]
    if (role === pawn) {
      const ahead = from + 8 * s
      if (board[ahead] === 0) {
        walk(ahead)
        if (rankOf(from) === (s > 0 ? 1 : 6) && board[ahead + 8 * s] === 0) play(ahead + 8 * s)
      }
      for (let t of s > 0 ? ray.white : ray.black) {
        if (board[t] * s < 0) walk(t)
        else if (t === ep && !board[t] && board[t - 8 * s] === -s * pawn) play(t, 0, t - 8 * s)
      }
    } else if (role === knight) {
      for (let t of ray.knight) if (board[t] * s <= 0) play(t)
    } else if (role === king) {
      for (let t of ray.neighbours) if (board[t] * s <= 0) play(t)
      if (!tactical && rights && from === (s === 1 ? 4 : 60) && !attacked(board, from, -s)) {
        const flag = s === 1 ? 1 : 4
        if (
          rights & flag &&
          !board[from + 1] &&
          !board[from + 2] &&
          board[from + 3] === s * rook &&
          !attacked(board, from + 1, -s)
        )
          play(from + 2, 0, -1, from + 3, from + 1)
        if (
          rights & (flag * 2) &&
          !board[from - 1] &&
          !board[from - 2] &&
          !board[from - 3] &&
          board[from - 4] === s * rook &&
          !attacked(board, from - 1, -s)
        )
          play(from - 2, 0, -1, from - 4, from - 1)
      }
    } else {
      for (let path of role === queen ? ray.land : role === rook ? ray.lateral : ray.diagonal) {
        for (let t of path) {
          const block = board[t] * s
          if (block <= 0) play(t)
          if (block) break
        }
      }
    }
  }
  return result
}
export function bare(p) {
  let material = 0,
    same = true,
    hue = -1
  for (let i = 0; i < 64; i++) {
    const a = abs(p.board[i])
    if (!a || a === king) continue
    if (a !== knight && a !== bishop) return false
    const f = (fileOf(i) + rankOf(i)) & 1
    if (a === knight || (hue !== -1 && hue !== f)) same = false
    hue = f
    material++
  }
  return material <= 1 || same
}
export function signature(p, moves) {
  const ep = p.ep < 0 || !(moves || legal(p)).some((m) => m.remove >= 0) ? -1 : p.ep
  return String.fromCharCode(...p.board, p.side, p.rights, ep)
}
export const longMove = (m) =>
  square(m.from) + square(m.to) + (m.upgrade ? symbols[m.upgrade].toLowerCase() : '')
export function notation(m, choices, target, replies) {
  let note = ''
  if (m.rookFrom >= 0) note = m.to > m.from ? 'O-O' : 'O-O-O'
  else {
    if (m.role !== pawn) {
      note += symbols[m.role]
      const alts = choices.filter((q) => q.to === m.to && q.role === m.role && q.from !== m.from)
      const col = fileOf(m.from),
        row = rankOf(m.from)
      if (alts.length) {
        if (alts.every((q) => fileOf(q.from) !== col)) note += files[col]
        else if (alts.every((q) => rankOf(q.from) !== row)) note += String(row + 1)
        else note += square(m.from)
      }
    } else if (m.take) note += files[fileOf(m.from)]
    if (m.take) note += 'x'
    note += square(m.to)
    if (m.upgrade) note += '=' + symbols[m.upgrade]
  }
  if (check(target)) note += replies.length ? '+' : '#'
  return note
}
function outcome(p, moves, keys) {
  const checked = check(p)
  const draw = (label) => ({ result: '1/2-1/2', winner: 0, label })
  if (!moves.length) {
    if (checked) return { result: p.side > 0 ? '0-1' : '1-0', winner: -p.side, label: 'Checkmate' }
    return draw('Stalemate')
  }
  if (bare(p)) return draw('Insufficient material')
  if (p.half >= 100) return draw('Fifty moves')
  if (keys.length > 4 && keys.filter((k) => k === keys.at(-1)).length >= 3)
    return draw('Threefold repetition')
  return null
}
export function first(fen = openGame) {
  const p = readTable(fen)
  const moves = legal(p),
    keys = [signature(p, moves)]
  return { p, moves, keys, fen, played: [], history: [], end: outcome(p, moves, keys) }
}
export function make(game, move) {
  const m = game.moves.find((a) =>
    typeof move === 'string'
      ? longMove(a) === move
      : a.from === move.from && a.to === move.to && a.upgrade === move.upgrade,
  )
  if (game.end || !m) return false
  const p = nextBoard(game.p, m),
    moves = legal(p)
  const text = notation(m, game.moves, p, moves)
  game.history.push(game.p)
  game.played.push({ m, text })
  game.keys.push(signature(p, moves))
  game.p = p
  game.moves = moves
  game.end = outcome(p, moves, game.keys)
  return true
}
export function undo(game) {
  if (!game.history.length) return false
  game.p = game.history.pop()
  game.played.pop()
  game.keys.pop()
  game.moves = legal(game.p)
  game.end = null
  return true
}
export function souvenir(game, white, black) {
  const result = game.end?.result || '*'
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '.')
  const labels = {
    Event: 'Warwick Square',
    Site: 'The Glass Quarter',
    Date: date,
    Round: '-',
    White: white,
    Black: black,
    Result: result,
  }
  if (game.fen !== openGame) Object.assign(labels, { SetUp: '1', FEN: game.fen })
  const header = Object.entries(labels)
    .map(([k, v]) => '[' + k + ' "' + v + '"]')
    .join('\n')
  const score = []
  for (let j = 0; j < game.played.length; j++) {
    const p = game.history[j]
    if (p.side === 1 || j === 0) score.push(p.number + (p.side === 1 ? '.' : '...'))
    score.push(game.played[j].text)
  }
  score.push(result)
  let line = '',
    body = ''
  for (let part of score) {
    if (line.length + part.length >= 77) {
      body += line + '\n'
      line = ''
    }
    if (line) line += ' '
    line += part
  }
  return header + '\n\n' + body + line + '\n'
}
