import assert from 'node:assert/strict'
import { concourse, personCount } from '../src/concourse.js'
import { onTerminal, departure, south, terminalSeat } from '../src/south.js'
const active = new Map()
let sims = 0,
  total = 0,
  penalty = 0,
  turn = 0,
  nearest = Infinity,
  contacts = 0
let fault = []
function scan(t, first = false) {
  const pos = []
  concourse(t, (x, z, a, id, seconds, speed, key, role) => {
    let prior = active.get(key)
    if (!first && prior) {
      const dt = t - prior.t
      const velocity = Math.hypot(x - prior.x, z - prior.z) / dt
      const loss = Math.abs(speed - velocity)
      penalty = Math.max(loss, penalty)
      const delta = Math.atan2(Math.sin(a - prior.a), Math.cos(a - prior.a))
      turn = Math.max(turn, Math.abs(delta) / dt)
    }
    if (!role) {
      const p = { x: south.x + south.scale * x, z: south.z + z, deck: south, mode: 'walk' }
      assert(!departure(p))
      if (!onTerminal(x, z) && fault.length < 4) fault.push({ t, key, x, z })
      contacts += Number(!!terminalSeat(p))
      sims++
    }
    for (let q of pos) nearest = Math.min(nearest, Math.hypot(x - q.x, z - q.z))
    const q = { t, x, z, a, key, id }
    active.set(key, q)
    pos.push(q)
    total++
  })
  assert.equal(pos.length, personCount)
  assert.equal(new Set(pos.map((q) => q.id)).size, pos.length)
}
for (let j = 0; j < 58; j++) {
  const t = (j - 14) * 928.6135
  for (let k = 0; k < 631; k++) scan(t + k / 17, k === 0)
}
console.log({ personCount, total, sims, nearest, contacts, turn, penalty, fault })
assert(!contacts && nearest > 0.98 && turn < 0.51 && penalty < 0.0003 && !fault.length)
