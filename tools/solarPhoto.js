import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { launchOptions } from './chromium.js'
const [root = 'qa/plates', size = '640', ...photos] = process.argv.slice(2)
const h = Number(size),
  w = Math.round(h * 1.5)
mkdirSync(root, { recursive: true })
const files = ['lunation.jpg', 'heliograph.webp', 'milkyway.jpg', 'annulus.png']
const assets = Object.fromEntries(
  files.map((n) => [
    n.split('.')[0],
    'data:image/' +
      (n.endsWith('.jpg') ? 'jpeg' : n.split('.')[1]) +
      ';base64,' +
      readFileSync('assets/' + n).toString('base64'),
  ]),
)
const code = (
  await build({
    stdin: {
      contents: `
import { observatoryLens } from './objective.js'
import { plate, entries } from './plateSurvey.js'
import * as T from 'three'
window.start=async (assets)=>{
 const U={},renderer=new T.WebGLRenderer({alpha:false,antialias:false})
 await Promise.all(Object.entries(assets).map(async ([name,src])=>{
  const value=await new T.TextureLoader().loadAsync(src)
  value.wrapS=value.wrapT=T.RepeatWrapping
  value.anisotropy=name==='annulus'?1:4
  U[name]={value}
 }))
 const lens=observatoryLens()
 lens.set(renderer,U)
 window.write=({id,w,h,opts})=>{
   const s={...plate(id,true),...opts}
   const result=lens.print(s,w,h)
   return result.toDataURL('image/jpeg',.957)
 }
}
`,
      resolveDir: process.cwd() + '/src/borough/gardens',
    },
    write: false,
    bundle: true,
    minify: true,
  })
).outputFiles[0].text
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('Shader Error')) errors.push(m.text())
  })
  await page.addScriptTag({ content: code })
  await page.evaluate((assets) => window.start(assets), assets)
  const shots = [
    ['mercury', 0],
    ['venus', 1],
    ['earth', 2],
    ['mars', 3],
    ['jupiter', 4],
    ['saturn', 5],
    ['uranus', 6],
    ['neptune', 7],
    ['sun', 8],
    ['eclipse', 2, { special: true, transit: 0.59, phase: 22 }],
    ['io', 4, { special: true, transit: 0.51, phase: 13 }],
    ['triton', 7, { phase: 124 }],
    ['radar', 1, { special: true }],
    ['knife', 5, { angle: 3 }],
    ['polar', 5, { angle: -47 }],
    ['harvest', 2, { phase: 106, spin: 0.213, angle: 3 }],
    ['winter', 3, { angle: -53 }],
    ['magnify', 4, { zoom: 2.39, x: 0.11, y: -0.18, spin: 0.012 }],
    ['crescent', 2, { phase: 141, spin: 0.716 }],
    ['ocean', 2, { phase: 43, spin: 0.428 }],
    ['sunside', 5, { phase: 132, angle: -29, zoom: 2.136 }],
    ['rings', 5, { angle: 48, phase: 8 }],
    ['salt', 2, { phase: 59, spin: 0.741, zoom: 1.951, x: -0.35, y: 0.07 }],
  ]
  for (let [name, id, opts] of shots) {
    if (photos.length && !photos.includes(name)) continue
    const t = Date.now()
    const data = await page.evaluate((inp) => window.write(inp), { id, w, h, opts })
    if (errors.length) console.error(errors.join('\n').slice(0, 1886))
    assert(errors.length === 0)
    writeFileSync(root + '/' + name + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
    console.log(name, Date.now() - t)
  }
} finally {
  await browser.close()
}
