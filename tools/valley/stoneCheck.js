// Draw each view twice uncropped and once more cropped. Read back the
// actual display bytes. Counts include the draw work in the eye pass,
// not the mirror, contact, point or sun maps.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {shoreline} from '../../src/works/bounds.js'
import {views} from '../works/views.js'
import {handle,track} from './take.js'
export async function audit(page,o){
 const path=track(handle.path),aim=track(handle.aim)
 const report=[]
 const dir='qa/works/tmp/'+(o.out||'stoneCheck')
 mkdirSync(dir,{recursive:true})
 for(const t of (o.poses||[0,8.4,10.366,14.5,17.64,20.04,24.1,27.36,'wetOuter','vroom','wetShop'])){
   let x,y,z,a,b,fov=63,hour=16.11
   if(typeof t==='number'){
     ;[x,z]=path(t);[a,b]=aim(t)
     y=1.72
   }else{
     const [from,to,f,h]=views[t]
     ;[x,y,z]=from
     a=Math.atan2(to[0]-x,z-to[2])
     b=Math.atan2(to[1]-y,Math.hypot(to[0]-x,to[2]-z))
     fov=f;hour=h||16.11
   }
   const v={at:[shoreline.x+x,shoreline.z+z],y:shoreline.y+y,yaw:a,pitch:b,hour,fov,time:typeof t==='number'?3.731+t:8.214,weather:0}
   const frames=await page.evaluate(({v,scale})=>{
     const {stand,settings,frame,renderer:r,scene,U}=check
     const cv=r.domElement,gl=r.getContext(),engine=scene.userData.pumphouse
     let ref=null
     stand(v)
     Object.assign(settings,{scale,cycle:0,fov:v.fov,lamp:false})
     const original=engine.walls,hist=U.motionHistory.value
     U.motionHistory.value=false
     function pass(walls,key){
       const st=performance.now()
       engine.walls=walls
       let eye,draws=0,indices=0
       const passes=[]
       const old=r.render
       r.render=function(s,c){
         if(s===scene&&!U.mirroring.value&&!U.casting.value&&c.layers.isEnabled(0)){
           indices=draws=0
           eye=U.eye.value.toArray()
           for(const m of engine.all){
             if(!m.visible||!m.layers.isEnabled(0))continue
             const g=m.geometry
             const n=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)
             if(!n)continue
             indices+=n*(g.isInstancedBufferGeometry?g.instanceCount:1)
             draws++
           }
           passes.push([c.layers.mask,draws,indices/3,eye])
         }
         return old.call(this,s,c)
       }
       try{frame(st,undefined,v.time)}finally{r.render=old}
       const buf=new Uint8Array(cv.width*cv.height*4)
       gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,buf)
       if(gl.getError()||gl.isContextLost()||!eye)throw Error('Read failed')
       const ms=Math.round(performance.now()-st)
       if(key==='reference')ref=buf
       let max=0,n=0,severe=0
       if(ref)for(let i=0;i<buf.length;i++){
         const diff=Math.abs(buf[i]-ref[i])
         if(diff){n++;max=Math.max(max,diff);if(diff>3)severe++}
       }
       const image=key==='warm'?null:cv.toDataURL('image/jpeg',.968).split(',')[1]
       return {key,passes,draws,triangles:indices/3,n,max,severe,ms,eye,pixels:cv.width*cv.height,image}
     }
     try{
       return [pass(true,'warm'),pass(false,'reference'),pass(true,'cropped'),pass(false,'control')]
     }finally{engine.walls=original;U.motionHistory.value=hist}
   },{v,scale:o.scale||1})
   for(const r of frames){
     if(r.image)writeFileSync(dir+'/'+t+'-'+r.key+'.jpg',Buffer.from(r.image,'base64'))
     delete r.image
   }
   const [,b0,b1,b2]=frames
   const saved=b0.triangles-b1.triangles
   console.log(t,saved,b0.draws-b1.draws,b1.n,b2.n,b1.max,b2.max)
   report.push({t,saved,frames})
   writeFileSync(dir+'/records.json',JSON.stringify(report,null,1))
 }
 let saved=0
 for(const g of report){
   const [,before,after,control]=g.frames
   assert(g.saved>=0&&before.triangles===control.triangles,JSON.stringify(g))
   assert.equal(after.n,0,JSON.stringify(g))
   assert.equal(control.n,0)
   saved+=g.saved
 }
 return {report,summary:{saved,views:report.length}}
}
