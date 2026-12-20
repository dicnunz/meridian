// The all-day shuttle in the gallery has a siding at each end. It
// runs between puzzles on a layout that isn't one of their solutions.
import { cells, step, distance, check, shape } from './track.js'
import { drawbar } from './running.js'
const line = [12, 13, 14, 8, 9, 10, 16, 17]
const board = {
  kind: new Int8Array(cells).fill(-1),
  turn: new Int8Array(cells),
  index: 5,
  start: line[0],
  end: line.at(-1),
  stars: [13, 9, 16],
}
for (let [j, i] of line.entries()) {
  const from = j === 0 ? 2 : [0, 1, 2, 3].find((d) => step(i, d) === line[j - 1])
  const to = i === board.end ? 0 : [0, 1, 2, 3].find((d) => step(i, d) === line[j + 1])
  const bend = Math.abs(to - from) === 2 ? 0 : 1
  board.kind[i] = bend
  board.turn[i] = shape[bend].findIndex((a) => a.includes(from) && a.includes(to))
}
const test = check(board)
const route = distance(test.path) - 0.328
const move = 10.81,
  ramp = 1.365,
  rest = 2.421
export const shuttleCycle = 2 * (move + rest)
const idle = {
  revision: -9,
  anchor: -10,
  playing: true,
  active: false,
  board,
  test,
  train: [],
  ticks: new Float32Array(cells).fill(-10),
  anim: (i) => board.turn[i],
}
export function shuttleAt(t, out = []) {
  const phase = t - shuttleCycle * Math.floor(t / shuttleCycle)
  const q = Math.max(0, Math.min(move, (phase > move + rest ? shuttleCycle - phase : phase) - 0.5 * rest))
  const s =
    q < ramp
      ? (0.5 * q * q) / ramp
      : q > move - ramp
        ? move - ramp - (0.5 * (move - q) ** 2) / ramp
        : q - 0.5 * ramp
  const travel = (route * s) / (move - ramp)
  drawbar(test.path, travel + 0.213, out)
  return travel
}
export function displayRun(time) {
  idle.distance = shuttleAt(time, idle.train)
  return idle
}
