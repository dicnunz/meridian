// node tools/perf/traverse.mjs http://127.0.0.1:3000/?site=34 [route.json]
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { cadence, compare } from './cadence.js'
import { localURL, runSections, validateRoute } from './sections.js'
import { installTrace } from './trace.js'

const [urlArg, routeFile] = process.argv.slice(2)
const url = localURL(urlArg)
const env = process.env
const number = (key, defaultValue, min, max) => {
  const n = Number(env[key] ?? defaultValue)
  if (!Number.isInteger(n) || n < min || n > max) throw Error('Invalid ' + key)
  return n
}

const width = number('PERF_WIDTH', 1440, 320, 4096)
const height = number('PERF_HEIGHT', 900, 320, 4096)
const targetHz = number('PERF_HZ', 60, 20, 240)
const repeats = number('PERF_PASSES', 2, 1, 5)
const pixelRatio = number('PERF_DPR', 1, 1, 3)
const settle = number('PERF_START_MS', 3000, 0, 240000)
const instrumented = env.PERF_GL === '1'
const coarse = env.PERF_TOUCH === '1'
const route = validateRoute(
  routeFile
    ? JSON.parse(readFileSync(routeFile, 'utf8'))
    : [
        { name: 'first view', ms: 6500 },
        { name: 'walk', ms: 8000, keys: ['w'] },
        { name: 'turn', ms: 3500, keys: ['ArrowRight'] },
        { name: 'run', ms: 7500, keys: ['Shift', 'w'] },
        { name: 'rest', ms: 4500 },
      ],
)
const software = env.MERIDIAN_MESA === '1'
mkdirSync('qa', { recursive: true })
const out = mkdtempSync('qa/traversal-')
const save = (name, data) =>
  writeFileSync(join(out, name), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
console.log('Capture directory', out)

const driver = software ? launchOptions() : {}
const browser = await chromium.launch({
  ...driver,
  headless: env.PERF_SHOW !== '1',
  executablePath: env.PERF_CHROMIUM || driver.executablePath || env.MERIDIAN_CHROMIUM,
})
try {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: pixelRatio,
    hasTouch: coarse,
    ignoreHTTPSErrors: false,
    acceptDownloads: false,
  })
  const setup = {
    width,
    height,
    pixelRatio,
    coarse,
    targetHz,
    instrumented,
    engine: browser.version() + (software ? ' Mesa requested' : ' default driver'),
    route: url.pathname + url.search + url.hash,
    scenario: JSON.stringify(route),
  }
  let cold = null
  for (let pass = 1; pass <= repeats; pass++) {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(String(error.message).slice(0, 420)))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 420))
    })
    page.setDefaultTimeout(480000)
    await page.addInitScript(installTrace, { gl: instrumented })
    const local = env.PERF_HTML ? await oneFile(page, env.PERF_HTML) : null
    const location = local ? localURL(local.root + url.search + url.hash) : url
    const res = await page.goto(location.href, { waitUntil: 'domcontentloaded' })
    if (!res?.ok() || localURL(page.url()).origin !== location.origin)
      throw Error('Local build unavailable')
    // Allow a title screen that creates the WebGL canvas only after a click.
    if (!route[0].button && !route[0].click && !route[0].press) {
      await page.waitForFunction(() =>
        [...document.querySelectorAll('canvas')].some((el) => {
          const r = el.getBoundingClientRect()
          return r.width > innerWidth * 0.45 && r.height > innerHeight * 0.45
        }),
      )
    }
    // A full-screen canvas exists even before the city has finished
    // building. Only measure play after the first submitted scene.
    if (env.PERF_HTML || (await page.locator('#loading #loadmsg').count())) {
      await page.waitForFunction(
        () =>
          window.ready ||
          /could not load|needs WebGL/i.test(document.getElementById('loadmsg')?.textContent),
        null,
        { polling: 250 },
      )
      if (!(await page.evaluate(() => window.ready)))
        throw Error('Failed to boot Meridian: ' + errors.join(', '))
    }
    const readyAt = await page.evaluate(() => performance.now())
    console.log('Game ready', pass, Math.round(readyAt), 'ms')
    if (settle) await page.waitForTimeout(settle)
    const photo = async (i) => {
      const key = String(i + 1).padStart(2, '0')
      await page.screenshot({ path: join(out, 'pass-' + pass + '-' + key + '.png'), timeout: 90000 })
    }
    try {
      await photo(-1)
      await runSections(page, route, location.origin, photo)
      const details = await page.evaluate(() => {
        const trace = window.__meridianFrameTrace.finish()
        const entry = performance.getEntriesByType('navigation')[0]
        const canvases = [...document.querySelectorAll('canvas')].map((c) => [c.width, c.height])
        const navigation = entry
          ? {
              responseEnd: entry.responseEnd,
              interactive: entry.domInteractive,
              content: entry.domContentLoadedEventEnd,
              loaded: entry.loadEventEnd,
            }
          : null
        return { trace, canvases, navigation }
      })
      const summary = cadence(details.trace, { targetHz })
      const data = {
        pass,
        setup,
        summary,
        errors,
        readyAt,
        canvases: details.canvases,
        navigation: details.navigation,
      }
      save('pass-' + pass + '-trace.json', details.trace)
      save('pass-' + pass + '-summary.json', data)
      if (!cold) cold = data
      else save('pass-' + pass + '-vs-first.json', compare(cold, data))
      console.table(
        Object.entries(summary.sections).map(([name, s]) => ({
          name,
          frames: s.frames,
          fps: s.averageFps?.toFixed(1),
          '1% low': s.slowOnePercentFps?.toFixed(1),
          'p95 ms': s.frameMs?.p95.toFixed(2),
          'p99 ms': s.frameMs?.p99.toFixed(2),
          '>50 ms': s.over50,
          draws: s.webgl?.draws?.mean.toFixed(1),
        })),
      )
      const silent = Object.values(summary.sections).some(
        (s) => !s.frames || (instrumented && !s.webgl?.activeFrames),
      )
      if (
        errors.length ||
        silent ||
        summary.contextLosses ||
        summary.truncated ||
        summary.visibilityEvents
      ) {
        process.exitCode = 1
        console.warn('Check trace integrity, runtime errors and screenshots for pass', pass)
      }
    } catch (error) {
      save('pass-' + pass + '-failure.json', { message: error.message, errors })
      throw error
    } finally {
      await page.close()
    }
  }
  await context.close()
} finally {
  await browser.close()
}
