// One walk using the same analogue stick, look deltas, torch and
// physical step as interactive play. No position edits after landing.
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {recorder} from './negative.js'
import {shoreline} from '../../src/works/bounds.js'

async function openWalk(page,plan,rate,list,scale,dry){
 return page.evaluate(({plan,rate,list,origin,scale,dry})=>{
   const c=check,{p,analog,settings,keys,renderer,frame,look,move,U,camera}=c
   const cv=renderer.domElement,gl=renderer.getContext()
   const {x:ox,z:oz,y:oy}=origin
   const start=plan.start,dt=1/rate
   const stride=[],actions=[]
   const uniforms=c.scene.userData.pumphouse.all[0].userData.complete.uniforms
   const tap=code=>{
     for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))
   }
   const requests=new Map(plan.use?.map(([t,label,id])=>[Math.round(t*rate),[label,id]]))
   let n=0,length=0,maxError=0,speed=0,maxStep=0
   const [x,z,,,yaw,pitch]=list[0]
   keys.clear()
   const neutral=()=>{
     keys.clear()
     Object.assign(analog,{active:false,moveX:0,moveY:0,turn:0,tilt:0,boost:false,jump:false,climb:0})
   }
   neutral()
   c.stand({slug:'crossing',at:[ox+x,oz+z],yaw,pitch,hour:plan.hour,time:start,weather:plan.weather})
   Object.assign(settings,{scale,fov:plan.fov,lamp:false,cycle:0})
   const contacts=[]
   let previousContact=p.contactStep?.serial
   const beginning=[p.x,p.y,p.z,p.mode]
   const epoch=performance.now()
   function advance(k){
     if(k<n||k>list.length-1)throw Error('Invalid simulation step '+k)
     for(;n<k;n++){
       const u=n/rate
       p.now=start+u
       const [ax,az,dx,dz]=list[n]
       const [,,,,yaw,pitch]=list[n+1]
       look((yaw-p.yaw)*p.zoom/.003,(p.pitch-pitch)*p.zoom/.003)
       if(requests.has(n)){
         const [label,id]=requests.get(n)
         c.nearby()
         const shown=document.getElementById('verb').textContent
         if(label!==shown)throw Error('Tried '+label+' at '+u+' but saw '+JSON.stringify(shown))
         if(!dry)tap('KeyE')
         if(!dry&&plan.grab&&!p.valveHand)throw Error('Did not reach the crank')
         const when=dry?p.now:(p.valveHand?.at??p.now)
         actions.push([when,label,id,p.x-ox,p.z-oz,p.yaw,p.pitch])
       }
       const px=p.x,pz=p.z
       const vx=dx+4.47*(ax+ox-px),vz=dz+4.47*(az+oz-pz)
       const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw)
       const f=sin*vx-cos*vz,s=cos*vx+sin*vz
       const boost=Math.hypot(f>=0?f:f/.753,s/.847)>2.889
       const forward=boost?7.625:2.906
       const a=f>=0?f/forward:f/(forward*(boost?.488:.753))
       const b=s/(forward*(boost?.627:.847))
       const q=1/Math.max(1,Math.hypot(a,b))
       analog.active=true;analog.boost=boost
       analog.moveX=b*q;analog.moveY=-a*q
       move(dt)
       const foot=p.contactStep
       if(foot&&foot.serial!==previousContact){
         contacts.push({...foot,inside:!!p.sheltered})
         previousContact=foot.serial
       }
       const dist=Math.hypot(p.x-px,p.z-pz)
       const error=Math.hypot(ox+list[n+1][0]-p.x,oz+list[n+1][1]-p.z)
       const h=p.hiker
       if(p.mode!=='walk'||!Number.isFinite(dist)||p.wet)throw Error('Left the path at '+u)
       length+=dist
       maxStep=Math.max(maxStep,dist)
       speed=Math.max(speed,dist/dt)
       maxError=Math.max(maxError,error)
       stride.push([p.x-ox,p.z-oz,p.y-oy,p.bob,p.yaw,p.pitch,h?.gait,h?.speed,error,!!p.sheltered])
     }
     neutral()
     const t=k/rate
     p.now=start+t
     const lamp=t>=plan.light[0]&&t<plan.light[1]
     if(settings.lamp!==lamp)tap('KeyF')
     if(settings.lamp!==lamp)throw Error('Torch did not respond')
   }
   function capture(k,png){
     advance(k)
     const start=performance.now()
     frame(epoch+k*dt*1000,undefined,p.now)
     const submitted=performance.now()
     const pixel=new Uint8Array(4)
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
     const complete=performance.now()
     if(gl.getError()||gl.isContextLost()||p.mode!=='walk')throw Error('Invalid field at '+k)
     const faults=renderer.info.programs.filter(p=>p.diagnostics&&!p.diagnostics.runnable)
     if(faults.length)throw Error('Bad program in frame '+k)
     const image=cv.toDataURL(png?'image/png':'image/jpeg',.975).split(',')[1]
     const local=U.eye.value
     const film=c.lens?.uniforms
     const shutter=film?.shutterTime?.value||0
     const temporal=film?.historyWeight?.value||0
     const native=!!film?.nativeExposure?.value
     const id=actions.at(-1)?.[2]??1
     const rack=['wheelClosure','steamCut','governorLoss','streamCut'].map(name=>uniforms[name].value[id])
     if(actions.length&&p.now-actions.at(-1)[0]>1.1&&rack[0]<.98)throw Error('Spindle did not close')
     return {k,t:k/rate,shutter,temporal,native,fov:camera.fov,rack,grip:U.fieldGear.value.y,clock:p.now,eye:[local.x-ox,local.y-oy,local.z-oz],yaw:p.yaw,pitch:p.pitch,
       error:stride.at(-1)?.[8]||0,metres:length,cam:camera.matrixWorld.elements,
       lamp:settings.lamp,width:cv.width,height:cv.height,fast:U.fast.value,
       calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
       cpu:Math.round(submitted-start),ms:Math.round(complete-start),image}
   }
   function finish(last){
     if(last)advance(list.length-1)
     neutral()
     return {stride,contacts,summary:{rate,actions,contacts:contacts.length,count:n,length,maxError,speed,maxStep,beginning,end:[p.x,p.y,p.z,p.mode]}}
   }
   window.__valleyWalk={capture,finish}
   return beginning
 },{plan,rate,list,origin:shoreline,scale,dry})
}
export async function audit(page,o={}){
 // Resolve the plan for every audit, including camera-only revisions.
 const script=await import('./take.js?take='+Date.now())
 const plan={...(script[o.plan||'crossing']),...o.change}
 const out=o.out||'single'
 assert(/^[\w-]+$/.test(out)&&plan.path)
 const dir='qa/works/tmp/'+out
 mkdirSync(dir,{recursive:true})
 const rate=120,scale=o.scale||1,fps=o.fps||30
 assert.equal(rate%fps,0)
 const list=script.instructions(plan,rate)
 const location=await openWalk(page,plan,rate,list,scale,!!o.dry)
 return collect(page,o,{plan,rate,scale,fps,location,dir})
}

export async function collect(page,o,{plan,rate,scale,fps,location,dir}){
 const from=+(o.from||0),to=o.to??plan.seconds
 assert.equal(rate%fps,0)
 assert.equal(location[3],'walk')
 const results=[]
 const steps=o.dry?[]:o.times?o.times.map(t=>Math.round(t*rate)):
    Array.from({length:Math.round((to-from)*fps)},(_,k)=>Math.round(from*rate)+k*rate/fps)
 const png=!!(o.lossless||o.stream)
 const media=o.stream?recorder(dir,fps,o):null
 const samples=o.contacts??2
 const report=(name,body)=>{
   const path=dir+'/'+name+'.json'
   writeFileSync(path+'.partial',JSON.stringify(body))
   renameSync(path+'.partial',path)
 }
 report('take',{plan,rate,scale,fps,steps,location})
 try{
   for(const step of steps){
     const at=performance.now()
     const {image,...rec}=await page.evaluate(([n,png])=>window.__valleyWalk.capture(n,png),[step,png])
     const data=Buffer.from(image,'base64')
     const tag='f'+String(step).padStart(5,'0')
     const path=dir+'/'+tag+(png?'.png':'.jpg')
     if(!media||samples&&results.length%Math.max(1,Math.round(fps/samples))===0){
       writeFileSync(path+'.partial',data)
       renameSync(path+'.partial',path)
     }
     if(media&&await media.append(data,tag,rec))report('parts',media.parts)
     rec.duration=Math.round(performance.now()-at)
     rec.name=tag
     rec.sha=createHash('sha256').update(data).digest('hex')
     results.push(rec)
     report('frames',results)
   }
   if(media&&await media.end())report('parts',media.parts)
   const result=await page.evaluate(()=>window.__valleyWalk.finish(true))
   result.summary.frames=results.length
   report('walk',result)
   if(o.maxError)assert(result.summary.maxError<o.maxError)
   return {summary:result.summary,frames:results}
 }finally{
    await media?.end(true)
    await page.evaluate(()=>{delete window.__valleyWalk})
 }
}
