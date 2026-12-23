// Cross-check every actual image with the movement clock, including
// the step on board, a close pass with a moving sailboat and the arc
// from the seated camera to a view astern.
import { readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { fleetNear } from '../../src/valley/keel/traffic.js'
import { shoreline } from '../../src/works/bounds.js'
const name = process.argv[2] || 'wake'
assert(/^[\w-]+$/.test(name))
const folder = join('qa/works/tmp', name)
const load = (k) => JSON.parse(readFileSync(join(folder, k + '.json')))
const { plan, steps, fps, rate } = load('take')
const { stride, contacts, summary } = load('walk')
const { hypot, min, max, round, abs, acos } = Math
const dry = process.argv.includes('--motion')
assert.equal(plan.kind, 'runabout')
assert.equal(stride.length, round(rate * plan.seconds))
assert.equal(summary.miss, 0)
assert(summary.distance > 208 && summary.peak > 24 && summary.steps > 4)
assert.deepEqual(
  summary.edges.map((v) => v[1]),
  ['Board skiff', 'Seated', 'C'],
)
assert(contacts.length >= 4 && contacts.length === summary.contacts)
let index = 0,
  soon = Infinity,
  at
for (const s of stride) {
  assert(s.slice(0, 6).every(Number.isFinite))
  const t = ++index / rate
  if (t > plan.board + 0.01) assert(s[10] && Number.isFinite(s[11]))
  const x = s[0] + shoreline.x,
    z = s[1] + shoreline.z
  fleetNear(x, z, t + plan.start, 73, (o) => {
    if (!o.raised) return
    const d = hypot(x - o.x, z - o.z)
    if (d < soon) {
      soon = d
      at = t
    }
  })
}
assert(soon > 8 && soon < 16)
console.log({
  steps: summary.steps,
  aboard: summary.distance,
  events: summary.edges,
  peak: summary.peak,
  closest: soon,
  at,
})
if (dry) process.exit()
const frames = load('frames'),
  parts = load('parts')
assert.equal(frames.length, steps.length)
assert.equal(frames.length, summary.frames)
assert.equal(frames.length, fps * plan.seconds)
assert.equal(new Set(frames.map((v) => v.sha)).size, frames.length)
let i = 0,
  turn = 0,
  jump = 0,
  first,
  older,
  open = 0,
  slip = 0
for (const reel of parts) {
  const file = join(folder, reel.file)
  assert.equal(statSync(file).size, reel.encoded)
  const p = JSON.parse(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height,pix_fmt,nb_frames,duration,avg_frame_rate',
      '-of',
      'json',
      file,
    ]),
  ).streams[0]
  assert.equal(p.pix_fmt, 'gbrp')
  assert.equal(p.avg_frame_rate, fps + '/1')
  assert.equal(+p.nb_frames, reel.n)
  assert(abs(+p.duration - reel.n / fps) < 0.00001)
  assert.equal(reel.tick, steps[i])
  for (let j = 0; j < reel.n; j++, i++) {
    const f = frames[i]
    assert.equal(f.part, reel.first)
    assert.equal(f.sample, j)
    assert.equal(f.k, steps[i])
    assert.equal(f.k, (i * rate) / fps)
    assert(abs(f.clock - plan.start - f.t) < 1e-5)
    assert(f.width === p.width && f.height === p.height)
    assert(!f.fast && f.triangles > 70000 && f.calls > 12)
    assert(f.eye.every(Number.isFinite) && f.cam.every(Number.isFinite))
    assert.equal(f.afloat, f.mode === 'boat')
    if (f.held) slip++
    if (!first) first = f
    if (f.shutter > 0) open++
    if (older) {
      assert(f.metres >= older.metres && f.clock > older.clock)
      jump = max(jump, hypot(...f.eye.map((v, i) => v - older.eye[i])))
      const dot = f.cam[8] * older.cam[8] + f.cam[9] * older.cam[9] + f.cam[10] * older.cam[10]
      turn = max(turn, acos(max(-1, min(1, dot))))
    }
    older = f
  }
}
assert.equal(i, frames.length)
const fingerprint = createHash('sha256')
  .update(frames.map((f) => f.sha).join(''))
  .digest('hex')
console.log({ n: i, fps, open, width: first.width, height: first.height, slip, jump, turn, fingerprint })
assert(slip > fps && slip < 2 * fps && jump < 2.67 && turn < 0.193)
