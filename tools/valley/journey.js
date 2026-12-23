// Check farm traversal and leaping clearance with the same real fence,
// cabin wall and barn barriers as regression.js. Test control periods
// from low-end (20 Hz) to a high-refresh desktop.
import assert from 'node:assert/strict'
export async function audit(page,opts={}){
 const journeys=await page.evaluate(({render})=>{
   const {p,landAt,keys,move,frame,settings}=check
   Object.assign(settings,{front:false,hour:16.11,weather:0,cycle:0})
   const a=[]
   for(const hz of [20,24,30,45,60,75,90,120,144,165,240]){
     keys.clear()
     landAt(6.1,-25180,-.12,.115)
     Object.assign(p,{now:0,snow:false,rainLevel:0,roadWater:0})
     if(render&&hz===20)frame(performance.now(),undefined,0)
     const step=(seconds,down)=>{
       keys.clear()
       for(const key of down.split(' '))keys.add(key)
       const n=Math.max(1,Math.round(hz*seconds))
       for(let j=0;j<n;j++)move(seconds/n)
       keys.clear()
       return {x:p.x,z:p.z,y:p.y,v:p.v,vy:p.vy}
     }
     const stop=step(2,'KeyD')
     const vault=step(19/60,'Space KeyD')
     const next=step(44/60,'KeyD')
     const sprint=step(2,'KeyW ShiftLeft')
     landAt(32,-25204)
     const house=step(225/60,'KeyW')
     const wall=step(160/60,'KeyW')
     landAt(40,-25236)
     const barn=step(380/60,'KeyW')
     a.push({hz,stop,vault,next,sprint,house,wall,barn})
   }
   keys.clear()
   return a
 },opts)
 const summary=journeys.map(({hz,stop,vault,next,sprint,house,wall,barn})=>[hz,stop.x,vault.y-stop.y,next.x,sprint.z,house.z,wall.z,barn.z].map(v=>+v.toFixed(3)))
 if(opts.verify)for(const [hz,x,y,east,run,entry,wall,shed] of summary){
    assert(x>8&&x<9.64&&y>.32&&east>10&&run<-25190,'paddock '+hz)
    assert(entry<-25213&&wall>-25222&&shed<-25250,'entry '+hz)
 }
 return {journeys,summary}
}
