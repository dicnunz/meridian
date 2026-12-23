// Walk up to a real control and use both the keyboard and compact touch
// button. Inspect the live uniforms on the assembled game, including the
// shutter cast, water mesh and vapour branch. No actor state injection.
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {bearings,shoreline} from '../../src/works/bounds.js'
import {handwheel} from '../../src/works/admission.js'
export async function audit(page,o){
 const id=o.unit??3
 const x=shoreline.x+handwheel.x[id],z=shoreline.z+bearings[id]+handwheel.z
 const start=await page.evaluate(({x,z})=>{
    const {landAt,settings,p,keys,paused}=check
    if(paused())throw Error('Entry is still open')
    keys.clear()
    landAt(x,z+2.487,0,-.41)
    Object.assign(settings,{scale:.673,hour:16.107,cycle:0,weather:0,lamp:false,fov:62})
    p.yaw=0;p.pitch=-.41
    p.now=Math.max(p.now+2.422,100.397)
    return [p.x-x,p.z-z,p.mode,p.y]
 },{x,z})
 assert.equal(start[2],'walk')
 await page.keyboard.down('w')
 const arrival=await page.evaluate(({x,z})=>{
    const {move,p,keys,nearby}=check
    if(!keys.has('KeyW'))throw Error('Walking input did not reach the game')
    let ticks=0
    while(p.z>z+.996&&ticks++<273)move(1/120)
    nearby()
    return {ticks,gap:p.z-z,left:p.x-x,time:p.now,prompt:document.getElementById('verb').textContent}
 },{x,z})
 await page.keyboard.up('w')
 assert(arrival.ticks<273&&arrival.ticks>32&&arrival.gap>.9,JSON.stringify(arrival))
 assert.equal(arrival.prompt,'Stop pump')
 const base=arrival.time
 const report={}
 const folder='qa/works/tmp/steamCycle'
 mkdirSync(folder,{recursive:true})
 async function take(label,dt){
   const result=await page.evaluate(({t,id})=>{
      const {frame,U,renderer,scene,p}=check
      const gl=renderer.getContext()
      frame(performance.now(),undefined,t)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      const rows=[]
      scene.traverse(o=>{
         const u=o.material?.uniforms
         if(!u?.wheelClosure||!o.name?.includes('Waterworks'))return
         const curve=u.travelHistory.value
         rows.push({name:o.name,seconds:u.engineOverride.value[id]-1,
            gate:u.wheelClosure.value[id],loss:u.governorLoss.value[id],jet:u.streamCut.value[id],
            steam:u.steamCut.value[id],old:curve[4*12+id],other:u.governorLoss.value[(id+1)%4]})
      })
      const rotor=rows.find(q=>q.name.endsWith(' rotor'))
      if(!rotor)throw Error('No working train in the scene')
      const mismatch=rows.filter(q=>q.gate!==rotor.gate||q.jet!==rotor.jet||q.seconds!==rotor.seconds)
      const verb=document.getElementById('verb').textContent
      const jpg=renderer.domElement.toDataURL('image/jpeg',.972).split(',')[1]
      return {jpg,t,verb,...rotor,clock:U.clock.value,now:p.now,rows:rows.length,mismatch:mismatch.length,
              gl:gl.getError(),lost:gl.isContextLost()}
   },{t:base+dt,id})
   const {jpg,...v}=result
   report[label]=v
   console.log(label,JSON.stringify(v))
   writeFileSync(folder+'/'+label+'.jpg',Buffer.from(jpg,'base64'))
   assert(!v.gl&&!v.lost&&v.rows>80&&!v.mismatch&&v.other===0)
   assert(Math.abs(v.clock-v.t)<.00001)
   return v
 }
 const open=await take('working',0)
 assert(open.gate===0&&open.loss===0)
 await page.keyboard.press('e')
 const swing=await take('swing',.548)
 assert(swing.gate>.46&&swing.gate<.6&&swing.loss<.03&&swing.jet<.004)
 const coast=await take('coast',2.716)
 assert(coast.steam>.999&&coast.loss>.23&&coast.loss<.66&&coast.jet<coast.loss)
 const shut=await take('shut',8.317)
 const rest=await take('rest',11.11)
 assert(shut.gate===1&&shut.loss===1&&shut.steam===1&&shut.jet===1&&rest.seconds===shut.seconds)
 assert(Math.abs(rest.old-2)<.0001)
 const prompt=await page.evaluate(()=>{
    const {nearby,p}=check
    let a=p.yaw
    p.yaw+=Math.PI
    nearby()
    p.yaw=a
    nearby()
    return document.getElementById('verb').textContent
 })
 assert.equal(prompt,'Start pump')
 await page.locator('#use').click({timeout:5000})
 const first=await take('opening',11.951)
 const back=await take('restart',19.02)
 assert(first.gate<.34&&first.gate>.024&&first.loss>.93)
 assert(back.gate===0&&back.loss===0&&back.steam===0&&back.jet===0)
 assert(Math.abs(back.seconds-base-(19.02-11.11))<.00005)
 return {start,arrival,report,summary:{id,states:Object.keys(report).length,travel:back.seconds-shut.seconds}}
}
