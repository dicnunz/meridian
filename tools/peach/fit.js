import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const [, out = 'qa/fairSizes', ...extra] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const css = ['borough/gardens/pastime.css', 'peach/ribbons.css', 'peach/targets.css']
  .map((file) => readFileSync('src/' + file, 'utf8'))
  .join('\n')
const source = readFileSync('src/index.html', 'utf8').replace('/*PASTIME*/', () => css)
const browser = await chromium.launch(launchOptions())
const script = await build({
  stdin: {
    contents: `
import { ringing } from './src/peach/play.js'
import { startRide } from './src/peach/ticket.js'
import { controls } from './src/borough/gardens/pastimes.js'
import { stalls } from './src/peach/sites.js'
const $=id=>document.getElementById(id)
window.openShow=(id)=>{
 const root=$('pastime')
 root.hidden=false
 $('hud').hidden=false
 document.body.classList.add('inPastime')
 const launch=id<2||id===4?startRide:ringing
 const name=['The Sun Wheel','Flying Mares','Ring Toss','Lucky Star','Violet Comet'][id]
 const index=id===4?2:id<2?id:id+2
 stalls[index].y=110.482
 const q=launch({spot:{index,name},p:{now:0},settings:{hour:19.88},input:controls(root),root,$,
 text:(id,word)=>$(id).textContent=word,savePrint:()=>1,leave:()=>q.stop(),reduced:false})
 window.live=q
 q.display()
}
`,
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  format: 'iife',
})
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true })
  const rows = [],
    errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.setContent(source)
  await page.addScriptTag({ content: script.outputFiles[0].text })
  const sizes = []
  for (let width of [
    320, 340, 352, 353, 359, 360, 364, 375, 386, 389, 390, 393, 402, 412, 428, 435, 440, 448, 489, 494, 496,
    518, 540, 556, 568, 582, 600, 639, 659, 660, 683, 707, 744, 768, 804, 844, 879, 881, 896, 926, 1024,
    1084, 1366, 1440, 1920, 2160, 2560,
  ]) {
    for (let h of [
      width < 640 ? max(568, Math.round(width * 1.878)) : Math.round(width * 0.748),
      width < 1130 ? max(310, Math.round(width * 0.472)) : Math.round(width * 0.5625),
    ])
      sizes.push([width, h])
  }
  function max(a, b) {
    return Math.max(a, b)
  }
  for (let size of [
    [812, 375],
    [844, 390],
    [640, 360],
    [667, 375],
    [600, 920],
    [320, 480],
    [412, 540],
    [440, 500],
    [620, 465],
    [1004, 520],
    [704, 510],
    [826, 551],
    [810, 700],
    [1200, 800],
    [1024, 1024],
    [914, 411],
  ])
    sizes.push(size)
  for (let i of [0, 1, 2, 3, 4]) {
    if (extra[i] && !extra[i].startsWith('--'))
      await page.evaluate(
        (url) =>
          (document.documentElement.style.background =
            'url(' + url + ') center/cover fixed no-repeat #010a1d'),
        'data:image/jpeg;base64,' + readFileSync(extra[i]).toString('base64'),
      )
    await page.evaluate((i) => window.openShow(i), i)
    for (let [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      const info = await page.evaluate(() => {
        const root = document.getElementById('pastime')
        const outside = []
        let tested = 0
        function measure() {
          const nodes = root.querySelectorAll('button,.pk-seal,#pkMessage,#pkGauge,#pkPaper,#pkResult')
          const bounds = []
          for (let b of nodes) {
            if (!b.getClientRects().length) continue
            const tag = b.id || b.className || b.innerText
            const r = b.getBoundingClientRect()
            if (r.x < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5)
              outside.push('offscreen ' + tag)
            if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1)
              outside.push('content ' + tag)
            if (b.tagName === 'BUTTON') {
              if (!b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
                outside.push('blocked ' + tag)
              if (r.width < 15 || r.height < 24) outside.push('tiny ' + tag)
            }
            for (let [name, t] of bounds) {
              const w = Math.min(t.right, r.right) - Math.max(t.x, r.x)
              const h = Math.min(t.bottom, r.bottom) - Math.max(t.y, r.y)
              if (w > 1 && h > 1) outside.push('overlap ' + name + ' ' + tag)
            }
            bounds.push([tag, r])
            tested++
          }
        }
        const q = window.live
        q.display()
        if (q.throwing) {
          const c = q.throwing
          c.points = 16
          c.cards.slot(c.star, false).best = c.star ? 16 : 13
          q.display()
          measure()
          c.begin('touch')
          q.step(0.23)
          q.display()
          measure()
          c.cancel()
          if (!window.savedDrawn || window.savedDrawn !== q) {
            c.done = true
            q.display()
            window.savedDrawn = q
          } else {
            document.getElementById('pkWon').hidden = false
            root.classList.add('pk-end')
            for (let id of ['Gauge', 'Assist', 'Toss']) document.getElementById('pk' + id).hidden = true
            document.getElementById('pkMessage').textContent = ''
          }
          measure()
          c.done = false
          document.getElementById('pkWon').hidden = true
          root.classList.remove('pk-end')
          q.display()
          c.reset()
        }
        measure()
        q.press('KeyR')
        measure()
        q.press('Digit3')
        q.display()
        if (q.throwing) {
          const c = q.throwing
          c.points = 16
          c.cards.slot(c.star, false).best = c.star ? 16 : 13
          q.display()
          measure()
          c.begin('touch')
          q.step(0.23)
          q.display()
          measure()
          c.cancel()
          if (!window.savedDrawn || window.savedDrawn !== q) {
            c.done = true
            q.display()
            window.savedDrawn = q
          } else {
            document.getElementById('pkWon').hidden = false
            root.classList.add('pk-end')
            for (let id of ['Gauge', 'Assist', 'Toss']) document.getElementById('pk' + id).hidden = true
            document.getElementById('pkMessage').textContent = ''
          }
          measure()
          c.done = false
          document.getElementById('pkWon').hidden = true
          root.classList.remove('pk-end')
          q.display()
          c.reset()
        }
        measure()
        q.press('KeyR')
        q.press('KeyC')
        measure()
        q.press('KeyV')
        q.press('KeyH')
        measure()
        q.press('KeyH')
        q.press('KeyV')
        q.press('KeyV')
        q.press('KeyV')
        return { issues: [...new Set(outside)], tested }
      })
      const row = { venue: i, width, height, ...info }
      rows.push(row)
      if (info.issues.length) errors.push(row)
      if (extra.includes('--shots') && [320, 390, 440, 667, 844, 660, 1024, 1200, 1366].includes(width))
        await page.screenshot({ path: out + '/' + i + '-' + width + 'x' + height + '.jpg', quality: 94 })
    }
    await page.evaluate(() => window.live.stop())
  }
  writeFileSync(out + '/viewport.json', JSON.stringify({ rows, errors }, null, 2))
  console.log(
    rows.length,
    'viewports and shows,',
    rows.reduce((n, e) => n + e.tested, 0),
    'elements,',
    errors.length,
    'failures',
  )
  if (errors.length) console.log(errors.slice(0, 10))
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
