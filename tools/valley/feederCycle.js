// Close a steam inlet via the ordinary key handler. Move the test
// camera to the switchboard and read back light from the actual lenses.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {shoreline,bearings} from '../../src/works/bounds.js'
import {handwheel} from '../../src/works/admission.js'
import {switchbank} from '../../src/works/feeder.js'
export async function audit(page,o){
 const dir='qa/works/tmp/'+(o.out||'feed')
 mkdirSync(dir,{recursive:true})
 const id=1,base=o.start||92.612
 const z=switchbank.z-1.5*switchbank.pitch
 const observe={at:[shoreline.x-13.491,shoreline.z+z],y:shoreline.y+1.477,yaw:Math.PI*.5,pitch:.041,fov:57,hour:16.12,time:base,weather:0}
 const results=[]
 async function shot(tag,dt,pose=observe){
   const data=await page.evaluate(({t,pose,origin,x,z})=>{
     const {stand,settings,frame,scene,camera,renderer,U}=check
     stand({...pose,time:t})
     Object.assign(settings,{fov:pose.fov,lamp:false,cycle:0,scale:1})
     const cv=renderer.domElement,gl=renderer.getContext()
     const u=scene.userData.pumphouse.all[0].userData.complete.uniforms
     frame(performance.now(),undefined,t)
     if(!u.boardAmps)throw Error('Missing meter panel')
     const {width:w,height:h}=cv
     const buf=new Uint8Array(w*h*4)
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf)
     if(gl.getError()||gl.isContextLost())throw Error('WebGL read failed')
     const eye=U.eye.value
     const probe=dz=>{
       const rad=15000-origin.y-1.347,angle=(x-.1+origin.x-eye.x)/15000
       const ray=eye.clone().set(rad*Math.sin(angle),origin.y+1.347-eye.y+rad*(1-Math.cos(angle)),
         z+dz+origin.z-eye.z).project(camera)
       const a=Math.floor((.5+.5*ray.x)*w),b=Math.floor((.5+.5*ray.y)*h)
       const r=Math.max(1,Math.round(h*.005))
       if(a<r||a+r>=w||b<r||b+r>=h)return null
       const rgb=[0,0,0]
       for(let i=a-r;i<=a+r;i++)for(let j=b-r;j<=b+r;j++)for(let k=0;k<3;k++)rgb[k]+=buf[4*(j*w+i)+k]
       return {at:[a,h-b-1],rgb:rgb.map(v=>Math.round(v/(2*r+1)**2))}
     }
     return {red:probe(-.2115),green:probe(.2115),time:U.clock.value,
        amps:[...u.boardAmps.value],board:[...u.boardMeters.value],image:cv.toDataURL('image/jpeg',.981).split(',')[1]}
   },{t:base+dt,pose,origin:shoreline,x:switchbank.x,z})
   const {image,...state}=data
   writeFileSync(dir+'/'+tag+'.jpg',Buffer.from(image,'base64'))
   console.log(tag,state.amps[1].toFixed(2),state.red?.rgb,state.green?.rgb)
   results.push({tag,...state})
   return state
 }
 async function command(t,label){
    const surface=await page.evaluate(({x,z,time})=>{
       const {p,keys,stand,nearby}=check
       keys.clear()
       stand({at:[x,z+.996],yaw:0,pitch:-.397,hour:16.11,weather:0,time})
       nearby()
       return {label:document.getElementById('verb').textContent,when:p.now}
    },{x:shoreline.x+handwheel.x[id],z:shoreline.z+handwheel.z+bearings[id],time:base+t})
    assert.equal(surface.label,label)
    await page.keyboard.press('e')
 }
 const a=await shot('live',0)
 await command(.25,'Stop pump')
 const m=await shot('coast',3.69)
 const b=await shot('stopped',7.9)
 await shot('supply',8.022,{...observe,at:[shoreline.x-13.98,shoreline.z+switchbank.z],y:shoreline.y+1.686,pitch:-.028,fov:52})
 await command(8.673,'Start pump')
 const c=await shot('restart',16.45)
 assert(a.amps[id]>47&&m.amps[id]>11&&m.amps[id]<35&&b.amps[id]<.001&&c.amps[id]>47)
 assert(b.board[2]+23<a.board[2]&&b.board[0]>a.board[0])
 assert(a.green.rgb[1]>b.green.rgb[1]+50)
 assert(b.red.rgb[0]>a.red.rgb[0]+50)
 assert(c.green.rgb[1]>b.green.rgb[1]+50)
 assert(c.red.rgb[0]<b.red.rgb[0]-50)
 return {results,summary:{amp:results.map(v=>v.amps[1]),power:results.map(v=>v.board[2])}}
}
