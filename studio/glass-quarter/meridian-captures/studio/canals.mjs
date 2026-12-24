import {readFileSync} from 'node:fs'
import {setHeightMap} from '../../meridian2/src/land.js'
import {sail,launch} from '../../meridian2/src/sailing.js'
import {ticket} from '../../meridian2/src/weekend/stops.js'
import {links,harbour,islands,span} from '../../meridian2/src/cays/book.js'
setHeightMap(readFileSync('../meridian2/qa/world-jGvq5g/terrain.rgba'))
const rel=(x,z)=>[+(x-harbour.x).toFixed(2),+(z-harbour.z).toFixed(2)]
export function arrive(){
 let p={...ticket({code:'S5'}),now:30,mode:'walk',y:4.8,dist:0}
 launch(p)
 return p
}
export function trace(ctrl,duration=20,verbose=true){
 let p=arrive(),mark='',min=999,crossings=[]
 let route=[]
 for(let i=0;i<60*duration;i++){
   const [f,s,b,k]=ctrl(i,i/60,p)
   p.now+=1/60
   sail(p,1/60,f,s,b,k)
   if(p.v<0)break
   const xy=rel(p.x,p.z)
   const bridge=span(xy[0],xy[1],.03)
   if(bridge&&mark!==bridge){
    crossings.push([i,...xy])
    mark=bridge
   }
   route.push(...[p.x,p.z,p.heading,p.v])
   if(verbose&&!(i%60))console.log(i/60,...xy,+p.v.toFixed(2),+p.heading.toFixed(3),bridge?'under':'')
 }
 return {steps:route.length/4,crossings,route}
}
if(process.argv[2]==='map'){
 const a=arrive(),xy=rel(a.x,a.z)
 console.log(xy,a.heading,links[0]?.x,links[0]?.z)
 console.log('islands',islands.filter(o=>Math.hypot(o.x-xy[0],o.z-xy[1])<350).map(o=>[o.name, o.x,o.z,o.w,o.d].join(' ')).join('\n'))
 console.log('bridges', links.filter(o=>Math.hypot(o.x-xy[0],o.z-xy[1])<400).map(o=>[o.x,o.z,o.size,o.width].join(' ')).join('\n'))
 trace(()=>[1,0,true,false])
}
