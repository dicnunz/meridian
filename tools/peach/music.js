import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { launchOptions } from '../chromium.js'
const output = process.argv[3]
if (output) mkdirSync(output, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const bundle = await build({
    stdin: {
      contents:
        "export * from './src/peach/music.js';export * from './src/peach/trapeze.js';export * from './src/peach/flare.js';export * from './src/peach/waltz.js';export * from './src/peach/bearings.js';export {riff} from './src/borough/gardens/swing.js'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'iife',
    globalName: 'pack',
    write: false,
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const save = output
    ? async (name, chunk) => {
        writeFileSync(output + '/' + name + '.wav', Buffer.from(chunk, 'base64'), { flag: 'a' })
      }
    : () => {}
  await page.exposeFunction('persist', save)
  const render = await page.evaluate(async (exportAudio) => {
    const { fairEar, common, roundabout, wheel, actionSounds, pipework, paperRoll, fairSound, riff } = pack
    const track = paperRoll(),
      rate = 44100
    const trials = []
    async function run(name, length, score, write = false) {
      const ctx = new OfflineAudioContext(2, Math.ceil(rate * length), rate)
      const main = ctx.createGain()
      main.gain.value = 0.56
      main.connect(ctx.destination)
      const extra = score(ctx, main)
      const data = await ctx.startRendering()
      const l = data.getChannelData(0),
        r = data.getChannelData(1)
      const { abs, min, max, sqrt } = Math
      if (write && exportAudio) {
        const buffer = new Uint8Array(await riff(l, r, rate).arrayBuffer())
        const size = 3145728
        for (let i = 0; i < buffer.length; i += size) {
          const bytes = buffer.subarray(i, i + size)
          let ab = ''
          for (let j = 0; j < bytes.length; j += 8192)
            ab += String.fromCharCode(...bytes.subarray(j, j + 8192))
          await persist(name, btoa(ab))
        }
      }
      let sum = 0,
        peak = 0,
        difference = 0,
        maxDelta = 0
      const levels = []
      let s = 0,
        count = 0
      for (let j = 0; j < l.length; j++) {
        const val = 0.5 * (l[j] * l[j] + r[j] * r[j])
        peak = max(peak, abs(l[j]), abs(r[j]))
        if (j) maxDelta = max(maxDelta, abs(l[j] - l[j - 1]), abs(r[j] - r[j - 1]))
        sum += val
        s += val
        count++
        difference += (l[j] - r[j]) ** 2
        if ((j + 1) % rate === 0) {
          levels.push(sqrt(s / count))
          count = 0
          s = 0
        }
      }
      const rms = sqrt(sum / l.length)
      trials.push({
        name,
        frames: l.length,
        peak,
        maxDelta,
        rms,
        stereo: sqrt(difference / l.length),
        lowest: min(...levels),
        last: levels.at(-1),
        extra,
      })
    }
    await run(
      'Waltz',
      track.seconds,
      (ctx, bus) => {
        const bank = pipework(ctx, bus)
        for (let e of track.events) bank.note(e, e.t + 0.006)
        return { events: track.events.length, seconds: track.seconds, bars: track.bars }
      },
      true,
    )
    await run(
      'Games',
      14,
      (ctx, bus) => {
        const fx = actionSounds(ctx, bus)
        const sounds = [
          'throw',
          'dart',
          'pop',
          'tap',
          'bell',
          'thud',
          'cork',
          'drop',
          'gold',
          'metal',
          'won',
          'out',
        ]
        sounds.forEach((kind, j) => fx(kind, j % 2 ? 1 : -1, j + 0.11))
      },
      true,
    )
    await run(
      'Park',
      16,
      (ctx, bus) => {
        const ramp = fairSound(ctx, bus)
        const ear = { x: common.x + roundabout.x + 2, z: common.z + roundabout.z + 3, y: 112.715 }
        const round = { index: 5, star: true, sounds: [] }
        const p = { yaw: 0.16, pastime: { throwing: round }, now: 0 }
        for (let j = 0; j < 16 * 48; j++) {
          let t = (p.now = j / 48)
          if (j === 48) p.pastime.throwing.sounds.push({ kind: 'pop', x: 1 }, { kind: 'gold', x: 1 })
          if (j === 65) p.pastime = null
          if (j === 312) {
            ear.x = common.x + wheel.x + 6
            ear.z = common.z + wheel.z + 4
          }
          if (j === 584) {
            ear.x += 532
            ear.z += 238
          }
          ramp(fairEar(p, ear), p, t)
        }
        return { waiting: round.sounds.length }
      },
      true,
    )
    await run(
      'HighCatch',
      pack.recital,
      (ctx, bus) => {
        const chart = pack.silksScore(),
          ensemble = pack.highCatch(ctx, bus)
        let hits = 0
        for (let j = 0; j < pack.recital * 60; j++) {
          const t = j / 60
          hits += ensemble(t, 1, t)
        }
        return { hits, notes: chart.length }
      },
      true,
    )
    await run('Slow', 20, (ctx, bus) => {
      const event = pack.highCatch(ctx, bus)
      let t = 0,
        n = 0
      for (let j = 0; j < 960; j++) {
        const speed = j < 200 ? 1 : j < 413 ? 0.5 : j < 572 ? 0.25 : j < 716 ? 0.125 : j < 861 ? 0 : 1
        if (j === 312) t = pack.stride * 3 - 0.3
        n += event(t, speed, j / 48)
        t += speed / 48
      }
      return n
    })
    return trials
  }, !!output)
  console.log(render)
  for (let a of render) {
    assert(a.peak < 0.826 && a.peak > 0.026 && a.rms > 0.002)
    assert(Number.isFinite(a.maxDelta) && a.maxDelta < 0.481 && a.stereo > 0.0005)
  }
  assert(render[0].lowest > 0.003 && render[0].extra.events > 1070)
  assert.equal(render[2].extra.waiting, 0)
  assert(render[2].last < 0.0004)
  assert(render[3].extra.hits > 155 && render[3].extra.hits <= render[3].extra.notes + 6)
  assert(render[3].lowest > 0.0001 && render[4].extra > 80)
} finally {
  await browser.close()
}
