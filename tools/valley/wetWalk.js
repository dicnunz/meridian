// Exercise the running game through player movement and the renderer.
// A walk out of a puddle must change sound, the live wave field and
// subsequent dry prints without touching the test-stage shoe uniforms.
import {shoreline} from '../../src/works/bounds.js'
import {strict as assert} from 'node:assert'
export async function audit(page){
 const result=await page.evaluate(({x,z})=>{
   const {keys,p,move,landAt,frame,U,settings,scene,renderer}=check
   const gl=renderer.getContext()
   let u
   scene.traverse(o=>{
     if(!u&&o.material?.uniforms?.waterWindow)u=o.material.uniforms
   })
   if(!u)throw Error('Film uniforms not installed')
   const contacts=[],frames=[]
   const start=Math.max(p.now+2.71,64.312)
   keys.clear()
   landAt(x+3.58,z+20.163,0,0)
   p.now=start;p.yaw=0;p.pitch=-.79
   Object.assign(settings,{scale:.68,cycle:0,hour:16.08,weather:0,fov:72})
   function render(){
     const t=performance.now()
     frame(t,undefined,p.now)
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
     const error=gl.getError()
     frames.push({n:U.shoeCount.value,revision:u.displacementField.value.version,
       width:u.waterWindow.value.z,pulses:u.capillaryCount.value,t:p.now,dt:performance.now()-t,error})
   }
   render()
   keys.add('KeyW')
   let last=null,first=null
   for(let j=0;j<690;j++){
     // First follow the soaked edge of the channel, then cross the
     // crown of the aisle where the last drips cannot reach.
     p.yaw=Math.min(.694,Math.max(0,18-(p.z-z)))
     move(1/120)
     const e=p.contactStep
     if(e&&e.serial!==last&&e.time>=start&&e.time<=p.now){
       last=e.serial
       contacts.push({wet:e.wet,x:e.x-x,z:e.z-z,time:e.time,type:e.groundType,kind:e.kind})
       if(first===null&&e.wet>.893&&e.kind===7)first=e.time
     }
     if(first!==null&&frames.length===1&&p.now-first>.107)render()
     if(first!==null&&frames.length===2&&p.now-first>.282)render()
     if(p.z-z<13.264)break
   }
   keys.clear()
   return {contacts,frames,final:[p.x-x,p.y,p.z-z],lost:gl.isContextLost()}
 },shoreline)
 const {contacts,frames,lost}=result
 console.log(JSON.stringify(result))
 assert(!lost&&frames.every(f=>!f.error))
 assert.equal(frames.length,3)
 assert(frames[1].n>0&&frames[1].width>0&&frames[1].pulses>=1)
 assert(frames[2].revision>frames[1].revision)
 assert(contacts.some(s=>s.kind===7&&s.wet>.9))
 assert(contacts.some(s=>s.kind===7&&s.wet<.1))
 assert(result.final[2]<13.4)
 return {...result,summary:{contacts:contacts.length,wet:contacts.filter(q=>q.wet>.9).length,marks:frames.at(-1).n}}
}
