import { meadowPace } from '../../src/hounds/pacing.js'
import { rng } from '../../src/land.js'

function expect(condition, label) {
  if (!condition) throw Error(label)
}

function simulate(name, coarse, pattern, duration = 26000, initial = 3300) {
  const pace = meadowPace()
  const cap = coarse ? 0.683 : 1,
    floor = coarse ? 0.339 : 0.425
  pace.observe(0, coarse, false)
  let best = cap,
    last = cap,
    t = 0,
    n = 0,
    jank = 0,
    missed = 0
  let bank = pace.bank,
    uploads = 0,
    maxJump = 0
  const random = rng(3181)
  while (t < duration) {
    const dt = pattern(t, n, pace.scale, random)
    const prev = pace.scale
    t += dt
    pace.observe(t, coarse, t > initial)
    const q = pace.scale
    expect(Number.isFinite(q) && q >= floor - 1e-8 && q <= cap + 1e-8, name + ' scale outside budget')
    expect(pace.bank + 1e-8 >= q && pace.bank - q <= 0.06251, name + ' missing camera margin')
    expect(Math.abs(q - prev) < dt * 0.00031 + 1e-6, name + ' sudden switch')
    expect(pace.budget > 0 && pace.budget <= 0.68, name + ' work budget')
    if (pace.bank !== bank) {
      uploads++
      bank = pace.bank
    }
    if (dt > 20 && t > initial) jank++
    if (dt > 20 && t > initial + 4500) missed++
    best = Math.min(best, q)
    maxJump = Math.max(maxJump, Math.abs(q - last))
    last = q
    n++
    // Additional draw passes must never skew timing.
    const count = pace.frames
    pace.observe(t + 0.02, coarse, t > initial)
    expect(pace.frames === count, name + ' counted a duplicate pass')
  }
  return {
    name,
    coarse,
    minimum: best,
    last,
    changes: pace.changes,
    maxJump,
    jank,
    missesAfterSettling: missed,
    uploads,
    frames: n,
  }
}

export function checkPacing() {
  const result = { runs: 0, frames: 0, probeTests: [], maxStableSwitches: 0 }
  const trial = (...args) => {
    const row = simulate(...args)
    result.runs++
    result.frames += row.frames
    return row
  }
  for (let coarse of [true, false]) {
    const cap = coarse ? 0.683 : 1
    for (let hz of [24, 30, 40, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240]) {
      const steady = trial('steady ' + hz, coarse, (t, n, q, r) => 1000 / hz + (r() - 0.5) * 0.61)
      result.maxStableSwitches = Math.max(result.maxStableSwitches, steady.changes)
      expect(steady.changes === 0, steady.name + ' unnecessary change')
    }
    const isolated = trial('occasional shader work', coarse, (t, n) => (n % 103 === 87 ? 94 : 16.6667))
    expect(!isolated.changes, 'single outlier altered geometry')
    const slow = trial('sustained pressure', coarse, (t, n, q, r) => (t < 3300 ? 16.66 : 41 + r() * 14))
    expect(slow.last < cap * 0.58, 'no reaction to sustained load')
    const restored = trial(
      'load clears',
      coarse,
      (t, n, q, r) => (t < 3300 || t >= 9000 ? 16.666 : 29 + r() * 19),
      64000,
    )
    expect(restored.minimum < cap * 0.72 && restored.last > cap * 0.99, 'no recovery')
    const blur = trial('page hidden', coarse, (t, n) => (n % 371 === 116 ? 2540 : 16.666))
    expect(!blur.changes, 'classified inactive tab as slowdown')
    for (const fraction of [0.68, 0.82, 0.93]) {
      const deadline = fraction * cap
      const probe = trial('synthetic vsync cliff', coarse, (t, n, q) =>
        t < 3300 || q <= deadline ? 16.667 : 33.333,
      )
      expect(probe.minimum < deadline, 'did not reduce demand')
      expect(probe.missesAfterSettling < 32, 'repeated capacity overshoot')
      expect(probe.changes <= 9, 'unstable controller')
      result.probeTests.push(probe)
    }
    for (let seed = 0; seed < 40; ++seed) {
      const r = rng(seed)
      const full = 12 + r() * 26,
        base = 6 + r() * 9
      const row = trial(
        'variable load ' + seed,
        coarse,
        (t, n, q, jitter) =>
          t < 3300
            ? 16.667
            : Math.max(7, base + q * q * full + 4 * (jitter() - 0.5) + 3 * Math.sin(t * 0.0014)),
        44000,
      )
      expect(row.changes <= 18, 'too many adjustments')
    }
  }
  const p = meadowPace()
  p.observe(1000, false)
  p.observe(500, false)
  p.observe(NaN, false)
  p.observe(1800, true)
  expect(p.scale === 0.683 && p.frames === 0, 'bad timer or device transition')
  return result
}
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('/tools/hounds/pace.js')) {
  console.log(JSON.stringify(checkPacing(), null, 2))
}
