import { strict as assert } from 'node:assert'
import { C, X, wrap } from '../src/land.js'
import { board, ride, seat, rings, headAt, trackSpeed } from '../src/transit.js'
let error = 0,
  steps = 0,
  crossings = 0
for (let z of rings)
  for (let dir of [-1, 1]) {
    const now = 15932.445
    const p = { x: dir * (C / 2 - 54), z, yaw: dir * 1.56, pitch: 0.1, now }
    board(p)
    assert.equal(p.rail.line, rings.indexOf(z))
    assert.equal(p.rail.dir, dir)
    const x = p.x
    const frames = Math.ceil((C / trackSpeed) * 60)
    const dt = C / trackSpeed / frames
    for (let i = 0; i < frames; i++) {
      const prev = p.x
      p.now += dt
      ride(p, dt, 0, 0, 0)
      if (Math.abs(p.x - prev) > C * 0.5) crossings++
      const diff = wrap(p.rail.head - headAt(p.x, dir, p.now))
      error = Math.max(error, Math.abs(diff), Math.abs(wrap(p.x - prev) - dir * trackSpeed * dt))
      steps++
    }
    assert(Math.abs(wrap(p.x - x)) < 0.0001)
    for (let k = 0; k < 4; k++) {
      seat(p)
      for (let i = 0; i < 400; i++) ride(p, 1 / 60, 1, 0, 1)
      assert(p.rail.forward < 19.38 && p.rail.forward > -17.75)
      assert(Math.abs(p.rail.side) < 6.46)
    }
    console.log('line', p.rail.line + 1, dir === 1 ? 'east' : 'west', frames, 'frames')
  }
assert(error < 0.0001)
assert.equal(crossings, 8)
console.log({ steps, crossings, maxErrorMetres: error })
