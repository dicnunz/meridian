import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import { setHeightMap, ground } from '../src/land.js'
import { greens } from '../src/commons.js'
import { newGame, strike, surface, progressMatch } from '../src/tennis.js'
import { courtPose, centre } from '../src/swing.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const q = new T.Vector3(),
  v = new T.Vector3()
const m = Array.from({ length: 15 }, () => new T.Matrix4()),
  r = new T.Matrix4()
let frames = 0,
  contacts = 0,
  displaced = 0,
  miss = 0,
  missGrip = 0,
  queue = 0,
  maximum = 0,
  bad
for (let i = -29; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    for (let lot of greens(i, j)) {
      if (lot.kind !== 3 || queue >= 98) continue
      const a = newGame(lot, queue, true)
      queue++
      strike(a)
      for (let f = 0; f < 13 * 35; f++) {
        progressMatch(a, 1 / 35)
        for (const p of a.players) {
          courtPose(m, r, p, f / 35)
          frames++
          for (const bone of [...m, r]) assert(Math.abs(bone.determinant() - 1) < 1e-6)
          for (let k of [3, 6, 9, 12]) {
            const leg = k < 9
            for (let n = 0; n < 2; n++) {
              const expected = leg ? (n ? 0.43 : 0.437) : n ? 0.259 : 0.303
              maximum = Math.max(
                maximum,
                Math.abs(
                  q.setFromMatrixPosition(m[k + n]).distanceTo(v.setFromMatrixPosition(m[k + n + 1])) -
                    expected,
                ),
              )
            }
          }
          missGrip = Math.max(
            missGrip,
            q.setFromMatrixPosition(m[11]).distanceTo(v.setFromMatrixPosition(r)),
          )
          if (p.t === 0 && a.phase === 'rally' && a.flight.sign === -p.side) {
            contacts++
            const ball = a.flight
            const localY = ball.y - surface(lot, p.x, p.z)
            const localX = (ball.z - p.z) * p.side,
              localZ = (p.x - ball.x) * p.side
            const error = q
              .set(0, centre, 0)
              .applyMatrix4(r)
              .distanceTo(v.set(localX, localY, localZ))
            if (error > 0.053) displaced++
            if (miss < error) {
              miss = error
              bad = { localY, localX, localZ, x: q.x, y: q.y, z: q.z }
            }
          }
        }
      }
    }
  }
console.log({ frames, contacts, displaced, miss, missGrip, maximum, bad })
assert(!missGrip && miss < 0.029 && maximum < 0.000001)
