import { shoreline as S } from '../../src/works/bounds.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
// Eye-height and projected camera checks of the real player, including
// the downward body pose. Send the same C key as an actual play session.
export async function audit(page,opts={}){
 const {out='strideA',scale=1,x=4.616,z=17.615,yaw=0,hour=16.124,weather=0,time=14.128,rate=120,lamp=false,fov=65}=opts
 assert(/^[a-z0-9_-]+$/i.test(out))
 const path='qa/works/tmp/'+out+'/'
 mkdirSync(path,{recursive:true})
 const route=opts.script||[
  ['high',.55,'',-1.38],['sink',.117,'C',-1.38],['low',.753,'',-1.38],['view',.133,'',-.07],
  ['left',.448,'W',-1.36],['right',.449,'W',-1.36],['fast',1.078,'W Shift',-1.36],
  ['jump',.348,'W Space',-1.423],['land',.66,'',-1.401],['stand',.734,'',-1.401]
 ]
 await page.evaluate(({S,scale,x,z,yaw,hour,weather,time,lamp,fov})=>{
   const {keys,landAt,p,settings}=check
   keys.clear()
   landAt(x+S.x,z+S.z,yaw,-.119)
   p.now=time
   Object.assign(settings,{scale,cycle:0,hour,weather,lamp,fov,front:false})
 },{S,scale,x,z,yaw,hour,weather,time,lamp,fov})
 const rows=[]
 for(const row of route){
   const {image,...f}=await page.evaluate(({S,row,rate})=>{
     const [slug,seconds,key,pitch,face,light]=row
     if(light!=null)check.settings.lamp=light
     const {keys,p,move,U,renderer,frame,camera}=check
     const gl=renderer.getContext()
     const canvas=renderer.domElement
     p.pitch=pitch
     if(face!=null)p.yaw=face
     keys.clear()
     for(const code of key.split(' ')){
       if(code==='C'){
         window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyC',bubbles:true}))
         window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyC',bubbles:true}))
       }else if(code)keys.add(code==='Shift'?'ShiftLeft':code==='Space'?code:'Key'+code)
     }
     const n=Math.max(1,Math.round(seconds*rate))
     const t0=performance.now()
     try{
       for(let j=0;j<n;j++)move(seconds/n)
       const t1=performance.now()
       frame(t1,undefined,p.now)
       const t2=performance.now()
       const h=p.hiker||{}
       const image=canvas.toDataURL('image/jpeg',.986).slice(23)
       return {slug,pitch,step:t1-t0,draw:t2-t1,elapsed:performance.now()-t2,
         x:p.x-S.x,y:p.y-S.y,z:p.z-S.z,
         t:p.now,eye:U.eye.value.toArray(),lens:camera.quaternion.toArray(),
         speed:p.v,gait:h.gait,bank:h.bank,sway:h.sway,dip:h.dip,fold:h.fold,
         bob:p.bob,air:h.air,run:p.v,contact:p.contactStep,impact:p.impact,
         particles:check.scene.getObjectByName('Path dust and spray')?.geometry.instanceCount,
         rings:U.wakeCount.value,sheltered:p.sheltered,
         inspection:check.scene.userData.pumphouse?.escort?.stats,
         kit:!!check.scene.getObjectByName('Field kit')?.visible,gear:U.fieldGear?.value.toArray(),
         torch:U.torch.value.toArray(),beam:U.torchRay.value.toArray(),
         mode:p.mode,error:gl.getError(),lost:gl.isContextLost(),image}
     }finally{keys.clear()}
   },{S,row,rate})
   assert(!f.lost&&!f.error&&f.eye.every(Number.isFinite)&&f.mode==='walk')
   assert(/^[a-z0-9_-]+$/i.test(f.slug))
   writeFileSync(path+f.slug+'.jpg',Buffer.from(image,'base64'))
   writeFileSync(path+f.slug+'.json',JSON.stringify(f))
   rows.push(f)
 }
 return {rows,summary:{out,pictures:rows.length,low:Math.min(...rows.map(q=>q.eye[1]))-S.y,fold:Math.max(...rows.map(q=>q.fold||0))}}
}
