import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { stalls } from '../../src/peach/sites.js'
import { marketPlan } from '../../src/peach/midway.js'
import {
  marks,
  dance,
  toss,
  hoop,
  wire,
  skin,
  rubber,
  height,
  scaleTime,
  sampleArc,
  top,
  throwStep,
  stepAt,
} from '../../src/peach/throw.js'
import { bench } from '../../src/peach/table.js'
import { round, award, cardCase } from '../../src/peach/results.js'
import { playPlan } from '../../src/peach/games.js'
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
marketPlan(() => {})
const { hypot, sin, cos, abs, min, max } = Math
let error = [0, 0],
  inside = [1, 1],
  count = 0,
  collisions = 0
const aspects = [0.333, 0.466, 0.721, 1, 1.196, 1.597, 1.788, 1.942, 2.969]
for (let j = 0; j < 2; j++) {
  const star = !!j
  for (let a of aspects) {
    const lens = bench(star, stalls[j + 4], a)
    for (let p of marks(star)) {
      for (let i = 0; i < 421; i++) {
        if (star) dance(p, i * 0.24)
        const { u, v } = lens.screen(p)
        const aim = lens.pick(u, v)
        const delta = hypot(aim.x - p.x, aim.y - p.y, star ? 0 : aim.z - p.z)
        error[j] = max(error[j], delta)
        inside[j] = min(inside[j], u, 1 - u, v, 1 - v)
        count++
      }
    }
  }
}
console.log({ count, error, inside })
assert(error[0] < 1e-6 && error[1] < 0.014)
assert(inside[0] > 0.055 && inside[1] > 0.106)
const bunch = marks(true)
let clear = 1e3
for (let frame = 0; frame <= 24 * 300; frame++) {
  for (let p of bunch) dance(p, frame / 24)
  for (let q of bunch) {
    assert(q.y - rubber / 0.887 > 1.093 && q.y + rubber / 0.887 < 2.733)
    assert(abs(q.x) + rubber < 1.892)
    for (let p of bunch) {
      if (p.id >= q.id) break
      const d = hypot(p.x - q.x, (p.y - q.y) * 0.887, (p.z - q.z) * 1.07)
      clear = min(clear, d - 2 * rubber)
      collisions++
    }
  }
}
console.log({ collisions, clear })
assert(clear > 0.009)
let perfect = 0,
  frames = 0
for (let star of [false, true])
  for (let p of marks(star)) {
    for (let frequency of [120, 180, 240, 312, 480]) {
      const m = marks(star)
      const shot = toss(star, p)
      const end = sampleArc(shot, star ? shot.travel : scaleTime(shot))
      assert(hypot(end.x - p.x, end.y - p.y, end.z - p.z) < 1e-7)
      for (let n = 0; n < frequency * 2.2 && !shot.settled; n++) {
        throwStep(shot, m, n / frequency, 1 / frequency)
        frames++
      }
      assert(shot.settled)
      assert.equal(shot.target, p.id)
      assert.equal(shot.value, p.valuable ? 3 : 1)
      if (!star) {
        assert(shot.y > p.y - height && shot.y < p.y - height + 0.024)
        assert(hypot(shot.x - p.x, shot.z - p.z) < hoop - wire - skin)
      }
      perfect++
    }
  }
let lowest = Infinity,
  ceiling = Infinity,
  hits = 0,
  rests = 0,
  widest = 0,
  catches = 0
const samples = process.argv.includes('--full') ? 74000 : 14000
for (let i = 0; i < samples; i++) {
  let m = marks(false)
  const x = 1.733 * sin(i * 1.211),
    z = 0.16 + 1.116 * cos(i * 2.377)
  const shot = toss(false, { x, y: top(z), z }, (i * 1.89179) % 1)
  for (let j = 0; j < 540 && !shot.settled; j++) {
    throwStep(shot, m, j / 240, 1 / 240)
    if (shot.z < 2.53 && shot.z > 2.075) ceiling = min(ceiling, 2.724 - shot.y)
    widest = max(widest, abs(shot.x))
    frames++
  }
  assert(shot.settled && Number.isFinite(shot.x + shot.y + shot.z))
  if (shot.target !== -1) {
    hits++
    if (m[shot.target].valuable) catches++
    continue
  }
  assert.equal(shot.y, stepAt(shot.z) + wire + 0.003)
  for (let q of m) {
    const d = hypot(q.x - shot.x, q.z - shot.z)
    lowest = min(lowest, d - skin - wire - hoop)
  }
  rests++
}
console.log({ perfect, frames, lowest, ceiling, widest, hits, catches, rests })
assert(hits >= samples * 0.058 && catches >= samples * 0.009 && rests >= samples * 0.75)
assert(lowest > 0.0007 && ceiling > 0.036 && widest < 1.825)
let games = 0,
  draws = 0
for (let blocked of [false, true]) {
  let local = '[{"best":999,"rounds":true},{"best":"5"}]'
  const store = () => {
    if (blocked) throw Error('storage unavailable')
    return {
      getItem: () => local,
      setItem: (id, value) => {
        local = value
      },
    }
  }
  const data = cardCase(store)
  assert(data.cards.every((q) => !q.best && !q.rounds))
  const positions = [],
    system = playPlan((id, fn, pop) => positions.push(...pop))
  for (let id of [4, 5])
    for (let j = 0; j < 34; j++) {
      const c = round(id, j * 14.13, j % 2 !== 0, data)
      const steps = [1 / 13, 1 / 30, 1 / 59, 1 / 77, 1 / 170],
        delta = steps[j % steps.length]
      c.begin('pad')
      c.advance(0.13)
      c.cancel()
      assert.equal(c.fire('pad'), undefined)
      if (!c.assist) c.toggle()
      const sequence = id === 4 ? [4, 8, 16, 19, 10] : [17, 12, 8, 5, 1, 3]
      for (let n of sequence) {
        c.aimAt({ ...c.list[n] })
        c.begin('pen')
        assert(!c.begin('touch'))
        c.advance(j * 0.032)
        assert(!c.moving)
        assert.equal(c.fire(0), undefined)
        const flight = c.fire('pen')
        assert(!c.begin(0))
        while (c.moving) {
          c.advance(delta)
          system(c, c.now)
          draws++
        }
        assert.equal(flight.target, n)
      }
      c.advance(1.28)
      assert(c.done && c.points === c.best && c.medal === 3)
      assert.equal(c.best, c.star ? 16 : 13)
      assert.equal(c.sounds.includes(undefined), false)
      assert(!c.begin('touch'))
      assert(!c.toggle())
      c.reset()
      assert(c.assist && !c.moving && c.shots.length === 0 && !c.done)
      assert.equal(c.lastPrize, 3)
      for (let v of c.list) assert(!v.hits)
      for (let p of positions) assert(Number.isFinite(p.x + p.y + p.z + p.s + p.c))
      games++
    }
  for (let star of [false, true]) {
    assert.equal(data.slot(star, true).rounds, 34)
    assert.equal(data.slot(star, false).rounds, 0)
    assert.equal(cardCase(store).slot(star, true).rounds, blocked ? 0 : 34)
    assert.equal(award(star, 0), -1)
    assert.equal(award(star, 1), 0)
  }
}
console.log({ games, draws })
