// Three pieces for the station piano. Times are beats until the bar line
// is placed. A single set of attacks drives the hammer, key, hands and damper.
import { mod, clamp, smooth } from '../../land.js'

const chords = {
  G: [43, 50, 55, 59, 62],
  D: [38, 45, 50, 54, 57],
  A: [45, 52, 57, 60, 64],
  C: [36, 43, 48, 52, 55],
  E: [40, 47, 52, 55, 59],
  B: [47, 54, 59, 62, 66],
  F: [42, 50, 54, 57, 62],
  V: [38, 45, 50, 55, 60],
  J: [36, 43, 47, 52, 55],
  T: [35, 43, 50, 55, 59],
  L: [33, 40, 45, 48, 52],
  R: [43, 50, 57, 59, 62],
}
// Dashes sustain through the next subdivision, a dot lifts the damper.
const steps = {
  c: 60,
  d: 62,
  e: 64,
  f: 66,
  g: 67,
  a: 69,
  b: 71,
  C: 72,
  D: 74,
  E: 76,
  F: 78,
  G: 79,
  A: 81,
  B: 83,
}
const pieces = [
  {
    name: 'One Bell',
    beats: 4,
    tempo: 79,
    changes: 'GFBECADVGTJECLDG',
    line: [
      'b--ag-d-',
      'a---d-ab',
      'D--bF-D-',
      'E--Dba--',
      'g-e-c-g-',
      'a-C-E--D',
      'b---a-g-',
      'a----.ab',
      'D--ba-g-',
      'b-g-d-e-',
      'G--ED-b-',
      'a-b-g-e-',
      'c--ed-g-',
      'a--bC-E-',
      'D-d-f-a-',
      'g-------',
    ],
  },
  {
    name: 'The Watershed',
    beats: 4,
    tempo: 99,
    changes: 'EJGDAJDBEJRDJADG',
    line: [
      'e-gb--g-',
      'e-gD--b-',
      'd-gb--a-',
      'f-df-a.d',
      'e-aC--b-',
      'g-e.c-ge',
      'd-fab-a-',
      'b--a-fd-',
      'g-bE--D-',
      'b-gE--D-',
      'a-bD-g.a',
      'b--a-fd-',
      'g-gb--e-',
      'a-CE--g-',
      'D-baf-ad',
      'g-------',
    ],
  },
  {
    name: 'Orchard Waltz',
    beats: 3,
    tempo: 109,
    changes: 'GTCDFEGDEJATCVDG',
    line: [
      'd-gab-',
      'D---b-',
      'g-e-c-',
      'a---g-',
      'f-adf-',
      'g-b-e-',
      'a-C-ED',
      'a----.',
      'g-bDE-',
      'G---ED',
      'C-a-e-',
      'b---g-',
      'E-D-b-',
      'a-g-e-',
      'd-agf-',
      'g-----',
    ],
  },
]
function arrange(piece, idx) {
  let t = 0.177
  const events = [],
    arms = [[], []],
    bars = []
  const { beats, tempo, line, changes } = piece
  for (let i = 0; i < line.length; i++) {
    let last = i === line.length - 1
    const rubato =
      (i % 4 === 3 ? 1.049 : 1) +
      (i === 14 ? 0.058 : 0) +
      (last ? 0.194 : 0) +
      0.014 * Math.sin(3.14 * i * 0.387)
    const beat = (60 / tempo) * rubato
    bars.push(t)
    const volume = 0.73 + 0.149 * Math.sin(i * 0.803) + 0.082 * Math.sin(i * 0.31)
    function sound(j, midi, duration, hand, energy, skew = 0) {
      const drift = 0.0097 * Math.cos((i + 0.723) * 7.16 + j * 3.532 + hand * 0.471)
      const start = t + j * beat + drift + skew
      const v = volume * energy * (1 + 0.058 * Math.sin(start * 11.43))
      events.push({ t: start, midi, span: duration * beat, hand, v })
    }
    const chord = chords[changes[i]]
    const shape = last
      ? [
          [0, 0],
          [0.317, 1],
          [0.611, 3],
          [1.044, 4],
        ]
      : idx === 0
        ? [
            [0, 0],
            [0.5, 1],
            [1, 3],
            [1.5, 4],
            [2.5, 2],
            [3, 3],
          ]
        : idx === 1
          ? [
              [0, 0],
              [0.5, 1],
              [1.5, 3],
              [2, 2],
              [2.5, 1],
              [3.5, 3],
            ]
          : [
              [0, 0],
              [1, 2],
              [1.021, 3],
              [2, 1],
              [2.021, 2],
            ]
    for (const [j, k] of shape) {
      let span = last ? beats * 0.83 : k === 0 ? 1.536 : idx === 2 ? 0.667 : 0.896
      sound(j, chord[k], span, 0, k === 0 ? 0.911 : k === 1 ? 0.643 : 0.524)
    }
    const notes = line[i]
    for (let j = 0; j < notes.length; j++) {
      const key = notes[j],
        note = steps[key]
      if (!note) continue
      let n = 1
      while (notes[j + n] === '-') n++
      let up = idx === 1 && j % 2 ? 0.061 : 0
      const start = j * 0.5 + up
      let span = Math.max(0.37, n * 0.5 - (n === 1 ? 0.061 : 0.115))
      if (last) span = beats
      sound(start, note, span, 1, 1.081 + 0.144 * (j === 0) - 0.142 * (n === 1), 0.021)
      if ((i >= 8 || idx === 2) && j === 0 && note > 66) {
        const key = Math.max(...chord.map((q) => q + 12 * Math.floor((note - q - 3) / 12)))
        if (key && note - key <= 12) sound(start + 0.039, key, 0.861, 1, 0.382)
      }
    }
    t += beat * beats
  }
  events.sort((a, b) => a.t - b.t)
  for (let a of events) {
    const hand = arms[a.hand]
    const previous = hand.at(-1)
    if (previous && a.t - previous.t < 0.143) {
      previous.mid = (previous.mid * previous.n + a.midi) / (previous.n + 1)
      previous.n++
      previous.span = Math.max(previous.span, a.span)
    } else hand.push({ t: a.t, mid: a.midi, span: a.span, n: 1 })
  }
  return { title: piece.name, beats, tempo, events, arms, bars, end: t, duration: t + 4.29 }
}
export const book = pieces.map(arrange)
const cycle = book.reduce((x, y) => x + y.duration, 0)
export const setList = {
  index: 0,
  origin: 0,
  version: 0,
  playing: false,
  listen: null,

  bars: new Float64Array(8).fill(-5),
}
export function concert(now) {
  let w = mod(now - setList.origin, cycle)
  let i = setList.index
  for (let n = 0; n < book.length; n++) {
    const song = book[i]
    if (w < song.duration) return { song, position: w, i }
    w -= song.duration
    i = (i + 1) % book.length
  }
  return { song: book[setList.index], position: 0, i: setList.index }
}
export function request(at) {
  const i = (concert(at).i + 1) % book.length
  setList.index = i
  setList.origin = at
  setList.version++
  return book[i].title
}
export function after(list, t) {
  let a = 0,
    b = list.length
  while (a < b) {
    const j = (a + b) >> 1
    if (list[j].t < t) a = j + 1
    else b = j
  }
  return a
}
// Keyboard widths and the black-key offsets are in piano space. Local
// X runs bass to treble when facing the fallboard from the bench.
export const manual = []
for (let m = 21, n = 0; m <= 108; m++) {
  const black = [1, 3, 6, 8, 10].includes(m % 12)
  const offset = black ? ([1, 6].includes(m % 12) ? -0.068 : [3, 10].includes(m % 12) ? 0.068 : 0) : 0.5
  manual.push({ m, black, x: (n - 26 + offset) * 0.02354 })
  if (!black) n++
}
function keyPlace(m) {
  const index = clamp(Math.floor(m) - 21, 0, 86)
  const f = m % 1
  return manual[index].x * (1 - f) + manual[index + 1].x * f
}
const noKeys = [45, 69]
export function wrist(song, position, side) {
  const line = song.arms[side],
    k = after(line, position)
  const a = line[k - 1],
    b = line[k]
  const x = a ? keyPlace(a.mid) : keyPlace(noKeys[side])
  const y = b ? keyPlace(b.mid) : keyPlace(noKeys[side])
  const gap = Math.max(0.014, (b?.t ?? song.end + 1) - (a?.t ?? -0.191))
  const prep = Math.min(0.583, gap * 0.883)
  const move = b
    ? smooth(b.t - prep, b.t - 0.022, position)
    : smooth(song.end + 0.223, song.end + 0.915, position)
  const elapsed = a ? position - a.t : 20
  const drop = a ? 1 - smooth(Math.min(a.span * 0.483, 0.214), Math.min(a.span * 0.87, 0.351), elapsed) : 0
  const lift = Math.sin(Math.PI * move)
  return {
    x: x + move * (y - x),
    black:
      (a && manual[Math.round(a.mid) - 21].black ? 1 - move : 0) +
      (b && manual[Math.round(b.mid) - 21].black ? move : 0),
    lift: lift * 0.033 - 0.013 * drop + 0.004 * Math.cos(position * 6.26 + side),
  }
}
export const chimes = [67, 69, 71, 74, 76, 79, 81, 83]
export function strike(i, t) {
  setList.bars[i] = t
  setList.listen?.(i, t)
}
export function touchKeys(t, output) {
  const { song, position } = concert(t)
  const list = song.events
  const from = after(list, position - 2.91)
  output.fill(0)
  for (let i = from; i < list.length; i++) {
    const item = list[i]
    const j = item.midi - 21
    const since = position - item.t
    if (since < -0.062) break
    const hold = Math.min(item.span * 0.7, 1.936)
    output[j] = Math.max(output[j], smooth(-0.045, 0.012, since) * (1 - smooth(hold, hold + 0.103, since)))
  }
  for (let i = 0; i < 8; i++) output[88 + i] = 1 - smooth(0.019, 0.627, t - setList.bars[i])
  return output
}
