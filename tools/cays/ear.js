import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { mkdirSync, writeFileSync } from 'node:fs'
const dir = process.argv[3]
if (dir) mkdirSync(dir, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const bundle = await build({
    stdin: {
      contents: `
 export * from './src/cays/estuary.js'
 export * from './src/cays/sunken.js'
 export * from './src/cays/book.js'
 export {sailing,seek,programme} from './src/cays/crossing.js'
 export {streets} from './src/cays/lots.js'`,
      resolveDir: process.cwd(),
    },
    write: false,
    format: 'iife',
    globalName: 'pack',
    bundle: true,
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const record = await page.evaluate(async () => {
    const { chartSound, harbourSound, global, streets, marks, beacon, bell } = pack
    const rate = 44100
    let H = streets()
    const results = []
    const controls = {}
    async function render(name, duration, x, y, z, conditions = {}) {
      const length = Math.ceil(rate * duration)
      const ctx = new OfflineAudioContext(2, length, rate)
      const master = ctx.createGain()
      master.gain.value = 0.56
      master.connect(ctx.destination)
      const audio = harbourSound(ctx, master)
      const p = { ...global(x, z), y, mode: 'walk', yaw: 0.097, v: 0, storm: 0, now: 0, ...conditions }
      let probe
      const grid = 27
      for (let j = 0; j <= duration * grid; j++) {
        p.now = j / grid
        if (name === 'climb') p.pastime.sea.s = p.now * 5
        if (p.pastime?.kind === 'ferry') {
          const c = p.pastime.sea
          c.elapsed = p.now
          c.timecode = c.start + p.now
          c.whistles = +(p.now > c.lastHorn)
          c.walk = p.now * 1.143
          const q = pack.sailing(c.id, c.timecode)
          Object.assign(p, global(q.x + 0.218, q.z - 0.746))
        }
        probe = chartSound(p, p, 1, 1)
        if (p.pastime?.kind === 'ferry' && !probe.vessel?.aboard) throw Error('Passenger lost the vessel')
        audio(probe, p, p.now)
      }
      const o = await ctx.startRendering()
      let impacts = []
      let peak = 0,
        delta = 0,
        l = 0,
        r = 0,
        mean = 0,
        side = 0,
        beats = [],
        total = 0
      const a = o.getChannelData(0),
        b = o.getChannelData(1)
      for (let j = 1; j < length; j++) {
        l += a[j] * a[j]
        r += b[j] * b[j]
        mean += a[j] + b[j]
        side += Math.abs(a[j] - b[j])
        peak = Math.max(peak, Math.abs(a[j]), Math.abs(b[j]))
        delta = Math.max(delta, Math.abs(a[j] - a[j - 1]), Math.abs(b[j] - b[j - 1]))
        total += a[j] ** 2 + b[j] ** 2
      }
      if (p.signalBell)
        for (let t of p.signalBell.notes) {
          let k = Math.round(t * rate)
          let first = 0,
            before = 0
          for (let m = 0; m < 0.086 * rate; m++) {
            first += Math.abs(a[k + m]) + Math.abs(b[k + m])
            before += Math.abs(a[k - m]) + Math.abs(b[k - m])
          }
          beats.push(first / (before + 0.0001))
        }
      if (name.startsWith('cruise')) controls[name.slice(-1)] = a.slice()
      if (name.startsWith('aisle')) {
        const idle = controls[name.slice(-1)]
        for (let j = 1; j <= 7; j++) {
          const t = Math.ceil(((0.719 * j) / 1.143) * grid) / grid,
            k = Math.round(rate * t)
          let level = 0
          for (let i = 0; i < rate * 0.111; i++) level = Math.max(level, Math.abs(a[k + i] - idle[k + i]))
          impacts.push(level)
        }
      }
      results.push({
        name,
        impacts,
        peak,
        delta,
        rms: Math.sqrt(total / (2 * length)),
        left: Math.sqrt(l / length),
        right: Math.sqrt(r / length),
        offset: mean / length,
        side: side / length,
        beats,
      })
    }
    const tower = { ...global(beacon.x, beacon.z), y: 55.011 }
    const p = { mode: 'walk', ...tower, yaw: 0 }
    const garden = H.gardens.basins[1]
    const pos = { ...global(garden.x - 3.91, garden.z), y: garden.y + 1.77 }
    const l = chartSound(p, pos).spring
    const r = chartSound({ ...p, yaw: Math.PI }, pos).spring
    await render('strike', 7.22, bell.x + 1.7, beacon.foot + 1.74, bell.z + 1.683, {
      signalBell: marks(20, 0),
    })
    await render('deck', 5.12, beacon.x + 4.317, 55.12, beacon.z)
    await render('climb', 3.21, beacon.x + 2.371, 35.14, beacon.z, {
      pastime: { kind: 'watch', sea: { view: 0, s: 0 } },
    })
    await render('market', 5.6, -4.31, 5.06, -43.1)
    await render('cranes', 11.8, -434.71, 4.9, -534.83)
    await render('open', 6.4, -89.67, 1.71, 11.41)
    for (let id of [0, 1]) {
      const start = pack.seek(id, 1)
      for (let setting of ['still', 'whistle', 'exchange', 'depart', 'cruise', 'aisle']) {
        const dwell = pack.programme[id].dwell
        const elapsed = {
          still: -0.627,
          whistle: -0.627,
          exchange: -3.27,
          depart: dwell - 5.11,
          aisle: dwell + 18,
          cruise: dwell + 18,
        }
        const c = {
          id,
          clockRate: 1,
          view: setting === 'aisle' ? 2 : 0,
          start: start + elapsed[setting],
          lastHorn: setting === 'whistle' ? 0.517 : Infinity,
        }
        await render(setting + id, 5.141, 0, 3.347, 0, { pastime: { kind: 'ferry', sea: c } })
      }
    }
    const none = chartSound(p, { x: 21, y: 7, z: 0 })
    return { results, l, r, none }
  })
  if (dir) writeFileSync(dir + '/waves.json', JSON.stringify(record, null, 2))
  console.table(record.results)
  console.log(record.results[0].beats)
  for (let q of record.results) {
    assert(q.peak < 0.677 && q.peak > 0.0024 && q.delta < 0.214 && q.rms > 0.00019 && q.rms < 0.17, q.name)
    assert(Math.abs(q.offset) < 0.0005 && q.side > 0.0001)
    if (q.name === 'strike') {
      assert.equal(q.beats.length, 8)
      assert(q.beats.every((i) => i > 1.29))
    }
  }
  const mix = (n) => record.results.find((q) => q.name === n)
  for (let id of [0, 1]) {
    const m = (n) => mix(n + id)
    assert(m('whistle').rms > m('still').rms * 1.72)
    assert(m('depart').rms > m('still').rms * 1.35)
    assert(m('exchange').rms > m('still').rms * 1.24)
    assert.equal(m('aisle').impacts.length, 7)
    assert(m('aisle').impacts.every((x) => x > 0.00581))
  }
  assert(record.l.pan > 0.51 && record.r.pan < -0.51)
  assert(!record.none)
} finally {
  await browser.close()
}
