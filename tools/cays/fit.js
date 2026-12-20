import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const [, out = 'qa/marineSizes', ...extra] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const css = [
  ...['pastime', 'regatta', 'relay', 'shootout', 'warwick', 'set', 'botanical'].map(
    (k) => 'borough/gardens/' + k + '.css',
  ),
  'hounds/play.css',
  'nocturne/organ.css',
  'peach/ribbons.css',
  'peach/targets.css',
  'cays/marine.css',
  'cays/timetable.css',
  'cays/flowerShop.css',
]
  .map((file) => readFileSync('src/' + file, 'utf8'))
  .join('\n')
const source = readFileSync('src/index.html', 'utf8').replace('/*PASTIME*/', () => css)
const browser = await chromium.launch(launchOptions())
const script = await build({
  stdin: {
    contents: `
import {flowerShop} from './src/cays/flowerShop.js'
import {journal,stands,initial} from './src/cays/floristry.js'
import {openFerry} from './src/cays/ferryman.js'
import {lines} from './src/cays/piers.js'
import { openWatch } from './src/cays/visitor.js'
import { controls } from './src/borough/gardens/pastimes.js'
const $=id=>document.getElementById(id)
window.openShow=(id)=>{
 const root=$('pastime')
 root.hidden=false
 $('hud').hidden=false
 document.body.classList.add('inPastime')
 if(id>=3){journal.gifts[1]=initial(4);journal.parcel=5}
 const unit=id===3?stands().tables[2]:stands().lawns[1],p={now:0}
 const q=(id>=3?flowerShop:id===0?openWatch:openFerry)({spot:{index:id,name:'Watch Light',port:lines[+(id===2)].stops[0],site:unit},p,settings:{hour:19.88},input:controls(root),root,$,
 text:(id,word)=>$(id).textContent=word,savePrint:()=>1,leave:()=>q.stop(),reduced:false})
 window.live=p.pastime=q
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
  for (let i of extra.includes('--flowers') ? [3, 4] : [0, 1, 2, 3, 4]) {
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
          const nodes = root.querySelectorAll(
            'button,.pk-seal,#pkMessage,#wlScope div,.pk-position,#fcWalk,#fpTitle,#fpKind,#fpTip,#fpLetter,#fpTurn section,#fpCall,#fpNeeds span,#fpReply,#fpStatus',
          )
          const bounds = []
          for (let b of nodes) {
            if (!b.getClientRects().length || getComputedStyle(b).visibility === 'hidden') continue
            if (b.closest('#fpMail')) b.scrollIntoView({ block: 'nearest' })
            if (b.closest('#fcTimetable')) b.scrollIntoView({ block: 'nearest' })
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
            if (b.closest('#fcTimetable')) {
              tested++
              continue
            }
            if (b.closest('#fpMail')) {
              // In a short window the note scrolls between individual targets.
              // Compare in document coordinates so those scroll offsets cancel out.
              r.y += b.closest('#fpMail').scrollTop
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

        if (q.petal) {
          measure()
          if (q.petal.counter) {
            for (let k of [
              'KeyE',
              'KeyV',
              'KeyC',
              'Digit8',
              'BracketRight',
              'KeyH',
              'KeyH',
              'KeyG',
              'KeyQ',
              'KeyE',
              'KeyR',
              'KeyG',
            ]) {
              q.press(k)
              q.step(0.2)
              q.display()
              measure()
            }
          }
          return { issues: [...new Set(outside)], tested }
        }
        const c = q.sea
        c.hidden = false
        function state(k) {
          q.press(k)
          c.elapsed += 3.1
          q.display()
          measure()
        }
        if (q.kind === 'ferry') {
          if (c.table) q.press('KeyG')
          if (c.id) {
            c.to(c.line.stops[2])
            c.seek(c.timecode + 12)
            c.auto = true
            state('Digit1')
          }
          state('Digit3')
          state('Space')
          state('KeyQ')
          state('KeyE')
          state('Digit5')
          state('Digit6')
          state('KeyH')
          state('KeyH')
          state('KeyG')
          const note = document.getElementById('seaStopCall'),
            area = document.getElementById('fcPorts')
          if (!note || note.getBoundingClientRect().bottom > area.getBoundingClientRect().top)
            outside.push('sailing status overlaps a landing')
          const hit = (i, j = -1) =>
            q.padMenu(
              (n) => n === i,
              (n) => n === j,
              0,
              0,
            )
          const next = document.activeElement
          if (!c.table || !hit(-1, 13) || next === document.activeElement)
            outside.push('pad did not advance')
          hit(1)
          if (c.table) outside.push('pad did not cancel')
          hit(9)
          hit(5)
          const k = document.activeElement.id.match(/[0-9]+/)[0]
          hit(3)
          if (c.table || c.auto || c.boat.port.index !== +k)
            outside.push('did not skip to selected landing')
          hit(9)
          const id = c.id
          hit(2)
          if (c.id === id || c.table || !c.hasChange) outside.push('pad transfer')
          hit(9)
          hit(2)
          state('Digit3')
          return { issues: [...new Set(outside)], tested }
        }
        state('Digit1')
        state('Space')
        state('KeyR')
        state('KeyE')
        state('Digit3')
        state('Digit4')
        state('Digit5')
        state('KeyH')
        state('KeyH')
        state('Digit2')
        for (let j = 0; j < 6; j++) state('KeyE')
        q.press('KeyV')
        q.press('KeyC')
        measure()
        q.press('Digit2')
        return { issues: [...new Set(outside)], tested }
      })
      const row = { venue: i, width, height, ...info }
      rows.push(row)
      if (info.issues.length) errors.push(row)
      if (extra.includes('--shots') && [320, 390, 440, 667, 844, 660, 1024, 1200, 1366].includes(width))
        await page.screenshot({ path: out + '/' + i + '-' + width + 'x' + height + '.jpg', quality: 94 })
    }
    if (i && i !== 4)
      for (let [width, height] of [
        [1360, 774],
        [390, 844],
        [568, 320],
        [320, 480],
      ]) {
        await page.setViewportSize({ width, height })
        await page.evaluate(() => window.live.press('KeyG'))
        await page.screenshot({ path: out + '/list' + i + '-' + width + '.jpg', quality: 93 })
        await page.evaluate(() => window.live.press('KeyG'))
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
