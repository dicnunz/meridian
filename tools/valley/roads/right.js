import { surveyImage } from '../../encode.js'
import { setHeightMap, hash } from '../../../src/land.js'
import { survey } from '../../../src/ribbon/survey.js'
import { blocks, prepareCircuit } from '../../../src/lanes/blocks.js'
import { permit, crossingRoom, chooseOpening } from '../../../src/lanes/priority.js'
const { floor, max, abs } = Math
setHeightMap(surveyImage().rgba)
const d = survey(),
  { loops } = blocks(d)
const runs = +process.argv[2] || 4
const pct = (a) => {
  a.sort((x, y) => x - y)
  return [0, 0.001, 0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 0.999, 1].map(
    (t) => +a[floor(t * (a.length - 1))].toFixed(3),
  )
}
const bounds = [3, 5, 7, 9, 11, 13, 18]
const shifts = [],
  clearance = [],
  earliest = [],
  work = []
const options = bounds.map(() => ({ count: 0, near: 0 }))
let views = 0,
  yielding = 0
const bad = []
for (const loop of loops) {
  if (!loop.main) continue
  prepareCircuit(d, loop)
  for (const q of loop.legs) {
    if (!q.main) continue
    const c = permit(q)
    for (let i = 0; i < runs; i++) {
      const time = c.mark + 48 * floor(hash(loop.id, q.index + i * 521, 7914) * 5000)
      const a = performance.now()
      const list = crossingRoom(d, c, time, 18)
      work.push(performance.now() - a)
      const select = chooseOpening(list)
      const mid = list.length >> 1
      views++
      if (list[mid] < 0.867) yielding++
      for (let j = 0; j < bounds.length; j++) {
        const w = floor(bounds[j] / 0.28125)
        const cut = list.subarray(max(0, mid - w), mid + w + 1)
        const m = max(...cut)
        if (m < 0.58) options[j].count++
        if (m < 0.867) options[j].near++
      }
      earliest.push(list[mid])
      shifts.push(abs(select.shift))
      clearance.push(select.clear)
      if (select.clear < 0.58 && bad.length < 7) bad.push([loop.id, q.index, time, select])
    }
  }
}
console.log({
  runs,
  views,
  yielding,
  bounds,
  options,
  work: pct(work),
  shifts: pct(shifts),
  clearance: pct(clearance),
  earliest: pct(earliest),
  bad,
})
