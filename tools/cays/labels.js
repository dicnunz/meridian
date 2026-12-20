// Chart typography, overlap, inventory and point selection without a
// WebGL context. Reserve the chart's touch controls on the smallest
// fold-out, and check the same projection in the full game in plan.js.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { launchOptions } from '../chromium.js'
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'
const [, out = 'qa/seaLabels', ...extra] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const js = await build({
  format: 'iife',
  bundle: true,
  write: false,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {seaLabels} from './src/cays/waymarks.js'
import {printSea} from './src/cays/seaPaper.js'
import {sheetScale,sheetCentre,sheets,bookOfNames,landingSpots,blocks} from './src/cays/directory.js'
import {pin,harbour} from './src/cays/book.js'
const w=1228,h=1303
const map=document.querySelector('canvas'),ctx=map.getContext('2d')
map.width=w;map.height=h
const disk=(x,y,r,c,e,t=3)=>{
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI)
  if(c){ctx.fillStyle=c;ctx.fill()}
  if(e){ctx.lineWidth=t;ctx.strokeStyle=e;ctx.stroke()}
}
window.plot=({width,sheet,z=sheetScale,near=false,choice=-1,t=0})=>{
 const scale=Math.max(1,Math.min(2.09,586/width))
 const chart=near?pin():sheetCentre
 const px=x=>w/2+(x-chart.x)*w*z/(30000*Math.PI)
 const py=y=>h/2+(y-chart.z)*h*z/100000
 const s=w/width
 const navX=(width<288?172:width<374?176:204)*s,navY=(width<288?33:width<374?36:40)*s
 const offset=(width<374?5:10)*s
 const barH=(width<300?126:width<360?132:152)*s
 const labels=[
  {x:w-navX*.5-offset,y:navY*.5+offset,w:navX,h:navY},
  {x:w-28.5*s,y:h-barH*.5-9*s,w:39*s,h:barH},
  {x:26.5*s,y:38*s,w:35*s,h:58*s},
  {x:142,y:h-59,w:292,h:116},
 ]
 const targets=[]
 const source=sheet==='sights'?bookOfNames().marks:sheet==='ferries'?landingSpots:blocks
 const chosen=choice>=0?source[choice]:pin()
 ctx.fillStyle='#114858';ctx.fillRect(0,0,w,h)
 const time=performance.now()
 printSea(ctx,px,py,z,sheet,{now:t})
 seaLabels({ctx,px,py,zoom:z,sheet,scale,choice:chosen,targets,labels,disk,w,h})
 const duration=performance.now()-time
 ctx.fillStyle='#0d2636dc'
 for(const r of labels.slice(0,4)){
   ctx.beginPath()
   ctx.roundRect(r.x-r.w/2,r.y-r.h/2,r.w,r.h,14)
   ctx.fill()
 }
 const errors=[]
 const ids=[]
 const drops=[]
 let boxes=0
 for(let i=0;i<targets.length;i++){
   const {x,y,rect,q}=targets[i]
   if(x<0||x>w||y<0||y>h)errors.push([q.name,x,y])
   ids.push(q.name)
   if(!rect){drops.push(q.name);continue}
   const [a,b,c,d]=rect
   if(a<0||a+c>w||b<0||b+d>h)errors.push(['placement',q.name,a,b,c,d])
   boxes++
   for(const u of targets.slice(i+1)){
      if(!u.rect)continue
      const [r,s,t,v]=u.rect
      const left=Math.min(a+c,r+t)-Math.max(a,r)
      const top=Math.min(b+d,s+v)-Math.max(b,s)
      if(left>0&&top>0)errors.push(['overlap',q.name,u.q.name,top,left])
   }
 }
 const keys=targets.map(({x,y,rect,q})=>[q.name,Math.round(x),Math.round(y),...(rect||[]).map(n=>Math.round(n))])
 return {duration,width,sheet,boxes,ids,drops,errors,keys}
}
`,
  },
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 1228, height: 1303 } })
  await page.setContent('<style>*{margin:0}canvas{display:block}</style><canvas></canvas>')
  page.on('pageerror', (e) => console.error(e))
  await page.addScriptTag({ content: js.outputFiles[0].text })
  let errors = [],
    tested = 0,
    results = []
  const all = extra.includes('all')
  const series = all
    ? [210, 228, 246, 276, 312, 340, 367, 376, 389, 404, 414, 428, 507, 588, 641, 800, 940]
    : [228, 340, 601]
  for (let width of series)
    for (let sheet of ['sights', 'ferries', 'streets']) {
      const opts = { width, sheet }
      if (sheet === 'streets') Object.assign(opts, { near: true, z: 159 })
      let item = await page.evaluate((o) => plot(o), opts)
      if (sheet !== 'streets' && item.drops.length) errors.push([width, sheet, ...item.drops])
      results.push(item)
      tested += item.boxes
      errors.push(...item.errors)
      console.log(
        sheet,
        width,
        item.boxes + '/' + item.ids.length,
        'ms',
        item.duration.toFixed(2),
        item.drops.slice(0, 4).join(','),
      )
      if (!all || [228, 340, 641].includes(width))
        await page.screenshot({ path: out + '/' + sheet + width + '.jpg', quality: 94 })
      if (all)
        for (let z of [41, 63, 93, 150, 274, 533, 751, 1024]) {
          let next = await page.evaluate((o) => plot(o), { ...opts, near: z > 150, z, t: z * 0.93 })
          tested += next.boxes
          errors.push(...next.errors)
        }
    }
  writeFileSync(out + '/report.json', JSON.stringify({ tested, errors, results }, null, 2))
  console.log(tested, errors.slice(0, 8))
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
