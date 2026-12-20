// Seek across each distribution print in an ordinary HTML video element.
// Local, single-file range server, ephemeral loopback interface only.
import { strict as assert } from 'node:assert'
import { createReadStream, statSync } from 'node:fs'
import { once } from 'node:events'
import http from 'node:http'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'

async function sample(browser, file) {
  const size = statSync(file).size
  let ranges = 0
  const server = http.createServer((req, res) => {
    if (req.url === '/' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/html',
        'Content-Security-Policy': "default-src 'none'; media-src 'self'",
      })
      res.end('<!DOCTYPE html><video muted preload="metadata" src="/movie.mp4" playsinline></video>')
      return
    }
    if (req.url !== '/movie.mp4' || req.method !== 'GET') {
      res.writeHead(404)
      res.end()
      return
    }
    const requested = req.headers.range?.match(/^bytes=(\d+)-(\d+)?$/)
    const start = requested ? +requested[1] : 0
    const end = Math.min(size - 1, requested?.[2] ? +requested[2] : size - 1)
    if (start > end) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size })
      res.end()
      return
    }
    const headers = {
      'Content-Type': 'video/mp4',
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    }
    if (requested) {
      ranges++
      headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size
    }
    res.writeHead(requested ? 206 : 200, headers)
    const stream = createReadStream(file, { start, end })
    stream.on('error', () => res.destroy())
    res.on('close', () => stream.destroy())
    stream.pipe(res)
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    await page.goto('http://127.0.0.1:' + server.address().port + '/')
    const report = await page.evaluate(async () => {
      const video = document.querySelector('video')
      const playable = video.canPlayType('video/mp4; codecs="avc1.640029,mp4a.40.2"')
      if (!playable || video.error)
        throw Error('H.264/AAC: ' + (video.error?.message || 'decoder unavailable'))
      function changed(name) {
        return new Promise((ok, bad) => {
          function clean() {
            clearTimeout(t)
            video.removeEventListener(name, pass)
            video.removeEventListener('error', fail)
          }
          const pass = () => {
            clean()
            ok()
          }
          const fail = () => {
            clean()
            bad(Error(video.error?.message || 'No ' + name + ' event'))
          }
          const t = setTimeout(fail, 15000)
          video.addEventListener(name, pass)
          video.addEventListener('error', fail)
        })
      }
      if (!video.readyState) await changed('loadedmetadata')
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 72
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      function measure() {
        ctx.drawImage(video, 0, 0, 128, 72)
        const { data } = ctx.getImageData(0, 0, 128, 72)
        let sum = 0,
          sum2 = 0
        for (let i = 0; i < data.length; i += 4) {
          const y = (data[i] + data[i + 1] * 2 + data[i + 2]) / 4
          sum += y
          sum2 += y * y
        }
        return Math.sqrt(sum2 / 9216 - (sum / 9216) ** 2)
      }
      await video.play()
      const frame = () =>
        new Promise((resolve) => video.requestVideoFrameCallback((_, s) => resolve(s.mediaTime)))
      const start = await frame()
      let motion = start
      for (let i = 0; i < 8; i++) motion = await frame()
      video.pause()
      let contrast = 255,
        seeks = 0
      for (let n = 0; n < 25; n++) {
        const t = 2.5 + ((n * 13) % 25) * 5
        const done = changed('seeked')
        video.currentTime = t
        await done
        if (Math.abs(video.currentTime - t) > 0.08) throw Error('seek failed ' + t)
        contrast = Math.min(contrast, measure())
        seeks++
      }
      const tail = changed('seeked')
      video.currentTime = 124.51
      await tail
      const end = changed('ended')
      await video.play()
      await end
      return {
        playable,
        start,
        motion,
        seeks,
        contrast,
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
        ended: video.ended,
        decoded: video.getVideoPlaybackQuality().totalVideoFrames,
        captions: video.textTracks.length,
      }
    })
    console.log(JSON.stringify({ file, ...report, ranges }))
    assert.equal(report.duration, 125)
    assert.equal(report.width, 1920)
    assert.equal(report.height, 1080)
    assert.ok(report.ended && report.seeks === 25 && report.contrast > 5 && report.motion > report.start)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
    server.close()
  }
}
const browser = await chromium.launch(launchOptions())
try {
  for (const file of process.argv.slice(2)) await sample(browser, file)
} finally {
  await browser.close()
}
