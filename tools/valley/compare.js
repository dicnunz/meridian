import fs from 'node:fs'
import assert from 'node:assert/strict'
import {views} from './angles.js'
import {launch} from './browser.js'
const [out='qa/first',filter='*',w='1024',scale='1',passes='2',query='']=process.argv.slice(2)
const names=filter.split(',')
const list=filter==='*'?views:names.map(key=>views.find(v=>v.slug===key.trim()))
assert(list.length && list.every(Boolean),'Choose locations from angles.js')
const width=+w,height=Math.round(+w*9/16)
fs.mkdirSync(out,{recursive:true})
const run=await launch({width,height,query:'still&look=court'+query})
const {page,hash,errors,warnings}=run
const results={hash,width,height,scale,errors,warnings,images:[]}
function store(){fs.writeFileSync(out+'/report.json',JSON.stringify(results,null,2))}
try{
 results.load=await run.ready()
 results.renderer=await page.evaluate(()=>{
  const gl=check.renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
  return dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
 })
 console.log(results.renderer)
 for(const v of list){
  const t=performance.now()
  const result=await page.evaluate(async({v,scale,passes})=>{
   const {settings:s,stand,p,mode,frame,renderer:r}=window.check
   const cv=r.domElement,gl=r.getContext()
   stand(v)
   if (v.cab||v.chase) {
    mode('drive')
    p.driveCam=v.chase?1:0
   }
   Object.assign(s,{scale,cycle:0,fov:v.fov||60,lamp:false})
   const timings=[]
   for (let k=0;k<+passes;k++){
    const a=performance.now()
    frame(a,undefined,v.time)
    const cpu=performance.now()-a
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    timings.push([Math.round(cpu*100)/100,Math.round((performance.now()-a)*100)/100])
    if(k<+passes-1) await new Promise(res=>requestAnimationFrame(res))
   }
   const canvas=document.createElement('canvas')
   canvas.width=160;canvas.height=90
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   ctx.drawImage(cv,0,0,160,90)
   const buf=ctx.getImageData(0,0,160,90).data, vals=[]
   let total=0,black=0,white=0
   for(let i=0;i<buf.length;i+=4){
    const y=(.2126*buf[i]+.7152*buf[i+1]+.0722*buf[i+2])
    total+=y
    if(y<5)black++
    if(y>250)white++
    vals.push(y)
   }
   vals.sort((a,b)=>a-b)
   const percentile=[.01,.10,.5,.9,.99].map(k=>+vals[Math.floor(k*vals.length)].toFixed(1))
   const image=cv.toDataURL('image/jpeg',.964).slice(23)
   return {name:v.slug,mode:p.mode,pose:[p.x,p.y,p.z,p.yaw,p.pitch,p.now],w:cv.width,h:cv.height,timings,
    calls:r.info.render.calls,triangles:r.info.render.triangles,programs:r.info.programs.length,
    mean:total/vals.length,black:black/vals.length,white:white/vals.length,percentile,
    error:gl.getError(),lost:gl.isContextLost(),image}
  },{v,scale,passes})
  const {image,...row}=result
  row.seconds=(performance.now()-t)*.001
  fs.writeFileSync(out+'/'+v.slug+'.jpg',Buffer.from(image,'base64'))
  results.images.push(row)
  store()
  console.log(row.name,row.mode,row.w,row.h,row.seconds.toFixed(2),row.timings.at(-1),row.percentile)
  assert(!row.error && !row.lost && row.pose.every(Number.isFinite))
  assert(row.percentile[4]-row.percentile[0]>18,'Unexpected blank canvas')
  assert.equal(errors.length,0)
 }
}finally{store();await run.finish()}
