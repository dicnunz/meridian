import {free} from './health.mjs'
import {views} from '../../tools/valley/angles.js'
import {locations} from '../../lookouts/locations.js'
import {expose} from '../../tools/valley/frame.js'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const clock=()=>new Date().toISOString().slice(11,19)
const q='studio/press-shots',tmp='qa/works/tmp/press-shots'
const library=Object.fromEntries([...locations,...views].map(v=>[v.slug,v]))
export function build(entry,defaults){
 let a=typeof entry==='string'?{id:entry,base:entry}:entry
 let model=a.base&&library[a.base]
 if(a.base)assert.ok(model,a.base)
 let v={time:21.5,hour:16.115,weather:0,...model,...defaults,...a}
 if(v.from){
  const [x,y,z]=v.from
  const [toX,toY,toZ]=v.to
  let offset=v.offset||[0,0,0]
  v.at=[x+offset[0],z+offset[2],.25];v.y=y+offset[1]
  v.yaw=Math.atan2(toX-x,z-toZ);v.pitch=Math.atan2(toY-y,Math.hypot(toX-x,toZ-z))
 }
 if(v.shift&&v.at){v.at=[v.at[0]+v.shift[0],v.at[1]+v.shift[2],v.at[2]||0]; if(v.shift[1])v.y=(v.y||0)+v.shift[1]}
 if(v.pan)v.yaw+=v.pan
 if(v.tilt)v.pitch+=v.tilt
 v.fov=v.fov??(v.angle?Math.atan(Math.tan(v.angle*Math.PI/360)*9/16)*360/Math.PI:58)
 v.slug=v.id
 assert.ok(/^[\w-]+$/.test(v.slug))
 assert.ok(v.at||v.pin||v.seat,'missing camera')
 return v
}
export async function shoot(app,input){
 const {page,hash}=app
 const job=input.startsWith('{')?JSON.parse(input):JSON.parse(readFileSync(q+'/plan/'+input+'.json','utf8'))
 const {batch,items,defaults={},passes=2,width=848,lossless=false}=job
 if(job.run){
  const {run}=await import('./'+job.run+'.mjs?time='+Date.now())
  return await run(app,job)
 }
 if(job.list){console.log(await page.evaluate(()=>check.places.map((p,i)=>[i+1,p.name,p.x,p.z,p.yaw,p.pitch])));return}
 const dir=tmp+'/'+batch,logs=q+'/receipts/'+batch
 mkdirSync(dir,{recursive:true});mkdirSync(logs,{recursive:true})
 const height=Math.round(width*9/16)
 if(page.viewportSize().width!==width)await page.setViewportSize({width,height})
 for (const item of items){
   const v=build(item,defaults)
   const file=dir+'/'+v.slug+(lossless?'.png':'.jpg')
   if(existsSync(file)&&!job.replace)continue
   if(existsSync(q+'/plan/hold')){console.log('stopped',clock());break}
   await free(page,675)
   const now=Date.now()
   const {image,...report}=await expose(page,v,1,v.passes||passes,lossless)
   const data=Buffer.from(image,'base64')
   assert.equal(report.w,width);assert.equal(report.h,height)
   assert(!report.error&&!report.lost&&!report.errorsInShader)
   const log={source:hash,capture:new Date().toISOString(),v,report,sha256:createHash('sha256').update(data).digest('hex')}
   writeFileSync(file,data); writeFileSync(logs+'/'+v.slug+'.json',JSON.stringify(log))
   console.log(clock(),v.slug,((Date.now()-now)*.001).toFixed(1),report.percentile.join(),report.mode,report.triangles,data.length)
 }
}
