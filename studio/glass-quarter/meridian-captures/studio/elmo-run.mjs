// Choose a keyboard steering duration to run the channel straight down the middle.
import {arrive,trace} from './canals.mjs'
const {sin,cos,exp,hypot,abs,max,min}=Math
const o=arrive()
const best=[]
for(let press=270;press<410;press++)for(let span=40;span<54;span++){
 let v=0,heading=o.heading,x=o.x+20056,z=o.z-28922,i=0,pass
 while(z>-400&&i<1300){
  v+=(24.7-v)*(1-exp(-.44/60))
  if(i>=press&&i<press+span)heading-=(.88-.47*min(1,v/24))/60
  x+=sin(heading)*v/60;z-=cos(heading)*v/60
  i++
 }
 let dis=hypot(x+82.5,heading*275)
 best.push([dis,press,press+span,x,z,heading,i])
}
best.sort(([a],[b])=>a-b)
const [d,a,b]=best[0]
const m=trace((i,t,p)=>[1,-(i>=a&&i<b),true,false],22,true)
console.log(best.slice(0,3),m.crossings)
