import {free} from './health.mjs'
import {build} from './shootViews.mjs'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {fieldAngle, focalLength} from '../../src/photography.js'
const clock=()=>new Date().toISOString().slice(11,19)
const q='studio/press-shots',tmp='qa/works/tmp/press-shots'
async function record({v,opt,passes,loud,width,height,samples}){
 const {stand,p,settings:s,mode,frame,renderer:r,camera,lens,U}=check
 const cv=r.domElement,gl=r.getContext()
 const plate=lens.still
 camera.clearViewOffset()
 check.keys.clear()
 stand(v)
 p.footView=!!v.foot
 if(v.cab||v.chase) {
  if(v.model!=null)p.model=v.model; if(v.paint!=null)p.paint=v.paint
  mode('drive')
  p.driveCam=v.chase?3:0
  if(v.look)p.yaw=p.heading+v.look
  if(v.tiltDrive!==undefined)p.pitch=v.tiltDrive
 }
 if(v.sail){
  const {x,z,yaw=0,pan=0,pitch=-.2,view=false,speed=0}=v.sail
  check.visit({x,z,yaw,pitch,boat:true})
  p.boat.view=view;p.yaw=p.heading+pan;p.pitch=pitch;p.v=speed
  if(speed>0)p.boat.throttle=Math.min(1,speed/24)
  if(v.sail.hold!==undefined){for(let j=0;j<v.sail.hold;j++){p.now+=1/60;check.move(1/60)}}
 }
 Object.assign(s,{scale:1,cycle:0,fov:v.fov,lamp:false,front:false})
 if(v.pose)Object.assign(p,v.pose)
 if(v.settings)Object.assign(s,v.settings)
 if(v.steps){
   const dt=1/60
   p.now=v.time-v.steps*dt
   check.keys.add('KeyW')
   if(v.run)check.keys.add('ShiftLeft')
   for(let n=0;n<v.steps;n++)check.move(dt)
   check.keys.clear()
   if(v.turn)p.yaw+=v.turn
 }
 const timings=[]
 let measures,fetchTime,profileDepth,first
 const buffer=new Uint8Array(4)
 const offsets=samples===1?[[0,0]]:samples===4?[[-.125,-.375],[.375,-.125],[-.375,.125],[.125,.375]]:samples===8?[[.0625,-.1875],[-.0625,.1875],[.3125,.0625],[-.1875,-.3125],[-.3125,.3125],[-.4375,-.0625],[.1875,.4375],[.4375,-.4375]]:Array.from({length:samples},(_,i)=>[((i*7)%samples+.5)/samples-.5,(i+.5)/samples-.5])
 const sum=samples>1?new Uint32Array(width*height*3):null
 const raw=samples>1?new Uint8Array(width*height*4):null
 const start=performance.now()
 let target
 try{
   plate.active=true
   plate.cockpit(p.mode==='drive'&&p.driveCam===0)
   function expose(at=v.time){
     const a=performance.now()
     frame(a,undefined,at)
     const cpu=performance.now()-a
     if(cv.width!==width||cv.height!==height)throw Error('size '+cv.width+' x '+cv.height)
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
     timings.push([Math.round(cpu*100)/100,Math.round((performance.now()-a)*100)/100])
   }
   if(v.flash)expose(v.time-3.28-v.flash)
   for(let k=1;k<passes;k++){
    expose()
    await new Promise(res=>requestAnimationFrame(res))
   }
   for (const [a,b] of offsets){
    if(samples>1)camera.setViewOffset(width,height,a,b,width,height)
    expose()
    if(measures===undefined){
     measures=[plate.read(.5,.5)]
     if(v.meter)for(const [x,y] of v.meter)measures.push(plate.read(x,y))
     if(v.tap)opt.focus=plate.read(v.tap[0],v.tap[1])
     if(!opt.focus)opt.focus=measures[0]
     first=U.eye.value.toArray()
    }
    plate.develop(opt,true)
    if(samples>1){
     gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,raw)
     if(gl.isContextLost())throw Error('context lost')
     for(let i=0,m=0;i<raw.length;i+=4){
       const r=raw[i],g=raw[i+1],b=raw[i+2]
       sum[m++]+=r*r;sum[m++]+=g*g;sum[m++]+=b*b
     }
    }
   }
   if(samples>1){
    // Accumulate the sample grid at the original frame resolution.
    // Use the same quadratic transfer as Meridian's in-game still camera.
    target=document.createElement('canvas');target.width=width;target.height=height
    const ctx=target.getContext('2d',{alpha:false})
    const id=ctx.createImageData(width,height),pix=id.data
    for(let y=0,j=0;y<height;y++){
     let m=(height-y-1)*width*3
     for(let x=0;x<width;x++){
      pix[j++]=Math.sqrt(sum[m++]/samples); pix[j++]=Math.sqrt(sum[m++]/samples); pix[j++]=Math.sqrt(sum[m++]/samples); pix[j++]=255
     }
    }
    ctx.putImageData(id,0,0)
   }else target=cv
   const image=target.toDataURL(loud?'image/png':'image/jpeg',.966).split(',')[1]
   return {name:v.slug,measures,opt,mode:p.mode,pose:[p.x,p.y,p.z,p.yaw,p.pitch,p.now,p.heading],w:cv.width,h:cv.height,timings,samples,
    calls:r.info.render.calls,triangles:r.info.render.triangles,programs:r.info.programs.length,elapsed:performance.now()-start,
    cam:camera.matrixWorld.elements,eye:U.eye.value.toArray(),first,sun:U.sun.value.toArray(),weather:[p.roadWater,p.rainLevel,p.storm],
    errorsInShader:r.info.programs.filter(x=>x.diagnostics&&!x.diagnostics.runnable).length,
    voltage:U.voltage?.value??0,feet:p.footView, error:gl.getError(),lost:gl.isContextLost(),image}
 }finally{
   camera.clearViewOffset()
   plate.active=false
 }
}
export async function run(app,job){
 const {page,hash}=app
 if(existsSync(q+"/plan/endPrimer"))return
 const {batch,items,defaults={},passes=2,width=896,lossless=false,samples=1}=job
 const dir=tmp+'/'+batch, logs=q+'/receipts/'+batch
 mkdirSync(dir,{recursive:true});mkdirSync(logs,{recursive:true})
 const height=Math.round(width*9/16)
 if(page.viewportSize().width!==width)await page.setViewportSize({width,height})
 for(const item of items){
   const raw=typeof item==='string'?{id:item,base:item}:item
   let v
   if(raw.use){
     const ref=JSON.parse(readFileSync(q+'/receipts/'+raw.use+'.json','utf8'))
     const {id,use,...props}=raw
     v={...ref.v,id:id||ref.v.slug,slug:id||ref.v.slug,...defaults,...props}
     if(props.fov)delete v.mm
     if(props.pan)v.yaw+=props.pan
     if(props.tilt)v.pitch+=props.tilt
     if(props.shift&&v.at){
      v.at=[v.at[0]+props.shift[0],v.at[1]+props.shift[2],v.at[2]||0]
      if(props.shift[1])v.y=(v.y??ref.report.eye[1])+props.shift[1]
     }
   }else v=build(raw,defaults)
   assert.ok(/^[\w-]+$/.test(v.slug))
   const file=dir+'/'+v.slug+(lossless?'.png':'.jpg')
   if(existsSync(file)&&!job.replace)continue
   if(existsSync(q+'/plan/hold')){console.log('stop',clock());break}
   await free(page,width>2600?1150:616)
   const mm=v.mm??focalLength(v.fov,width/height)
   if(v.mm)v.fov=fieldAngle(mm,width/height)
   const opt={mm,f:v.f??5.6,ev:v.ev??0,wb:v.wb??5500,profile:v.profile??0,focus:v.focus||0,grain:v.grain??0}
   const now=Date.now()
   const {image,...report}=await page.evaluate(record,{v,opt,passes:v.passes??passes,loud:lossless,width,height,samples:v.samples??samples})
   const data=Buffer.from(image,'base64')
   assert.equal(report.w,width);assert.equal(report.h,height)
   assert(!report.error&&!report.lost&&!report.errorsInShader)
   if(lossless){assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(data.readUInt32BE(16),width);assert.equal(data.readUInt32BE(20),height)}
   const log={source:hash,capture:new Date().toISOString(),v,report,sha256:createHash('sha256').update(data).digest('hex')}
   writeFileSync(file,data); writeFileSync(logs+'/'+v.slug+'.json',JSON.stringify(log))
   console.log(clock(),batch,v.slug,((Date.now()-now)*.001).toFixed(1),report.measures.map(n=>+n.toFixed(2)).join(),report.opt.focus.toFixed(2),report.mode,Math.round(data.length/1024))
 }
}
