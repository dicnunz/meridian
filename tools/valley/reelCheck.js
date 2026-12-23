import { statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const { abs, acos, hypot, max, min } = Math

export function framesOnRoadOrWater({ folder, load, plan, fps, rate, steps, summary, stride }) {
  const car = plan.kind === 'turnout'
  const cuts = []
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
      if (car) {
        const drive = f.k ? stride[f.k - 1][10] : null
        assert.equal(f.mode, drive ? 'drive' : 'walk')
        assert.equal(f.view, drive?.driveCam ?? 0)
        assert.equal(f.held, !!drive?.carStep)
        if (drive) assert(abs(f.speed - stride[f.k - 1][7]) < 1e-5)
      } else assert.equal(f.afloat, f.mode === 'boat')
      if (f.held) slip++
      if (!first) first = f
      if (f.shutter > 0) open++
      if (older) {
        assert(f.metres >= older.metres && f.clock > older.clock)
        // A cut to a different player camera is legal only on a recorded
        // C input. All other successive frames share a continuity bound.
        if (car && older.view !== f.view) {
          const input = summary.edges.find(([k, key]) => key === 'KeyC' && k >= older.k && k < f.k)
          assert(input && input[2] === f.view)
          cuts.push(input[0])
        } else {
          jump = max(jump, hypot(...f.eye.map((v, i) => v - older.eye[i])))
          const dot = f.cam[8] * older.cam[8] + f.cam[9] * older.cam[9] + f.cam[10] * older.cam[10]
          turn = max(turn, acos(max(-1, min(1, dot))))
        }
      }
      older = f
    }
  }
  assert.equal(i, frames.length)
  const fingerprint = createHash('sha256')
    .update(frames.map((f) => f.sha).join(''))
    .digest('hex')
  console.log({ n: i, fps, open, width: first.width, height: first.height, slip, jump, turn, fingerprint })
  if (car) {
    assert.deepEqual(
      cuts,
      summary.edges.filter((row) => row[1] === 'KeyC').map((row) => row[0]),
    )
    assert(slip > fps && slip < 3 * fps && jump < 2.12 && turn < 0.21)
  } else assert(slip > fps && slip < 2 * fps && jump < 2.67 && turn < 0.193)
}
