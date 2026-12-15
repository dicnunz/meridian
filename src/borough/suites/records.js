// Two playable records. The sleeves are part of tools/loom.js.
// The Crossing is a 32-bar song played twice, with a middle eight.
// First Bloom is a lilting six with a new counter-melody on the return.
// Pitch, articulation, swing and the two phrasings are independent of
// display rate. Notes are scheduled on the audio clock, not at draw time.
const { max, min, sin, cos, PI, abs, floor } = Math
export const instruments = [34, 41, 53, 64, 72, 65, 64, 57, 60, 60, 60, 60, 60]
export const decay = [
  0.051, 0.053, 0.106, 0.11, 0.163, 0.068, 0.057, 0.253, 0.028, 0.026, 0.017, 0.044, 0.019,
]
const balance = [0.46, 0.47, 0.33, 0.34, 0.344, 0.443, 0.166, 0.191, 0.294, 0.224, 0.197, 0.273, 0.094]
function score(length) {
  const events = []
  let seed = 923
  function human() {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296 - 0.5
  }
  function hit(t, i, n, d, v, pan = 0.0, free = true) {
    const dt = free ? human() * 0.021 : 0
    events.push({
      t: max(0.0, t + dt),
      sample: i,
      key: n,
      hold: d,
      gain: balance[i] * v * (1 + 0.18 * human()),
      pan,
      detune: human() * 5.731,
    })
  }
  function record() {
    // The little ticks at a repeating scratch are the period of a
    // real 33 & 1/3 record. Others occur just once.
    for (let t = 0.713; t < length; t += 1.8)
      if (human() > 0.017) hit(t, 12, 60, 0.071, 0.101 + human() * 0.112, 0, false)
    for (let n = 0; n < length * 1.496; n++)
      hit(length * (0.5 + human()), 12, 55 + human() * 18, 0.058, 0.048 + 0.069 * human())
    return { length, events: events.sort((a, b) => a.t - b.t) }
  }
  return { hit, human, record }
}
function crossing() {
  // root, fifth or approach tone, then four upper voices
  const dm = [38, 45, 53, 60, 64, 69],
    g = [31, 38, 53, 59, 64, 69],
    c = [36, 43, 52, 59, 62, 67],
    a = [33, 40, 55, 58, 61, 64]
  const f = [29, 36, 52, 57, 60, 67],
    bb = [34, 41, 53, 57, 60, 62],
    em = [40, 47, 55, 59, 62, 66]
  const am = [33, 40, 55, 60, 64, 71],
    d = [38, 45, 54, 60, 64, 69],
    gm = [31, 38, 53, 58, 62, 69],
    cm = [36, 43, 51, 58, 62, 67]
  const f7 = [29, 36, 51, 57, 62, 67],
    eb = [39, 46, 55, 58, 62, 65],
    e7 = [40, 47, 56, 59, 62, 65]
  const verse = [dm, g, c, f, bb, em, am, a]
  const changes = [
    ...verse,
    dm,
    g,
    c,
    f,
    bb,
    em,
    a,
    d,
    gm,
    cm,
    f7,
    bb,
    eb,
    em,
    e7,
    a,
    dm,
    g,
    c,
    f,
    bb,
    em,
    a,
    dm,
  ]
  // Lead cells use swung eighth indices. Occasional tied notes cross barlines.
  const head = [
    [
      [0, 69, 3],
      [4, 72, 1],
      [5, 76, 1],
      [6, 77, 4],
    ],
    [
      [3, 76, 1],
      [4, 74, 1],
      [6, 71, 4],
    ],
    [
      [2, 67, 1],
      [3, 71, 1],
      [4, 74, 1],
      [5, 76, 3],
    ],
    [
      [0, 72, 5],
      [6, 69, 1],
      [7, 65, 2],
    ],
    [
      [2, 62, 2],
      [4, 65, 1],
      [6, 69, 4],
    ],
    [
      [2, 67, 1],
      [3, 71, 1],
      [4, 74, 2],
      [7, 69, 1],
    ],
    [
      [0, 72, 3],
      [4, 67, 2],
      [6, 64, 2],
    ],
    [
      [0, 61, 3],
      [5, 64, 1],
      [6, 67, 1],
      [7, 70, 1],
    ],
  ]
  const reply = [
    [
      [1, 69, 1],
      [2, 74, 2],
      [4, 76, 1],
      [6, 77, 3],
    ],
    [
      [2, 79, 1],
      [3, 77, 1],
      [4, 76, 2],
      [7, 71, 1],
    ],
    [
      [0, 72, 3],
      [4, 76, 2],
      [6, 74, 1],
      [7, 71, 1],
    ],
    [
      [0, 69, 5],
      [6, 67, 1],
      [7, 65, 1],
    ],
    [
      [0, 62, 2],
      [3, 65, 2],
      [5, 69, 2],
      [7, 72, 1],
    ],
    [
      [0, 74, 2],
      [2, 71, 1],
      [4, 67, 2],
      [6, 66, 1],
      [7, 67, 1],
    ],
    [
      [0, 70, 4],
      [5, 69, 1],
      [6, 67, 2],
    ],
    [
      [0, 66, 4],
      [4, 64, 1],
      [6, 62, 2],
    ],
  ]
  const middle = [
    [
      [0, 70, 3],
      [3, 74, 1],
      [4, 77, 2],
      [6, 81, 4],
    ],
    [
      [3, 79, 1],
      [4, 75, 2],
      [6, 74, 1],
      [7, 72, 2],
    ],
    [
      [2, 69, 2],
      [4, 67, 1],
      [5, 65, 3],
    ],
    [
      [0, 62, 3],
      [4, 65, 1],
      [6, 69, 4],
    ],
    [
      [3, 70, 1],
      [4, 74, 3],
      [7, 77, 1],
    ],
    [
      [0, 78, 2],
      [3, 76, 2],
      [5, 74, 2],
      [7, 71, 1],
    ],
    [
      [0, 68, 3],
      [4, 71, 1],
      [5, 73, 1],
      [6, 74, 1],
      [7, 77, 2],
    ],
    [
      [1, 76, 3],
      [5, 73, 1],
      [6, 70, 1],
      [7, 69, 1],
    ],
  ]
  const end = [
    ...head.slice(0, 5),
    reply[5],
    head[7],
    [
      [0, 74, 4],
      [5, 72, 1],
      [6, 69, 2],
    ],
  ]
  const main = [...head, ...reply, ...middle, ...end]
  const step = 60 / 87
  const out = score(64 * step * 4),
    { hit, human } = out
  for (let bar = 0; bar < 64; bar++) {
    const i = bar % 32,
      [root, other, ...chord] = changes[i]
    const rootAfter = changes[(i + 1) % 32][0]
    const t = bar * step * 4
    const second = bar >= 32
    const refrain = i >= 16 && i < 24
    const beat = (n) => t + step * (floor(n * 0.5) + (n % 2 ? 0.601 : 0))
    const feel = bar === 63 ? 0.698 : refrain ? 1.062 : 1
    function bass(at, pitch, d, f) {
      hit(beat(at), pitch < 38 ? 0 : 1, pitch, d * step, f * feel * 0.93, -0.033)
    }
    bass(0, root, 1.347, 0.976)
    bass(4, other, 1.044, 0.788)
    if (i % 4 === 1 || second || refrain) bass(6, rootAfter + (i % 2 ? -1 : 1), 0.731, 0.554)
    else if (i % 4 === 2) bass(7, root + 12, 0.298, 0.47)
    const stabs = i % 4 === 3 ? [0, 5] : i % 2 ? [1, 4, 7] : [0, 3, 6]
    stabs.forEach((n, k) => {
      chord.forEach((key, j) => {
        if (k && j === 0 && n % 2) return
        hit(
          beat(n) + 0.009 * j,
          key < 60 ? 2 : 3,
          key,
          n === 0 ? 0.911 : 0.216,
          (k === 1 ? 0.31 : 0.486) * feel,
          -0.397 + j * 0.069,
        )
      })
    })
    for (let [n, p, g] of main[i]) {
      const lead = second !== refrain ? 6 : 4
      const at = beat(n)
      const length = (beat(n + g) - at) * 0.911
      hit(at + 0.017, lead, p, length, feel * 0.927, 0.193)
      if ((g > 2 && second) || (refrain && n === 0)) {
        const answer = lead === 4 ? 6 : 4
        hit(at + 0.083, answer, p - 12, length * 0.86, 0.448, -0.097)
      }
    }
    if (i % 8 === 3 || i % 8 === 7) {
      const turn = chord[1]
      hit(beat(6) + 0.014, 3, turn, 0.21, 0.499, -0.361)
      hit(beat(7) + 0.027, 3, chord[3], 0.167, 0.433, -0.233)
    }
    hit(t, 10, 60, 0.45, 0.584, 0, false)
    hit(beat(4), 10, 58, 0.276, 0.448, 0, false)
    for (let k = 0; k < 4; k++) {
      hit(beat(k * 2), 9, 59, 0.273, k % 2 ? 0.691 : 0.369, 0.339)
      if (k % 2) hit(beat(k * 2 + 1), 9, 61, 0.179, 0.382, 0.356)
    }
    hit(beat(2), 8, 60, 0.319, 0.362, -0.241)
    hit(beat(6), 8, 59, 0.274, 0.438, -0.244)
    hit(beat(i % 2 ? 0 : 4), 11, 57, 0.896, 0.58, -0.318)
    if (i % 8 === 7) hit(beat(7), 8, 57, 0.193, 0.399, -0.251)
  }
  return out.record()
}
function bloom() {
  const d = [38, 45, 54, 57, 61, 64],
    a = [33, 40, 52, 57, 59, 64],
    b = [35, 42, 50, 54, 57, 62]
  const g = [31, 38, 50, 55, 59, 66],
    em = [40, 47, 52, 55, 59, 66],
    f = [30, 37, 52, 57, 61, 66]
  const cs = [37, 40, 52, 57, 59, 64],
    gs = [31, 38, 50, 55, 57, 62]
  const A = [d, cs, b, g, d, f, em, a]
  const B = [g, d, em, b, g, gs, a, a]
  const chords = [...A, ...A, ...B, ...A, ...B, ...A]
  // A pair of three-note questions, answered on the second return.
  const questions = [
    [
      [0, 74, 2],
      [2, 76, 1],
      [3, 78, 3],
    ],
    [
      [0, 76, 3],
      [4, 71, 1],
      [5, 73, 1],
    ],
    [
      [0, 74, 2],
      [2, 71, 2],
      [4, 69, 2],
    ],
    [
      [0, 67, 4],
      [5, 69, 1],
    ],
    [
      [0, 66, 3],
      [3, 69, 2],
      [5, 74, 1],
    ],
    [
      [0, 73, 5],
      [5, 69, 1],
    ],
    [
      [0, 71, 2],
      [2, 67, 1],
      [3, 66, 2],
      [5, 64, 1],
    ],
    [
      [0, 64, 5],
      [5, 69, 1],
    ],
  ]
  const variation = [
    [
      [0, 71, 1],
      [1, 74, 2],
      [3, 78, 2],
      [5, 79, 1],
    ],
    [
      [0, 78, 4],
      [4, 76, 1],
      [5, 74, 1],
    ],
    [
      [0, 71, 3],
      [3, 67, 1],
      [4, 71, 2],
    ],
    [
      [0, 69, 5],
      [5, 66, 1],
    ],
    [
      [0, 67, 2],
      [2, 71, 2],
      [4, 74, 2],
    ],
    [
      [0, 76, 2],
      [2, 78, 1],
      [3, 79, 3],
    ],
    [
      [0, 81, 3],
      [3, 76, 1],
      [4, 74, 2],
    ],
    [
      [0, 73, 3],
      [3, 69, 2],
      [5, 73, 1],
    ],
  ]
  const sec = 60 / 174
  const out = score(6 * sec * 48),
    { hit } = out
  for (let i = 0; i < 48; i++) {
    const t = i * 6 * sec
    const notes = chords[i]
    const k = i % 8
    const verse = floor(i / 8)
    const change = verse === 2 || verse === 4
    const vivid = i >= 12 && i < 39
    const level = i < 4 ? 0.729 : i > 44 ? 0.763 : 0.929
    const pattern = change ? [0, 2, 3, 5, 4, 2] : i % 2 ? [0, 1, 4, 5, 3, 1] : [0, 2, 3, 4, 5, 3]
    for (let [n, j] of pattern.entries()) {
      let f = notes[j]
      if (j < 2) f += 12
      const gain = (n === 0 ? 0.844 : n === 3 ? 0.776 : 0.577) * level
      hit(t + n * sec, 5, f, 0.913, gain, -0.31)
      if ((i % 4 === 1 && n === 4) || (vivid && n === 2))
        hit(t + (n + 0.51) * sec, 5, f + 7, 0.343, gain * 0.49, 0.33)
    }
    if (i > 1) {
      for (let j of [2, 3, 5])
        hit(t + 0.011 * j, 7, notes[j], 1.787, (vivid ? 0.46 : 0.293) * level, 0.51 - 0.16 * j)
      hit(t, 1, notes[0], 1.331, 0.433 * level, 0)
    }
    const line = (change ? variation : questions)[k]
    for (let [n, key, duration] of line) {
      const at = t + sec * n
      const primary = verse === 0 || verse === 5 ? 3 : 5
      hit(at, primary, key, duration * sec, 0.829 * level, 0.13)
      if (verse >= 1 && verse <= 4 && !(n % 3))
        hit(at + 0.036, 4, key + 12, duration * sec, 0.382 * level, 0.229)
      if (change && duration >= 2) {
        hit(at + sec * 0.413, 6, key - 12, duration * sec, 0.429, -0.092)
      }
    }
    if (vivid) {
      hit(t, 10, 56, 0.496, 0.46, 0)
      hit(t + sec * 2.935, 11, 61, 0.774, 0.52, 0.16)
      for (let n of [0, 2, 3, 5]) hit(t + sec * n, 9, 65, 0.136, 0.19, -0.334)
    }
  }
  return out.record()
}
let a, b
export function sleeve(i) {
  return i === 1 ? (b ??= bloom()) : (a ??= crossing())
}
let waiting
export function press(ctx) {
  if (waiting) return waiting
  if (typeof vinylData !== 'string') return Promise.resolve(null)
  const encoded = atob(vinylData)
  const bytes = new Uint8Array(encoded.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = encoded.charCodeAt(i)
  return (waiting = ctx.decodeAudioData(bytes.buffer).catch(() => null))
}
export function grooves(ctx, bus, buffer) {
  let play = null,
    last = -1,
    pass = -1
  const floorTime = () => ctx.currentTime
  function note(at, e, target) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const v = ctx.createGain(),
      side = ctx.createStereoPanner()
    const k = e.sample
    const pitch = e.key - instruments[k] + e.detune * 0.01
    const rate = 2 ** (pitch / 12)
    const d = min(e.hold, 3.69 / rate)
    source.playbackRate.value = rate
    side.pan.value = e.pan
    v.gain.value = e.gain
    v.gain.setValueAtTime(e.gain, at + d)
    v.gain.setTargetAtTime(0.000001, at + d, decay[k])
    source.connect(v).connect(side).connect(target.amp)
    target.notes.add(source)
    source.start(at, k * 4, min(3.972, (d + decay[k] * 6) * rate))
    source.onended = () => {
      target.notes.delete(source)
      source.disconnect()
      v.disconnect()
      side.disconnect()
      if (!target.notes.size && target !== play) target.amp.disconnect()
    }
  }
  function quit(t) {
    if (!play) return
    play.amp.gain.setTargetAtTime(0, t, 0.0241)
    for (let source of play.notes) source.stop(t + 0.121)
    if (!play.notes.size) play.amp.disconnect()
    play = null
  }
  return function spin(s, t = floorTime()) {
    if (!s?.play || s.change !== last || s !== pass) {
      quit(t)
      if (!s?.play) return
      const song = sleeve(s.album)
      const amp = ctx.createGain()
      amp.connect(bus)
      play = { song, amp, notes: new Set(), epoch: t + 0.544, index: 0 }
      last = s.change
      pass = s
    }
    if (!play) return
    const { song } = play
    let ahead = t + 0.266
    // A restored tab may be many bars ahead of the schedule.
    if (t - play.epoch >= song.length) {
      play.epoch += song.length * floor((t - play.epoch) / song.length)
      play.index = 0
    }
    let notes = 0
    while (play.epoch + song.events[play.index].t < ahead) {
      const e = song.events[play.index++],
        at = play.epoch + e.t
      if (at >= t - 0.032 && notes++ < 54) note(max(t + 0.002, at), e, play)
      if (play.index === song.events.length) {
        play.index = 0
        play.epoch += song.length
      }
    }
  }
}
