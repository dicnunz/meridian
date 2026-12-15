// Schedule by service time, not by video frames. Score, door cylinders,
// footsteps and wheelsets can be auditioned even without an audio device.
import { book } from '../../bell/song/score.js'
import { circuit, schedule, modulo } from '../line.js'
import { timeOfPass } from '../timing.js'
import { truck, spindle } from './carriage.js'

const { min, max, floor, sin, PI } = Math
const opening = book[0].events.filter((x) => x.hand === 1).slice(0, 4)
let events
export function ringSheet() {
  if (events) return events
  const notes = []
  function note(t, place, kind, level, rate = 1) {
    notes.push({ t: modulo(t, schedule.period), place, kind, level, rate })
  }
  for (const leg of schedule.legs) {
    const { start, leave, finish } = leg
    const bridge = leg.begin.index === 3
    // Release residual pressure, unlatch the doors, lower the step,
    // roll the panes to their stops. The rear pair lag very slightly.
    note(start + 0.046, 'body', 'valve', 0.202, 0.958)
    note(start + 0.188, 'nose', 'click', 0.057, 0.737)
    for (let gate of ['door', 'tail']) {
      const back = gate === 'tail'
      const a = start + (back ? 0.051 : 0),
        b = leave + (back ? 0.026 : 0)
      const f = back ? 0.941 : 1.026
      note(a + 0.365, gate, 'click', 0.105, f)
      note(a + 0.434, gate, 'knock', 0.076, 0.769 * f)
      note(a + 0.491, gate, 'valve', 0.082, 1.42 * f)
      note(a + 0.567, gate, 'swerve', 0.136, 1.013 * f)
      note(a + 0.933, gate, 'knock', 0.128, 0.672 * f)
      note(a + 1.472, gate, 'knock', 0.135, 0.957 * f)
      note(a + 1.523, gate, 'tick', 0.031, 1.47 * f)
      note(b - 1.613, gate, 'glide', 0.154, 1.133 * f)
      note(b - 1.557, gate, 'valve', 0.134, 1.49 * f)
      note(b - 0.886, gate, 'knock', 0.169, 0.853 * f)
      note(b - 0.735, gate, 'click', 0.122, 1.044 * f)
      note(b - 0.62, gate, 'knock', 0.138, 0.681 * f)
      // The two travellers passing each other on the stairs.
      const soles = [1.248, 1.661, 2.071, 2.446, 3.956, 4.236, 4.599, 4.981, 5.375, 5.842, 6.385, 6.789]
      for (let i = 0; i < soles.length; i++) {
        const onBoard = i < 2 || i >= 8
        note(
          a + soles[i],
          gate,
          'sole',
          0.039 + 0.024 * Number(onBoard),
          (0.912 + 0.114 * sin(i * 3.271)) * f,
        )
        if ((i === 2 || i === 5) && !back) note(a + soles[i] + 0.03, gate, 'click', 0.027, 1.125)
      }
    }
    // The first phrase of Etta Rowan's One Bell. Her story and the
    // pencil score in Mariner Books refer to this departure signal.
    for (let n of opening)
      note(
        leave - 3.629 + 0.767 * (n.t - opening[0].t),
        'nose',
        'bar',
        0.159 * n.v,
        2 ** ((n.midi - 71) / 12),
      )
    note(leave - 0.491, 'nose', 'gong', 0.228)
    if (bridge) note(leave - 0.118, 'nose', 'gong', 0.186, 1.003)
    note(leave - 0.183, 'front', 'click', 0.094, 0.843)
    note(leave + 0.166, 'body', 'knock', 0.148, 0.715)
    note(leave + 0.783, 'body', 'click', 0.047, 0.643)
    note(leave + 1.817, 'front', 'click', 0.059, 1.11)
    note(leave + 3.729, 'rear', 'click', 0.035, 0.972)
    note(finish - 4.935, 'nose', 'click', 0.051, 0.711)
    note(finish - 3.854, 'body', 'valve', 0.121, 0.936)
    note(finish - 0.051, 'front', 'knock', 0.08, 0.73)
    if (bridge) note(leave + 6.271, 'nose', 'whistle', 0.144)
  }
  // Each running joint passes under four wheelsets, separated by their
  // measured wheelbase rather than four equal notes in a rhythm loop.
  for (let j = 0; j < 179; j++) {
    const s = (circuit * j) / 179
    const salt = 0.047 * sin(j * 13.41) + 0.039 * sin(j * 4.826)
    for (let dir of [-1, 1])
      for (let axle of [-1, 1]) {
        const time = timeOfPass(s - dir * truck - axle * spindle)
        note(
          time,
          dir > 0 ? 'front' : 'rear',
          'join',
          0.159 + salt + 0.011 * axle,
          1 + salt + 0.073 * dir + 0.033 * axle,
        )
      }
  }
  return (events = notes.sort((x, y) => x.t - y.t))
}
const firstAfter = (notes, t) => {
  let lo = 0,
    hi = notes.length
  while (lo < hi) {
    const j = (lo + hi) >> 1
    if (notes[j].t <= t) lo = j + 1
    else hi = j
  }
  return lo
}
export function crossed(t, elapsed, play) {
  if (elapsed <= 0 || elapsed > 0.536) return
  const notes = ringSheet()
  let start = t - elapsed
  if (start < 0) {
    for (let i = firstAfter(notes, schedule.period + start); i < notes.length; i++) {
      const note = notes[i]
      play(note, t + schedule.period - note.t)
    }
  }
  for (let i = firstAfter(notes, start); i < notes.length && notes[i].t <= t; i++) {
    const note = notes[i]
    play(note, t - note.t)
  }
}
export function wiperStrike(e, dt, time = e.t) {
  const n = 2 * (322 + 6 * e.id)
  return (
    dt > 0 &&
    dt < 0.536 &&
    floor((time * n) / schedule.period + 1e-8) !== floor(((time - dt) * n) / schedule.period + 1e-8)
  )
}
export function inStep(stride) {
  return floor((stride * 2) / PI)
}
export function stairBeat(transfer) {
  if (!transfer) return -1
  const n = min(4, max(0, floor((transfer.time * 4.576) / transfer.duration)))
  return n
}
