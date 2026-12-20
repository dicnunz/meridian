import { oneFile } from './tools/isolated.js'
import { launchOptions } from './tools/chromium.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
let [folder = 'scout', size = '544', fps = '0', start = '0', end] = process.argv.slice(2)
let width = Number(size),
  height = (width * 9) / 16
const baseWidth = width
let dir = 'qa/' + folder
const plan = fs.existsSync(dir + '/widths.json')
  ? JSON.parse(fs.readFileSync(dir + '/widths.json', 'utf8'))
  : []
fs.mkdirSync(dir, { recursive: true })
if (+fps) fs.mkdirSync(dir + '/frames', { recursive: true })
const browser = await chromium.launch(launchOptions(['--disable-background-timer-throttling']))
try {
  let page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(420000)
  let errors = []
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1250))
      console.error(m.text().slice(0, 1200))
    }
  })
  const preview = process.env.MERIDIAN_BUILD
    ? await oneFile(page, process.env.MERIDIAN_BUILD + '/index.html')
    : null
  await page.goto(
    (preview?.root || 'http://127.0.0.1:3000/') + '?still&' + (process.env.MERIDIAN_FLAGS || ''),
    { timeout: 180000 },
  )
  await page.waitForFunction(() => window.ready, {}, { timeout: 420000 })
  console.log(
    'Driver',
    await page.evaluate(() => {
      const gl = check.renderer.getContext()
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'Default'
    }),
  )
  console.log('Floating depth', await page.evaluate(() => check.lens.uniforms.inverseZ?.value))
  let [span, total] = await page.evaluate(() => [check.span, Math.round(check.duration / check.span)])
  end ??= String(total)
  const probe = process.env.MERIDIAN_PROBE === '1' && !+fps
  const passes = Number(process.env.MERIDIAN_TAKES || 3)
  let count = +fps ? span * Number(fps) : probe ? 1 : passes
  assert(count > 0 && Number.isInteger(count))
  const keep = process.env.MERIDIAN_KEEP === '1'
  const select = process.env.MERIDIAN_SHOTS?.split(',').map(Number)
  const costs = []
  // Give every offline frame its exact simulation time. Keep a receipt
  // for the HTML, the lenses and the frames that were really rendered.
  const proof = process.env.MERIDIAN_BUILD &&
    +fps && {
      sha256: createHash('sha256')
        .update(fs.readFileSync(process.env.MERIDIAN_BUILD + '/index.html'))
        .digest('hex'),
      rate: +fps,
      span,
      total,
      flags: process.env.MERIDIAN_FLAGS || '',
    }
  const receipt = dir + '/projection.json'
  if (proof) {
    if (fs.existsSync(receipt)) assert.deepEqual(proof, JSON.parse(fs.readFileSync(receipt)))
    else fs.writeFileSync(receipt, JSON.stringify(proof, null, 2))
  }
  let started = Date.now()
  for (let j = +start; j < +end; j++) {
    if (fs.existsSync(dir + '/pause')) break
    if (select && !select.includes(j)) continue
    const sceneStarted = Date.now()
    let base = dir + '/' + String(j).padStart(2, '0')
    let enc
    const desired = plan[j] || baseWidth
    if (desired !== width) {
      assert(desired >= 640 && desired <= 3840 && desired % 16 === 0)
      width = desired
      height = (width * 9) / 16
      await page.setViewportSize({ width, height })
    }
    if (+fps) {
      if (fs.existsSync(base + '.mp4')) continue
      enc = spawn(
        'ffmpeg',
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-y',
          '-f',
          'image2pipe',
          '-framerate',
          fps,
          '-vcodec',
          'mjpeg',
          '-i',
          '-',
          '-vf',
          [
            'scale=1920:1080:flags=lanczos+accurate_rnd:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709',
            'sidedata=mode=delete:type=ICC_PROFILE',
            'format=yuv420p',
            'setsar=1',
            ...(j === total - 1 ? ['fade=t=out:st=' + (span - 1.436) + ':d=1.438'] : []),
          ].join(','),
          '-color_range',
          'tv',
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'iec61966-2-1',
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-preset',
          'slow',
          '-profile:v',
          'high',
          '-level:v',
          '4.1',
          '-g',
          String(count),
          '-maxrate',
          '36M',
          '-bufsize',
          '48M',
          '-x264-params',
          'ref=4:aq-mode=3:aq-strength=0.79:rc-lookahead=64:deblock=-1,-1',
          '-threads',
          '2',
          '-crf',
          '15',
          '-movflags',
          '+faststart+write_colr',
          base + '.part.mp4',
        ],
        { stdio: ['pipe', 'ignore', 'inherit'] },
      )
    }
    for (let i = 0; i < count; i++) {
      const frameStart = Date.now()
      let time =
        j * span + (+fps ? i / +fps : count === 1 ? span * 0.5 : 0.0167 + ((span - 0.05) * i) / (count - 1))
      if (enc && fs.existsSync(dir + '/pause')) {
        enc.stdin.end()
        await once(enc, 'exit')
        break
      }
      let checkpoint = dir + '/frames/' + [width, fps, j, i].join('-') + '.jpg'
      let bytes
      if (enc && fs.existsSync(checkpoint)) {
        bytes = fs.readFileSync(checkpoint)
      } else {
        let data = await page.evaluate((time) => {
          check.settings.scale = '1'
          check.frame(performance.now(), time)
          let gl = check.renderer.getContext()
          if (gl.isContextLost() || gl.getError()) throw Error('WebGL frame failure')
          return document.getElementById('game').toDataURL('image/jpeg', 0.989).split(',')[1]
        }, time)
        assert(!errors.length, errors.join('\n'))
        bytes = Buffer.from(data, 'base64')
        if (enc) {
          fs.appendFileSync(
            dir + '/exposures.jsonl',
            JSON.stringify({
              j,
              i,
              width,
              time,
              ms: Date.now() - frameStart,
              bytes: bytes.length,
              utc: new Date().toISOString(),
            }) + '\n',
          )
          fs.writeFileSync(checkpoint + '.tmp', bytes)
          fs.renameSync(checkpoint + '.tmp', checkpoint)
        }
      }
      if (!enc || i % Math.round(count / 4) === 0) fs.writeFileSync(base + '-' + i + '.jpg', bytes)
      if (enc && i % 10 === 0)
        fs.writeFileSync(
          dir + '/current.json',
          JSON.stringify({ j, i, count, time, ms: Date.now() - started, utc: new Date().toISOString() }),
        )
      if (enc && !enc.stdin.write(bytes)) await once(enc.stdin, 'drain')
    }
    if (enc && enc.stdin.writableEnded) break
    if (enc) {
      enc.stdin.end()
      let [code] = await once(enc, 'exit')
      assert.equal(code, 0)
      fs.renameSync(base + '.part.mp4', base + '.mp4')
      // Preserve quarter points, resumable motion clips and any
      // interrupted frames. Reclaim only this finished shot's cache.
      if (!keep)
        for (let k = 0; k < count; k++) {
          const cache = dir + '/frames/' + [width, fps, j, k].join('-') + '.jpg'
          fs.unlinkSync(cache)
        }
    }
    costs.push({ shot: j, width, ms: Date.now() - sceneStarted, frames: count })
    fs.writeFileSync(dir + '/timings-' + start + '.json', JSON.stringify(costs, null, 2))
    if (enc)
      fs.appendFileSync(
        dir + '/complete.jsonl',
        JSON.stringify({ ...costs.at(-1), file: base + '.mp4', utc: new Date().toISOString() }) + '\n',
      )
    console.log(folder, j, count, Math.round((Date.now() - started) / 1000) + 's', new Date().toISOString())
  }
} finally {
  await browser.close()
}
