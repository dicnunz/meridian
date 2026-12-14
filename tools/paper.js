// Exercise every card against short and narrow viewports without also
// repeating the 3D boot for each size. mail.js handles the full journey.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'

const out = process.argv[2] || 'qa/paper'
fs.mkdirSync(out, { recursive: true })
const { outputFiles } = await build({
  bundle: true,
  write: false,
  minify: true,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import {correspondence} from './src/postcards.js'
 const fixture=[]
 for(let [i,name] of [[10,'Cassini Hall'],[31,'Alder Trail'],[28,'Grove Market'],[30,'Aurora Air Dock'],[32,'South Terminal']]){
  fixture[i]={x:0,z:-25180,name}
 }
 const pages=correspondence(fixture,()=>{})
 document.getElementById('letters').hidden=false
 document.getElementById('menu').showModal()
 pages()
 `,
  },
})
const read = (f) => fs.readFileSync('src/' + f, 'utf8')
const src = read('index.html')
const ui = src.slice(0, src.indexOf('</head>')).replace('/*POSTCARD*/', () => read('postcard.css'))
const mailData = Array.from(
  { length: 5 },
  (_, i) =>
    'data:image/jpeg;base64,' + fs.readFileSync('assets/postcards/' + i + '.jpg').toString('base64'),
)
const html =
  ui +
  '</head><body><dialog id="menu">' +
  read('letters.html') +
  '</dialog><script>const mailData=' +
  JSON.stringify(mailData) +
  ';' +
  outputFiles[0].text +
  '</script></body></html>'
const browser = await chromium.launch(launchOptions())
const issues = [],
  short = []
try {
  const page = await browser.newPage({
    viewport: { width: 991, height: 621 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => {
    issues.push(String(e))
    console.error(e)
  })
  await page.setContent(html)
  const sizes = [
    [390, 844],
    [844, 390],
    [720, 480],
    [320, 568],
    [360, 740],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [653, 331],
    [1180, 458],
    [620, 534],
    [568, 320],
    [331, 624],
    [551, 394],
    [375, 541],
    [499, 332],
    [480, 320],
    [320, 444],
    [1560, 320],
    [1920, 403],
    [412, 915],
    [300, 409],
    [640, 360],
    [375, 667],
    [320, 480],
    [384, 570],
    [410, 580],
    [430, 640],
    [320, 585],
    [320, 605],
    [468, 654],
    [490, 658],
    [580, 662],
    [473, 320],
    [472, 340],
    [470, 572],
    [620, 571],
    [621, 571],
    [621, 399],
    [621, 320],
    [945, 533],
    [1280, 571],
    [561, 611],
    [821, 585],
    [734, 592],
    [790, 614],
  ]
  let count = 0
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const result = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id),
        out = []
      const menu = $('menu')
      for (let i = 0; i < 5; i++) {
        const image = $('cardScene')
        await image.decode()
        const problems = []
        for (const id of [
          'postPin',
          'postVisit',
          'postPrev',
          'postNext',
          'postLocation',
          'postMessage',
          'postAuthor',
        ]) {
          const el = $(id)
          if (el.scrollWidth - el.clientWidth > 1 || el.clientHeight === 0) problems.push(id + ' overflow')
        }
        const e = $('letterPage').getBoundingClientRect()
        for (const id of ['postLocation', 'cardScene', 'postMessage', 'postAuthor']) {
          const q = $(id).getBoundingClientRect()
          if (q.left < e.left || q.top < e.top || q.right > e.right || q.bottom > e.bottom + 1)
            problems.push(id + ' cut')
        }
        if (image.height < 40 || image.width < 88) problems.push('small print')
        out.push({
          w: menu.scrollWidth - menu.clientWidth,
          h: menu.scrollHeight - menu.clientHeight,
          problems,
        })
        $('postNext').click()
      }
      return out
    })
    let high = 0
    for (let i = 0; i < result.length; i++) {
      const q = result[i]
      count++
      if (q.w > 1 || q.problems.length) issues.push({ width, height, i, ...q })
      high = Math.max(high, q.h)
    }
    if (high > 1) short.push([width, height, high])
    if (high > 1 || width * height < 188000 || width === 390 || width === 621)
      await page.screenshot({ path: out + '/' + width + 'x' + height + '.jpg', quality: 90 })
  }
  console.log(JSON.stringify({ count, short, issues: issues.length, examples: issues.slice(0, 8) }))
  assert.equal(issues.length, 0)
} finally {
  await browser.close()
}
