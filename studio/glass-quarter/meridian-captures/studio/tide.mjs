import {arrive,trace} from './canals.mjs'
import {transit,waterTraffic,locate} from '../../meridian2/src/cays/passage.js'
import {fleetPeriod} from '../../meridian2/src/cays/crossing.js'
import {harbour} from '../../meridian2/src/cays/book.js'
import {sail} from '../../meridian2/src/sailing.js'
const {max,hypot,sin,cos,min,abs,round}=Math
const f=(t)=>round(t*100)/100
const dt=1/60
function skiff(i){return [1,+((i>=211&&i<367)||(i>=657&&i<894)),true,false]}
function elmo(i,a=354,b=401){return [1,-(i>=a&&i<b),true,false]}
const gap=(x,z,q)=>hypot(max(0,abs(q.x-x)-q.w),max(0,abs(q.z-z)-q.d))
function test(start,control,dur=20,log=0){
 const p=arrive()
 p.now=start
 const nearest=[[1000],[1000]]
 locate(start)
 for(let i=0;i<60*dur;i++) {
    p.now+=dt;waterTraffic(p,dt);sail(p,dt,...control(i))
    const x=p.x-harbour.x,z=p.z-harbour.z
    if(p.v<0)return {crashAt:i,nearest}
    for(let q of transit) {
       const g=gap(x,z,q)
       if(g<nearest[q.id][0])nearest[q.id]=[f(g),i,f(q.x-x),f(q.z-z),f(q.speed)]
    }
    if(log && i%log===0)console.log(i,'s',f(x),f(z),...transit.map(q=>q.id+'x'+f(q.x)+'z'+f(q.z)),f(p.wakeClock||0))
 }
 return {nearest,delay:p.wakeClock||0}
}
console.log('period',fleetPeriod)
if(process.argv.length>2)for(let time of process.argv.slice(2))console.log('attempt',time,test(+time,i=>elmo(i),20.1,75))
else {
 console.log('skiff',test(31.98,skiff,20.45))
 console.log('headway0',test(36.5,i=>elmo(i),20))
 const options=[]
 for(let t=0;t<fleetPeriod;t+=.375){
  const z=test(t,i=>elmo(i),20.2)
  if(!z.crashAt&&z.nearest.every(q=>q[0]>4)&&z.nearest.some(q=>q[0]<18&&q[1]>287&&q[1]<693)){
    let [red,blue]=z.nearest
    let desired=hypot((red[0]-11),max(0,24-blue[0]),(red[1]-350)/31)
    options.push([+desired.toFixed(2),t,z])
  }
 }
 console.log(JSON.stringify([options.length,...options.sort(([a],[b])=>a-b).slice(0,10)]))
}
