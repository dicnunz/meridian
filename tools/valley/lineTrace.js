import { shoreline as S } from '../../src/works/bounds.js'
import { marches } from './foot.js'
export async function audit(page,opts){
 const route=opts.route||[...marches.desk].reverse()
 const records=await page.evaluate(({S,route,hz,back,boost})=>{
   const {move,keys,p,landAt,blocked}=check
   keys.clear()
   landAt(S.x+route[0][0],S.z+route[0][1],0,0)
   const dt=1/hz
   const logs=[]
   keys.add(back?'KeyS':'KeyW')
   const r=x=>+x.toFixed(6)
   for(let [x,z] of route.slice(1)){
      if(boost)keys.add('ShiftLeft')
      let stopped=0
      for(let n=0;n<hz*45;n++){
        const dx=x+S.x-p.x,dz=z+S.z-p.z,d=Math.hypot(dx,dz)
        if(d<.155)break
        if(d<1.125)keys.delete('ShiftLeft')
        const oldX=p.x,oldZ=p.z
        p.yaw=Math.atan2(dx,-dz)+(back?Math.PI:0)
        move(dt)
        const step=Math.hypot(p.x-oldX,p.z-oldZ)
        const h=p.hiker
        logs.push([x,z,r(p.x-S.x),r(p.z-S.z),r(dx/d),r(dz/d),r(step),r(p.vx),r(p.vz),r(h.dx),r(h.dz),r(h.tx||0),r(h.tz||0)])
        if(step<.00001)stopped++
        else stopped=0
        if(stopped>4){
          keys.clear()
          const scan=[]
          for(let j=0;j<=30;j++){
             let row=''
             for(let i=0;i<=60;i++)row+=j===15&&i===30?'@':blocked(p.x+(i-30)*.01,p.y,p.z+(j-15)*.01,.28)?'█':' '
             scan.push(row)
          }
          return {logs,scan}
        }
      }
   }
   keys.clear()
   return {logs,scan:[]}
 },{S,route,hz:opts.hz||60,back:opts.back??true,boost:opts.boost??true})
 return {...records,summary:records.logs.at(-1)}
}