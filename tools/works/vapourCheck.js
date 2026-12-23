import assert from 'node:assert/strict'
import {steamGeometry} from '../../src/works/steam.js'
import fs from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
const code=await build({entryPoints:['tools/works/vapourProbe.js'],bundle:true,write:false,target:'es2020',format:'iife',globalName:'bay'})
const browser=await chromium.launch(launchOptions())
try{
 const page=await browser.newPage()
 page.on('console',s=>{if(s.type()==='error')console.log(s.text().slice(0,1300))})
 await page.route('**/*',route=>route.request().url().endsWith('cumulus.png')?route.fulfill({path:'assets/cumulus.png'}):route.fulfill({contentType:'text/html',body:'OK'}))
 await page.goto('https://works.test/')
 await page.addScriptTag({content:code.outputFiles[0].text})
 const shots=[]
 for(let time of [3.731,37.818])shots.push(['kettleSteam',time])
 for(let name of ['warmDesk','vent','gland','release','aisle','well','beam'])shots.push([name,3.731])
 const survey=[]
 for(let level of [0,1,2]){
   const geo=steamGeometry(level)
   for(let a of Object.values(geo.attributes))if(a.isInstancedBufferAttribute){
      assert(a.count*a.meshPerAttribute>=geo.instanceCount)
      assert.equal(typeof a.normalized,'boolean')
   }
   const items=await page.evaluate(([q,s])=>bay.probe(q,s),[level,shots])
   for(let item of items){
      console.log(level,item.name,item.time,...[item.fragments,item.density,item.local].map(v=>v.toFixed(2)),item.high)
      assert(item.density>0)
   }
   const [hot,cold,tea]=items
   assert(hot.local>cold.local*6&&hot.local>40)
   assert(tea.local>1)
   survey.push(items)
 }
 // Keep the integrated light close when falling back to a cheaper
 // quadrature order. At the coolest point 8-bit rounding dominates.
 for(let seq of survey.slice(1))for(let i=0;i<seq.length;i++){
   if(i===1)continue
   const ratio=seq[i].density/survey[0][i].density
   assert(ratio>.71&&ratio<1.32)
   assert(seq[i].fragments<survey[0][i].fragments)
 }
 fs.mkdirSync('qa/works/tmp',{recursive:true})
 fs.writeFileSync('qa/works/tmp/vapour.json',JSON.stringify(survey,null,2))
}finally{await browser.close()}
