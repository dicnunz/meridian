// Test against exhaustive phase/gate decisions, not a second copy
// of the compactor. Exercise the two locks, the wrap, and the deck.
import {strict as assert} from 'node:assert'
import {Shower,impactTime,arrivalPhase} from '../../src/valley/cloudburst.js'
import {impactLevel,Rebounds} from '../../src/valley/rebounds.js'
import {shoreline} from '../../src/works/bounds.js'
import {rng,C} from '../../src/land.js'
const {abs,fround,floor,hypot}=Math
const choices=new Set(),bands=Array.from({length:12},()=>new Uint16Array(64))
for(let k=0;k<16384;k++){
 const u=k/16384,phase=arrivalPhase(u)
 choices.add(phase)
 bands[floor(12*u)][floor(64*phase)]++
}
assert.equal(choices.size,16384)
for(let a of bands)assert(Math.min(...a)>=18&&Math.max(...a)<=25)
const cache=new Shower(),targets=new Rebounds(cache)
const level=(x,z)=>3.7+.004*x%1.1+.001*z%.83
let tests=0,sheets=0,drops=0,old=0,draws=0,largest=0,bad=0,extra=0
const draw=rng(319037)
const {x:base,y:top,z:quay}=shoreline
for(let [x,z,offset] of [[8.6,-26.09,.0045],[5.1,31,.0205],[14,-3.1,.006],[-14,22,.006],[7,6,0],[-44,45,0]]){
 assert.equal(impactLevel(x+base,z+quay,top),top-offset)
 assert.equal(impactLevel(x+base,z+quay,21),21)
}
for(let frame=0;frame<1536;frame++){
 const x=(draw()-.5)*C,z=(draw()-.5)*100000,y=level(x,z)+draw()*3
 const t=fround(frame%5===0?4096+draw()*.005:frame%7===3?frame*128:draw()*200000)
 const rain=fround(frame%8===5?1:frame%7===4?.04:draw())
 cache.update(x,z,level)
 targets.collect(x,y,z,t,rain)
 const list=cache.anchors
 let h=0,d=0
 const same=(target,k,i)=>target[k]===list[i]&&target[k+1]===list[i+1]&&target[k+2]===list[i+2]&&target[k+3]===list[i+3]
 for(let i=0;i<list.length;i+=4){
    const {gate,age}=impactTime(list[i+3],t)
    const distance=hypot(list[i]-x,list[i+1]-y,list[i+2]-z)
    const visible=1.131*rain-gate>0&&distance<=12.53
    const spray=d<4*targets.drops&&same(targets.spray,d,i)
    const splash=h<4*targets.hits&&same(targets.sheets,h,i)
    if(visible&&age<=.24&&!spray)bad++
    if(visible&&distance<=6.5&&age<=.094&&!splash)bad++
    if((!visible||age>.24)&&spray)extra++
    if(spray)d+=4
    if(splash)h+=4
    tests++
 }
 assert.equal(h/4,targets.hits)
 assert.equal(d/4,targets.drops)
 old+=36*list.length/4
 const sum=d/4*20+h/4*48*3
 largest=Math.max(largest,sum)
 draws+=sum
 sheets+=targets.hits;drops+=targets.drops
}
cache.update(61,88,level)
let peak=0
const start=performance.now()
for(let i=0;i<3600;i++){
 targets.collect(61,4.187,88,i/60,1.)
 peak=Math.max(peak,targets.drops*20+targets.hits*48*3)
}
console.log({tests,sheets,drops,bad,extra,old,draws,largest,peak,fullRainMs:(performance.now()-start)/3600})
assert.equal(bad,0)
assert(draws<old*.25&&peak<36*cache.side*cache.side*.5)
