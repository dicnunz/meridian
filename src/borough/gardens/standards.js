// Original quartet charts for Basin Gardens and the Parade Ground.
// A single clock drives the drumsticks, fingering, hands and sound.
// Numbers are concert-pitch MIDI notes. No recording is streamed.
import { smooth } from '../../land.js'
const { min, max, floor, cos } = Math
const chords = {
  Dm7: [38, 45, 60, 65, 69],
  G7: [31, 38, 59, 65, 69],
  C6: [36, 43, 60, 64, 69],
  Em7: [40, 47, 59, 62, 67],
  Am7: [33, 40, 60, 64, 67],
  F6: [41, 48, 60, 65, 69],
  Fmaj7: [41, 48, 60, 64, 69],
  Bm7b5: [35, 41, 62, 65, 69],
  E7: [40, 47, 59, 62, 68],
  Bb6: [34, 41, 58, 62, 67],
  D7: [38, 45, 60, 66, 69],
  Gm7: [31, 38, 58, 62, 65],
  A7: [33, 40, 61, 64, 67],
  G6: [31, 38, 59, 62, 67],
  C7: [36, 43, 58, 62, 64],
}
export const tones = (chord) => chords[chord].map((n) => n % 12)
const river = ['Dm7', 'G7', 'C6', 'C6', 'Fmaj7', 'Em7', 'Am7', 'Am7']
const ground = ['C6', 'Em7', 'Am7', 'F6', 'Dm7', 'G7', 'C6', 'G7']
// Each row is a bar, a dot for rests and a dash to tie. Vary the
// bridge on the third pass, then bring the opening phrase back.
const bank = [
  'D-F-..AE',
  'G--F-DE-',
  'C---..ga',
  'E-D-C---',
  'a--c-..d',
  'e--g--a-',
  'C--a-g-e',
  'a----..c',
  'd-f--a-C',
  'b--a..gf',
  'g--e--c-',
  'd-e-.g--',
  'a..c-f-a',
  'g-.b-a-g',
  'e--d-..e',
  'a-----..',
  'd--e-f-a',
  'C--b-e-d',
  'f--a...g',
  'e--d-.c-',
  'a--b-C-E',
  'D...C-ag',
  'e-g--d-e',
  'a-----..',
  'D-F-..AE',
  'G--F-DE-',
  'C----..g',
  'E--D-C--',
  'a--c-f-a',
  'g-.e---g',
  'a---C--a',
  'a-----..',
]
const green = [
  'C--ED-',
  'b-g-e-',
  'a---g-',
  'f--ga-',
  'd-..fa',
  'g---b-',
  'C--D-E',
  'D-----',
  'g--CD-',
  'e--.bg',
  'a---C-',
  'a-g-f-',
  'd..-af',
  'g---b-',
  'e--dg-',
  'b-----',
  'g-b-C-',
  'D--EF-',
  'G--D-E',
  'C-----',
  'a--fg-',
  'e--cd-',
  'a--g.f',
  'e-----',
  'C--ED-',
  'b-g-e-',
  'a--.C-',
  'a-g-a-',
  'f--.ed',
  'g--ba-',
  'g-e-c-',
  'd---..',
]
const melody = { c: 60, d: 62, e: 64, f: 65, g: 67, a: 69, b: 71, C: 72, D: 74, E: 76, F: 77, G: 79, A: 81 }
export const lists = [
  {
    title: 'Basin Window',
    location: 'Basin Gardens',
    meter: 4,
    bpm: 106,
    theme: river,
    melody: bank,
    bridge: ['Gm7', 'C7', 'F6', 'F6', 'Bm7b5', 'E7', 'Am7', 'A7'],
  },
  {
    title: 'The Last Ferry',
    location: 'Parade Ground',
    meter: 3,
    bpm: 122,
    theme: ground,
    melody: green,
    bridge: ['G6', 'D7', 'G6', 'Am7', 'Fmaj7', 'C6', 'Dm7', 'G7'],
  },
]
const pan = [-0.162, -0.563, 0.262, 0.469, 0]
export function compose(id, session = false) {
  const tune = lists[id],
    meter = tune.meter
  const bars = session ? 8 : 32,
    sequence = []
  const beats = bars * meter,
    events = []
  const sec = 60 / tune.bpm,
    parts = Array.from({ length: 8 }, () => [])
  let seed = 80012 + id * 335
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296 - 0.5
  function note(beat, voice, lane, key, sample, hold, gain, side = 0) {
    const time = beat * sec
    const t = max(0, time + random() * 0.0163)
    const e = {
      beat: t / sec,
      t,
      voice,
      lane,
      key,
      sample,
      hold: hold * sec,
      gain: gain * (1 + random() * 0.103),
      pan: pan[voice] + side,
      detune: random() * 4.816,
    }
    parts[lane].push(e)
    events.push(e)
  }
  for (let i = 0; i < bars; i++) {
    const bar = meter * i,
      ending = i === bars - 1 && !session
    const swap = i >= 8 && i < 16
    const chart = i >= 16 && i < 24 ? tune.bridge : tune.theme
    const name = chart[i % 8],
      next = chart[(i + 1) % 8]
    sequence.push(name)
    const [root, fifth, third, fourth, high] = chords[name]
    const strength = 0.875 + 0.084 * cos((i + 0.637) * 1.536)
    const vib = (b, hand, key, d, v) =>
      note(bar + b, 0, hand, key, 4, d, v * 0.157 * strength, hand ? -0.049 : 0.038)
    const pluck = (b, key, d, v) => note(bar + b, 1, 2, key, key >= 39 ? 1 : 0, d, v * 0.361)
    const reed = (b, key, d, v) => note(bar + b, 2, 3, key, 6, d, v * 0.117 * strength)
    const drum = (b, lane, k, key, v) => note(bar + b, 3, 4 + lane, key, k, k === 11 ? 0.956 : 0.325, v)
    const words = tune.melody[i]
    for (let j = 0; j < words.length; j++) {
      let n = melody[words[j]]
      if (!n) continue
      let len = 1
      while (words[j + len] === '-') len++
      let at = j * 0.5 + (j % 2 ? (id ? 0.042 : 0.097) : 0)
      let d = max(0.172, len * 0.5 - 0.117)
      if (swap) {
        vib(at, 1, n + 12 > 89 ? n : n + 12, d + 0.086, 1.042)
      } else reed(at, n, d, 1.033)
    }
    if (id) {
      pluck(0, root, 1.4, 1.08)
      if (!ending) pluck(1.997, fifth, 0.661, 0.67)
      vib(0.948, 0, third, 0.724, 0.687)
      if (!swap) vib(1.039, 1, high + 12, 0.746, 0.737)
      vib(1.944, 0, fourth, 0.701, 0.619)
      if (!swap && !ending) vib(2.032, 1, high, 0.683, 0.591)
      drum(0, 2, 10, 60, 0.085)
      drum(0.98, 0, 8, 58, 0.084)
      drum(1.97, 1, 9, 58, 0.089)
      if (!ending) drum(2.556, 1, 9, 64, 0.051)
      if (i % 4 === 3 && !ending) drum(2.461, 0, 8, 61, 0.077)
      if (i % 4 === 0) drum(0.012, 1, 9, 53, 0.107)
    } else {
      pluck(0, root, 1.153, 1.092)
      pluck(1.587, fifth, 0.319, 0.73)
      pluck(2, root, 1.23, 1.031)
      if (!ending) pluck(3.507, chords[next][0] + (i % 2 ? -1 : 1), 0.341, 0.66)
      vib(0.011, 0, third, 1.246, 0.863)
      if (!swap) vib(0.044, 1, high, 1.117, 0.719)
      vib(1.536, 0, fourth, 0.711, 0.68)
      if (!swap) vib(1.596, 1, high + 12, 0.799, 0.742)
      vib(2.977, 0, third, 0.484, 0.533)
      if (!swap) vib(3.036, 1, fourth, 0.527, 0.633)
      drum(0.012, 2, 10, 60, 0.106)
      drum(2.013, 2, 10, 59, 0.102)
      drum(0.982, 0, 8, 58, 0.11)
      drum(2.641, 0, 8, 62, 0.076)
      if (!ending) drum(3.033, 0, 8, 60, 0.087)
      for (let h of [0, 1, 1.611, 2.014, 3, 3.611])
        if (!ending || h < 2.5) drum(h, 1, 9, h % 1 > 0.4 ? 64 : 59, h % 1 > 0.4 ? 0.062 : 0.081)
    }
    if (swap) {
      reed(0.098, fourth, meter * 0.45, 0.475)
      if (i % 2) reed(meter * 0.66, third, 0.724, 0.493)
    }
    if (ending) {
      vib(meter - 0.911, 1, high + 12, 1.721, 0.966)
      drum(meter - 0.731, 1, 11, 60, 0.082)
    }
  }
  for (let a of [events, ...parts]) a.sort((x, y) => x.t - y.t)
  return { ...tune, id, session, bars, beats, sec, length: beats * sec, events, sequence, parts }
}
const charts = []
export function chart(id, session = false) {
  return (charts[id + 2 * session] ??= compose(id, session))
}
export const loop = (t, length) => t - length * floor(t / length)
export function measureAt(song, time) {
  const t = loop(time, song.length),
    beat = t / song.sec,
    bar = floor(beat / song.meter)
  return { time: t, beat, bar, chord: song.sequence[bar], part: beat / song.meter, step: floor(beat * 4) }
}
export function gesture(song, lane, time) {
  const track = song.parts[lane],
    t = loop(time, song.length)
  if (!track.length) return null
  let a = 0,
    b = track.length
  while (a < b) {
    const j = (a + b) >> 1
    if (track[j].t > t) b = j
    else a = j + 1
  }
  const hit = track[a === 0 ? track.length - 1 : a - 1],
    next = track[a === track.length ? 0 : a]
  const age = t - hit.t + (a === 0 ? song.length : 0),
    until = next.t - t + (a === track.length ? song.length : 0)
  const change = max(0.0001, min(0.407, 0.816 * (age + until)))
  const m = smooth(0, 1, 1 - until / change)
  const attack = min(age, until)
  return { hit, next, age, until, m, attack }
}
export const performanceTime = (i, clock) => clock + (i === 0 ? 19.131 : 35.322)
