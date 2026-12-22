import {launch} from './browser.js'
import {expose} from './frame.js'
import {installMeter,collecting,tally} from './meter.js'
import {views} from './angles.js'
import {walkTest} from './foot.js'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [out='qa/speed',width='768',list='plant-aisle,plant-office,plant-balcony',query='still&look=intake',scales='.5,1',sync='no']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const app=await launch({query,width:+width,height:Math.floor(+width*9/16),instrument:true})
const {page}=app
const report={query,hash:app.hash,errors:app.errors,warnings:app.warnings,stats:[]}
const store=()=>writeFileSync(out+'/report.json',JSON.stringify(report,null,1))
try{
 report.load=await app.ready()
 report.boot=await page.evaluate(()=>window.__qaBoot)
 console.log('stages',report.boot.events)
 store()
 if(process.env.WALK){
   const result=await walkTest(page,process.env.WALK==='quick')
   report.walk=result
   store()
 }
 await installMeter(page)
 for(const name of list.split(',').filter(Boolean)){
   const v=views.find(o=>o.slug===name)
   assert(v)
   for(const s of scales.split(',')){
      for(let k=0;k<2;k++){
       await collecting(page,true,sync==='sync')
       const view={...v,time:v.time+.13*k}
       const row=await expose(page,view,+s,1)
       const passes=await collecting(page,false)
       const totals=tally(passes)
       const {image,...details}=row
       const title=name+'-'+s+'-'+k
       writeFileSync(out+'/'+title+'.jpg',Buffer.from(image,'base64'))
       writeFileSync(out+'/'+title+'.json',JSON.stringify(passes))
       report.stats.push({title,details,totals})
       store()
       console.log(title,totals.calls,totals.tris,details.timings.at(-1),details.percentile)
       assert(!details.error&&!details.lost&&!details.errorsInShader)
      }
   }
 }
 if(report.walk)assert.equal(report.walk.filter(x=>!x.ok).length,0)
} finally{await app.finish();store()}
