// Overlay a true-scale cross-section, travelled path and instrument readings
// on the flight record. Render the graphics separately from the game camera.
import { chromium } from 'playwright'
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
import { launchOptions } from './chromium.js'
const [folder = 'qa/overflight', mode = 'all'] = process.argv.slice(2)
const { width, height, frames, radius, fps, duration } = JSON.parse(fs.readFileSync(folder + '/track.json'))
assert(width === 1280 && height === 720 && duration === 36)
const dir = folder + '/strip'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch(launchOptions(['--disable-gpu', '--disable-webgl']))
try {
  const page = await browser.newPage()
  await page.evaluate(
    ({ frames, radius }) => {
      const W = 1280,
        H = 216
      const canvas = document.createElement('canvas')
      canvas.width = W * 2
      canvas.height = H * 2
      const c = canvas.getContext('2d')
      const file = document.createElement('canvas')
      file.width = W
      file.height = H
      const dst = file.getContext('2d')
      dst.imageSmoothingQuality = 'high'
      const white = '#fffdf3',
        gold = '#ffda91',
        ink = '#10242c'
      const faces = ['Haven Ridge', 'Over the farms', 'Around the axis', 'The far side', 'Opposite Haven']
      const changes = [0, 4.4, 11.8, 24.2, 31.1, 36.4]
      const phase = (t) => Math.min(1, Math.max(0, t))
      const timecode = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
      const fade = c.createLinearGradient(0, 0, 0, H * 2)
      fade.addColorStop(0, 'rgba(4,13,18,0)')
      fade.addColorStop(0.27, 'rgba(4,13,18,.05)')
      fade.addColorStop(0.69, 'rgba(4,13,18,.41)')
      fade.addColorStop(1, 'rgba(4,13,18,.68)')
      function label(txt, x, y, size, style = '400', colour = white, spacing = 0) {
        c.font = style + ' ' + size + 'px "Liberation Sans",Arial,sans-serif'
        c.fillStyle = colour
        c.letterSpacing = spacing + 'px'
        c.fillText(txt, x, y)
      }
      function line(list, width, col) {
        c.beginPath()
        for (const p of list) c.lineTo(p[0], p[1])
        c.strokeStyle = col
        c.lineWidth = width
        c.stroke()
      }
      function circle(x, y, r, fill, edge, width = 1) {
        c.beginPath()
        c.arc(x, y, r, 0, Math.PI * 2)
        if (fill) {
          c.fillStyle = fill
          c.fill()
        }
        if (edge) {
          c.lineWidth = width
          c.strokeStyle = edge
          c.stroke()
        }
      }
      const R = 56,
        CX = W - 107,
        CY = H - 96
      const track = frames.map(({ a, y }) => {
        const r = (1 - y / radius) * R
        return [CX + r * Math.sin(a), CY + r * Math.cos(a)]
      })
      function ring(i) {
        const start = track[0],
          end = track.at(-1),
          p = track[i]
        circle(CX, CY, R + 10, 'rgba(8,24,32,.62)', 'rgba(255,255,255,.23)', 0.9)
        circle(CX, CY, R - 1.7, null, 'rgba(255,255,255,.12)', 3.4)
        circle(CX, CY, R, null, 'rgba(255,252,238,.89)', 1.25)
        for (let j = 0; j < 36; j++) {
          const a = (j * Math.PI) / 18
          const tick = (r) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r]
          line([tick(R + 2), tick(R + (j % 3 ? 4 : 6))], 1, 'rgba(255,255,255,.6)')
        }
        c.setLineDash([2, 4])
        line(track, 1.48, 'rgba(255,254,248,.62)')
        c.setLineDash([])
        line(track.slice(0, i + 1), 2.22, gold)
        circle(CX, CY, 2.45, white, null)
        circle(...start, 3.1, gold, ink)
        circle(...end, 3.5, ink, white, 1.25)
        circle(...p, 7.7, 'rgba(255,221,151,.22)', null)
        circle(...p, 4.25, gold, '#261d12', 1.45)
      }
      function meter(x, caption, val, unit) {
        label(caption, x, 145, 10.3, '700', gold, 2.1)
        label(val, x, 177, 27)
        const w = c.measureText(val).width
        label(unit, x + w + 6, 177, 16, '400', white, 0.3)
      }
      function signature() {
        c.save()
        c.translate(57, 132)
        c.scale(0.64, 0.64)
        c.strokeStyle = gold
        c.lineWidth = 1.51
        c.beginPath()
        c.arc(0, 0, 16, 0, Math.PI * 2)
        c.stroke()
        c.beginPath()
        c.ellipse(0, 0, 9, 16, (37 * Math.PI) / 180, 0, Math.PI * 2)
        c.stroke()
        c.stroke(new Path2D('M-16 6C-26 19 1 4 13 -5Q23 -13 15 -11M-11 0Q2 0 11 -12'))
        circle(14, -6, 2.5, gold, null)
        c.restore()
        label('MERIDIAN', 80, 136, 12, '700', white, 3.2)
      }
      window.composeStrip = (index) => {
        const { t, y, distance } = frames[index]
        c.clearRect(0, 0, W * 2, H * 2)
        c.fillStyle = fade
        c.fillRect(0, 0, W * 2, H * 2)
        c.save()
        c.scale(2, 2)
        c.lineJoin = 'round'
        c.lineCap = 'round'
        c.shadowOffsetY = 1
        c.shadowBlur = 6
        c.shadowColor = '#08151b9a'
        signature()
        const stage = changes.findIndex((v) => v > t) - 1
        const transition = Math.min(
          stage ? phase((t - changes[stage]) / 0.3) : 1,
          phase((changes[stage + 1] - t) / 0.27),
        )
        c.save()
        c.globalAlpha = transition
        label(faces[stage], 42, 178 + (1 - transition) * 3, 34, '400', white, -0.63)
        c.restore()
        meter(845, 'ALTITUDE', timecode.format(y), 'm')
        meter(978, 'DISTANCE', (distance / 1000).toFixed(2), 'km')
        c.shadowColor = 'transparent'
        ring(index)
        c.restore()
        dst.clearRect(0, 0, W, H)
        dst.drawImage(canvas, 0, 0, W, H)
        return file.toDataURL('image/png').split(',')[1]
      }
    },
    { frames, radius },
  )
  const indices =
    mode === 'test' ? [0, 6 * fps, 17 * fps, 24 * fps, frames.length - 1] : frames.map((_, i) => i)
  for (const idx of indices) {
    const output = dir + '/' + String(idx).padStart(4, '0') + '.png'
    const bytes = Buffer.from(await page.evaluate((i) => window.composeStrip(i), idx), 'base64')
    assert.equal(bytes.readUInt32BE(16), 1280)
    assert.equal(bytes.readUInt32BE(20), 216)
    fs.writeFileSync(output, bytes)
    if (idx % (4 * fps) === 0) console.log('Screen graphics', idx)
  }
  console.log('Wrote', indices.length, 'overlays')
} finally {
  await browser.close()
}
