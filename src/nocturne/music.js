// Two original, four-bar rounds. The lead and the illuminated keys use
// the same pentatonic notes. Every keyboard note works above any of the
// four bass figures. Times are in quarter-note beats until the last step.
const { round } = Math
const songs = [
  {
    bpm: 64,
    notes: [62, 64, 66, 69, 71, 74, 76, 78],
    chords: [
      [38, 45, 54, 57, 64],
      [35, 42, 50, 57, 62],
      [31, 38, 47, 54, 59],
      [33, 40, 50, 52, 59],
    ],
    tune: [
      [0, 0, 0.94],
      [1.51, 2, 0.68],
      [2, 4, 0.81],
      [3, 3, 0.54],
      [3.51, 1, 0.61],
      [4.03, 2, 0.79],
      [5.52, 3, 0.65],
      [6, 4, 0.73],
      [6.75, 5, 0.98],
      [7.5, 4, 0.48],
      [8.02, 3, 0.84],
      [9.03, 2, 0.6],
      [9.49, 3, 0.61],
      [10, 6, 0.81],
      [11.5, 5, 0.59],
      [12, 4, 0.82],
      [12.74, 3, 0.42],
      [13.02, 1, 0.64],
      [14.5, 2, 0.55],
      [15, 1, 0.44],
    ],
  },
  {
    bpm: 80,
    notes: [65, 68, 70, 72, 75, 77, 80, 82],
    chords: [
      [34, 41, 48, 53, 60],
      [37, 44, 53, 60, 65],
      [32, 39, 51, 58, 63],
      [29, 36, 48, 55, 58],
    ],
    tune: [
      [0, 3, 0.79],
      [0.51, 5, 0.56],
      [0.76, 6, 0.69],
      [1.48, 4, 0.54],
      [2, 2, 0.69],
      [2.75, 3, 0.64],
      [3.51, 1, 0.58],
      [4, 0, 0.74],
      [5.01, 3, 0.68],
      [5.5, 5, 0.52],
      [5.75, 7, 0.68],
      [6.52, 6, 0.72],
      [7.5, 5, 0.56],
      [8.03, 3, 0.74],
      [8.51, 5, 0.53],
      [8.76, 4, 0.71],
      [9.51, 3, 0.6],
      [10.01, 2, 0.68],
      [10.77, 4, 0.6],
      [11.55, 5, 0.52],
      [12, 6, 0.76],
      [13.51, 5, 0.51],
      [14.03, 4, 0.48],
      [14.5, 2, 0.61],
      [15.5, 0, 0.59],
    ],
  },
]
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const noteName = (midi) => names[midi % 12] + (Math.floor(midi / 12) - 1)
export const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12)
export const order = (a, b) => a.t - b.t || a.key - b.key
export function music(id) {
  const { bpm, chords, tune, notes } = songs[id]
  const beat = 60 / bpm
  const length = beat * 16
  const lead = tune.map(([t, key, weight]) => ({ t: t * beat, key, weight }))
  const band = []
  function part(voice, midi, t, duration, weight, pan) {
    band.push({ voice, midi, t: t * beat, duration: duration * beat, weight, pan })
  }
  for (let i = 0; i < 4; i++) {
    const t = 4 * i,
      chord = chords[i]
    part('cello', chord[0], t, 4.05, 0.919, -0.049)
    part('cello', chord[1], t + 0.117, 3.741, 0.313, 0.42)
    for (let j = 2; j < 5; j++)
      part('veil', chord[j], t + 0.042 * (j - 1), 4.94 - 0.152 * j, 0.631 - (j - 2) * 0.13, (j - 3) * 0.71)
    const pattern = id ? [1, 3, 4, 3, 2, 4] : [1, 3, 2, 4, 2]
    const times = id ? [0.014, 0.739, 1.53, 2.007, 2.77, 3.236] : [0.023, 0.988, 1.469, 2.47, 3.498]
    for (let j = 0; j < pattern.length; j++) {
      const note = pattern[j]
      part(
        'reed',
        chord[note] + (j === 4 && i === 3 ? 12 : 0),
        t + times[j],
        1.48,
        j % 3 === 0 ? 0.67 : 0.379,
        0.231 * Math.sin(j * 1.92),
      )
    }
    if (i === 1 || i === 3)
      part('reply', chord[0] + 24, t + 1.173, 2.533, i === 1 ? 0.49 : 0.374, i === 1 ? -0.432 : 0.534)
  }
  band.sort((a, b) => a.t - b.t)
  return { beat, bpm, length, notes, lead, band }
}
export const maxNotes = 160
export const padTone = (i) => 0.541 - i * 0.72
// Centres of the waves follow the nose and tail of the long formation
// or the upper bell and the ends of its strands.
export function keyColour(i) {
  const phase = padTone(i)
  return [0.2, 2.24, 4.275].map((k) => round(255 * (0.572 + 0.428 * Math.cos(k + phase))))
}
export const location = (id, i) => (id ? 0.147 + (0.76 * i) / 7 : 0.035 + (0.93 * i) / 7)
export function strip(take) {
  return take.map(({ t, key, weight }) => [Math.floor(t * 1e6) / 1e6, key, +weight.toFixed(4)])
}
export function decode(value, length) {
  const notes = JSON.parse(value || '[]')
  if (!Array.isArray(notes) || notes.length > maxNotes) return []
  const events = []
  for (let triple of notes) {
    if (!Array.isArray(triple) || triple.length !== 3) return []
    const [t, key, weight] = triple
    if (
      !Number.isFinite(t) ||
      t < 0 ||
      t >= length ||
      !Number.isInteger(key) ||
      key < 0 ||
      key > 7 ||
      !Number.isFinite(weight) ||
      weight < 0.09 ||
      weight > 1.21
    )
      return []
    events.push({ t, key, weight })
  }
  return events.sort(order)
}
