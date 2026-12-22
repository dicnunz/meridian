import { surveyImage } from '../encode.js'
import { setHeightMap } from '../../src/land.js'
import { greens } from '../../src/commons.js'
import { streetAt } from '../../src/downtown/mews.js'
import assert from 'node:assert/strict'
const keys = [
  [-2, 5, -1, 5, 1123810206],
  [2, 5, -2, 5, 469062223],
  [-15, 19, -1, 5, 1448362951],
  [-2, 5, -5, -5, 348907509],
  [3, 11, -3, 5, 1891374058],
  [-6, -9, 5, 5, 285475366],
  [0, -21, 5, -1, 665239301],
]
export async function audit(page, options = {}) {
  setHeightMap(surveyImage().rgba)
  const rows = []
  for (const [i, j, u, v, key] of keys) {
    const lot = greens(i, j).find((q) => q.u === u && q.v === v)
    assert(lot?.build)
    const lines = streetAt(lot)
    const main = lines[0].houses.find((t) => t.seed === key)
    assert(main)
    const rear = lines.flatMap((r) => r.houses).find((q) => q.rear)
    for (const side of [1, -1]) {
      const b = side === 1 ? main : rear
      if (!b) continue
      const s = b.s * side
      const towards = s === 1 ? 0 : Math.PI
      const spawn = b.x + s * b.door
      const front = b.z + s * b.d * 0.5
      const dim = options.scale ?? 0.33
      const data = await page.evaluate(
        ({ spawn, front, towards, s, dim }) => {
          const { p, keys, landAt, frame, move, settings, U } = check
          keys.clear()
          Object.assign(settings, { scale: dim, cycle: 0, hour: 15.41, weather: 0, lamp: false })
          landAt(spawn, front + s * 3.256, towards, -0.26)
          frame(performance.now(), undefined, 11.043)
          const reading = () => ({ at: (p.z - front) * s, side: p.x - spawn, height: p.y - 1.72 })
          const start = reading()
          keys.add('KeyW')
          const steps = []
          let then = start.height,
            path = 0
          for (let k = 0; k < 182; k++) {
            move(1 / 90)
            let y = p.y - 1.72
            if (y - then > 0.045) steps.push({ k, diff: y - then, ...reading() })
            path += Math.abs(y - then)
            then = y
          }
          keys.clear()
          const peak = reading()
          keys.add('KeyS')
          for (let k = 0; k < 82; k++) move(1 / 90)
          keys.clear()
          const back = reading()
          return { start, peak, back, steps, path, origin: U.streetOrigin.value.toArray() }
        },
        { spawn, front, towards, s, dim },
      )
      data.planned = side === 1 ? b.steps : b.rear.steps
      data.side = side
      data.error = data.peak.height - b.y
      data.parcel = [i, j, u, v]
      data.type = b.style
      rows.push(data)
      console.log(
        data.type,
        data.planned,
        data.steps.length,
        data.peak.at.toFixed(3),
        data.back.at.toFixed(3),
        data.error.toFixed(4),
      )
    }
  }
  for (let r of rows) {
    assert(r.origin[3] === 1)
    assert(Math.abs(r.start.at - 3.256) < 0.017)
    assert(Math.abs(r.peak.side) < 0.093 && r.peak.at > 0.251 && r.peak.at < 0.441)
    assert(Math.abs(r.error) < 0.024 && r.back.at > 2.417)
    assert(r.steps.length === r.planned)
    assert(r.steps.length >= 2 && r.steps.every((s) => s.diff < 0.241))
  }
  return {
    summary: {
      checks: rows.length,
      steps: rows.reduce((a, b) => a + b.steps.length, 0),
      error: Math.max(...rows.map((r) => Math.abs(r.error))),
    },
    rows,
  }
}
