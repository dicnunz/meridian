// "Along the High Wire", a pinned-barrel waltz for the Flying Mares.
// One row on the paper roll is a bar. Pegs sustain until the next peg
// or a rest. The stop tabs change between repeats of the two strains.
const parts = [
  [[53, 57, 60, 65], 69, 72, 77, 0, 81, 0],
  [[53, 57, 60, 65], 79, 0, 77, 76, 77, 0],
  [[48, 55, 58, 64], 79, 0, 76, 0, 72, 74],
  [[48, 55, 58, 64], 76, 0, 0, 0, -1, 72],
  [[50, 57, 62, 65], 74, 77, 81, 0, 79, 77],
  [[45, 52, 57, 60], 76, 0, 72, 0, 69, 0],
  [[46, 53, 58, 62], 70, 72, 74, 0, 77, 0],
  [[48, 55, 58, 64], 76, 0, 74, 0, 72, 0],

  [[53, 57, 60, 65], 69, 72, 77, 0, 81, 84],
  [[53, 57, 60, 65], 82, 0, 81, 0, 77, 0],
  [[46, 53, 58, 62], 79, 0, 77, 74, 70, 0],
  [[46, 53, 58, 62], 74, 0, 0, 0, 72, 70],
  [[48, 52, 55, 60], 67, 70, 72, 0, 76, 0],
  [[45, 52, 57, 60], 81, 0, 79, 77, 76, 0],
  [[48, 55, 58, 64], 74, 0, 72, 0, 70, 0],
  [[41, 53, 57, 60], 69, 0, 0, 0, -1, 0],

  [[50, 57, 62, 65], 74, 0, 77, 0, 81, 0],
  [[45, 52, 57, 61], 80, 81, 85, 0, 88, 0],
  [[50, 57, 62, 65], 86, 0, 0, 84, 81, 77],
  [[43, 55, 58, 62], 79, 0, 0, 0, 77, 74],
  [[48, 55, 58, 64], 76, 79, 82, 0, 81, 79],
  [[53, 57, 60, 65], 77, 0, 72, 0, 69, 72],
  [[46, 53, 58, 62], 74, 77, 82, 0, 81, 77],
  [[45, 52, 57, 61], 76, 0, 0, 0, -1, 0],

  [[50, 57, 62, 65], 74, 0, 77, 0, 81, 0],
  [[45, 52, 57, 61], 85, 0, 81, 0, 76, 0],
  [[50, 57, 62, 65], 77, 76, 74, 0, 69, 0],
  [[43, 55, 58, 62], 70, 0, 74, 0, 79, 0],
  [[46, 53, 58, 62], 82, 0, 81, 79, 77, 0],
  [[48, 55, 58, 64], 76, 79, 84, 0, 82, 0],
  [[48, 55, 58, 64], 79, 0, 76, 0, 72, 0],
  [[53, 57, 60, 65], 77, 0, 0, 0, -1, 0],
]
export const stops = [
  [0, 1, 0.187, 0.447, 0.067, 0.118, 0.024, 0.071, 0.012, 0.019],
  [0, 1, 0.621, 0.231, 0.148, 0.093, 0.056, 0.041, 0.017],
  [0, 1, 0.29, 0.137, 0.072, 0.059, 0.038, 0.026, 0.012],
  [0, 1, 0.125, 0.349, 0.076, 0.178, 0.047, 0.079, 0.049, 0.017, 0.012],
]
export const noteHz = (n) => 440 * 2 ** ((n - 69) / 12)
export function paperRoll() {
  const events = [],
    swing = 60 / 139
  let time = 0,
    bars = 0
  const note = (stop, key, at, beats, gain, pan = 0, detune = 0) => {
    events.push({ stop, key, t: time + at * swing, held: beats * swing, gain, pan, detune })
  }
  // A · A · B · B · A. Keep the turnaround short to give the
  // percussion time to breathe, with a pickup into the new strain.
  for (let pass = 0; pass < 5; pass++) {
    const first = pass === 2 || pass === 3 ? 16 : 0
    for (let i = 0; i < 16; i++) {
      const [chord, ...melody] = parts[i + first]
      if (i === 15) melody.splice(-2, 2, ...(pass === 4 ? [-1, 0] : [72, 74]))
      const soft = pass === 2
      const pulse = swing * (i % 8 === 7 ? 1.043 : i % 4 === 3 ? 1.014 : i % 4 === 1 ? 0.987 : 0.998)
      const lift = soft ? 0.78 : i >= 8 ? 1.048 : 1
      const bass = chord[0]
      note(2, bass - 12, 0, 1.049, 0.053 * lift, -0.227)
      note(3, bass, 0, 0.769, 0.021 * lift, -0.113)
      if (i % 4 === 1 || i % 4 === 3) note(2, chord[1] - 12, 2.488, 0.36, 0.029 * lift, -0.247)
      for (let j = 0; j < 3; j++) {
        const gain = 0.0197 * lift * (1 - j * 0.082)
        note(2, chord[1 + j], 0.984 + 0.009 * j, 0.597, gain, 0.22 * j - 0.212, 2 * j)
        note(3, chord[1 + j], 1.971 + 0.008 * j, 0.478, gain * 0.721, 0.219 - 0.17 * j, -3)
      }
      for (let j = 0; j < 6; j++) {
        const key = melody[j]
        if (key <= 0) continue
        let span = 1
        while (j + span < 6 && melody[j + span] === 0) span++
        const at = j * 0.5 + (j % 2 ? 0.017 : 0)
        const sustain = 0.5 * span - 0.097
        const gain = (j === 0 ? 0.051 : 0.0421) * lift
        // The two ranks speak a fraction apart.
        note(soft ? 2 : 0, key, at, sustain, gain, -0.16, 2.74)
        note(1, key - (pass % 2 === 0 ? 12 : 0), at + 0.036, sustain * 0.936, gain * 0.574, 0.16, -4.68)
        if (pass === 3 || pass === 4) {
          note(2, key - 12, at + 0.013, sustain * 0.829, gain * 0.392, 0.346, -1.831)
          if (span > 1) note(2, key + 12, at + 0.046, sustain * 0.937, gain * 0.22, -0.374, 4.41)
        }
      }
      if (pass === 1 || pass === 3) {
        // Second wind chest has a four-note answering figure.
        for (let j = 0; j < 4; j++) {
          if (i % 4 === 3 && j > 1) continue
          const key = chord[[2, 1, 2, 3][j]]
          note(1, key + (j === 0 || i % 3 === 0 ? 12 : 0), 0.447 + 0.51 * j, 0.356, 0.017, 0.289, -1.823)
        }
      }
      time += 3 * pulse
      bars++
    }
  }
  events.sort((a, b) => a.t - b.t)
  return { bars, events, seconds: time }
}
