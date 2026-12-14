import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { benches } from '../src/wayfinding.js'
import { meadows } from '../src/alder.js'
const [root = 'dist', out = 'qa/animals'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1016, height: 634 } })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.log(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 1230))
      errors.push(m.text())
    }
  })
  await page.addInitScript(() => {
    const old = AudioBufferSourceNode.prototype.start
    window.deerSound = []
    AudioBufferSourceNode.prototype.start = function () {
      const b = this.buffer
      if (
        b &&
        b.numberOfChannels === 1 &&
        b.sampleRate === this.context.sampleRate &&
        (Math.abs(b.duration - 0.194) < 0.00003 || Math.abs(b.duration - 0.672) < 0.00003)
      ) {
        const v = b.getChannelData(0)
        window.deerSound.push([
          b.duration,
          v.reduce((n, x) => Math.max(n, Math.abs(x)), 0),
          this.playbackRate.value,
        ])
      }
      return old.apply(this, arguments)
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=3')
  await page.waitForFunction(() => window.ready)
  await page.keyboard.press('b')
  async function sample(t, at, more = {}, res = '.48', photo = '') {
    const f = await page.evaluate(
      ({ t, at, more, res }) => {
        const { p, settings, landAt, renderer, frame, U, scene } = check
        Object.assign(settings, { hour: 9.79, weather: 0, fov: 40, scale: res })
        if (at) landAt(...at)
        Object.assign(p, more)
        frame(performance.now(), undefined, t)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const all = scene.children.filter((o) => o.userData.kind === 'deer')
        const list = all
          .filter((o) => o.visible && o.userData.glade === 0)
          .map((o) => {
            const u = o.userData
            return {
              x: o.position.x,
              z: o.position.z,
              animal: u.animal,
              angle: o.rotation.y,
              feed: u.feed,
              tri: o.geometry.index.count / 3,
              speed: u.variation.w,
              alarm: u.variation.z,
              tail: u.joints[5].elements[6],
              joints: u.joints.length,
              valid: u.joints.every((q) => q.elements.every(Number.isFinite)),
            }
          })
        return {
          pool: all.length,
          list,
          near: p.deer,
          count: U.deerCount.value,
          gl: gl.getError(),
          clips: window.deerSound.slice(),
        }
      },
      { t, at, more, res },
    )
    assert.equal(f.gl, 0)
    assert.deepEqual(errors, [])
    for (const a of f.list) assert(a.joints === 23 && a.valid)
    if (photo) await page.screenshot({ path: out + '/' + photo + '.jpg', quality: 94 })
    return f
  }
  const bench = benches[1]
  const pos = [bench.x, bench.z, Math.PI - bench.angle, -0.044]
  const first = await sample(114, pos, {}, '1', 'opening')
  console.log('Opening', first)
  assert.deepEqual(
    first.list.map((a) => a.animal),
    ['buck', 'doe', 'fawn', 'doe'],
  )
  assert(first.list[1].feed > 0.975 && first.near.signal === 0)
  assert(first.list[1].tri > 10000 && first.count >= 2)
  const same = await sample(114, pos)
  assert.deepEqual(
    first.list.map((a) => [a.x, a.z, a.feed]),
    same.list.map((a) => [a.x, a.z, a.feed]),
  )
  const buck = first.list[0]
  const standoff = [buck.x, buck.z - 7.88, Math.PI, -0.138]
  const slow = await sample(114.61, standoff, { v: 1.5 }, '1', 'watching')
  assert(slow.near.signal === 0)
  let peak = 0,
    alert = 0,
    audio = []
  const positions = []
  for (let j = 0; j <= 18; j++) {
    const f = await sample(
      114.74 + j * 0.092,
      j < 6 ? [buck.x, buck.z - 7.88 + j * 0.498, Math.PI, -0.129] : null,
      { v: j < 8 ? 7.8 : 0 },
      j === 4 || j === 10 ? '1' : '.42',
      j === 4 ? 'bound' : j === 10 ? 'flight' : '',
    )
    positions.push(f.list[0]?.z)
    peak = Math.max(peak, ...f.list.map((a) => a.speed))
    alert = Math.max(alert, ...f.list.map((a) => a.alarm))
    audio = f.clips
    if (j === 4) assert(f.near.signal > 0 && f.list.every((a) => a.alarm > 0.64))
  }
  console.log('Escape', JSON.stringify({ peak, alert, positions, audio }))
  assert(peak > 4.74 && alert > 0.92 && positions.at(-1) > buck.z + 3)
  assert(audio.some(([d, g]) => d > 0.6 && g > 0.82) && audio.some(([d, g]) => d < 0.3 && g > 0.82))
  const far = await sample(117, [meadows[0].x + 2333, meadows[0].z - 848, 0, 0, 806])
  assert(!far.list.length && !far.near && !far.count)
  const back = await sample(117.34, pos)
  assert(back.list[0].z > buck.z + 3)
  for (let i = 0; i < 13; i++) {
    let f = await sample(118 + i, pos)
    if (i === 12) {
      console.log('Settled', JSON.stringify(f.list))
      assert(f.list.every((a) => a.alarm < 0.2))
    }
  }
  assert.deepEqual(errors, [])
  console.log('Wildlife, alarm response and sound passed.')
} finally {
  await browser.close()
}
