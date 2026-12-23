import assert from 'node:assert/strict'
import {listener} from '../../src/works/acoustics.js'
import {switchbank} from '../../src/works/feeder.js'
import {boardPath} from '../../src/works/electromagnet.js'
import {stationOrder,gauges,readGauges} from '../../src/works/admission.js'
import {shoreline} from '../../src/works/bounds.js'
import {shoeSequence} from '../../src/shoeSound.js'
import {contact} from '../../src/valley/audio/contact.js'
const a=stationOrder(),u=gauges(),r=shoeSequence()
const bag=Array(7).fill(0)
let last=[],patterns=new Set()
for(let i=0;i<32000;i++){
 const k=r()
 assert(!last.slice(-3).includes(k))
 last=last.slice(-7).concat(k)
 patterns.add(last.join(''))
 bag[k]++
}
for(const count of bag)assert(count>=4100&&count<=5050)
assert(patterns.size>18000)
const clicks=[]
for(let on of [true,false])for(let lamp of [true,false]){
 const x=contact(on,lamp)
 assert(!x[0]&&!x.at(-1))
 const peak=Math.max(...x.map(Math.abs)),power=Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)
 assert(peak<.551&&peak>.123&&power>.013&&power<.046)
 clicks.push({peak,power})
}
const ear=(x,y,z,yaw)=>listener({x:shoreline.x+x,y:shoreline.y+y,z:shoreline.z+z},yaw)
const hall=ear(0,1.62,-12,.3),close=ear(-13.24,1.778,switchbank.z,1.373)
for(let [id,t] of [[1,0],[0,7],[3,14],[0,22],[1,26],[3,29]]){
   assert(a[id].set(1+t))
}
let worst=0,checks=0
for(let k=0;k<6*398;k++){
 const t=k/60
 const yaw=.0271*k
 const field=ear(-13.24+1.0561*Math.sin(yaw),1.64,-15.937-2.42*Math.cos(1.176*yaw),yaw)
 for(let j=0;j<2;j++){
    const p=boardPath(field,j,t,false,a),back=boardPath({...field,c:-field.c,s:-field.s},j,t,false,a)
    assert(p.gain>0&&p.gain<.05&&p.load<1.033)
    assert(Math.abs(p.pan+back.pan)<1e-6&&Math.abs(p.pan)<.866)
    const far=boardPath(hall,j,t,false,a)
    assert(far.gain<p.gain*.072&&far.cutoff<.273*p.cutoff)
    readGauges(u,t-p.delay,a)
    const amps=u.boardAmps.value[2*j]+u.boardAmps.value[2*j+1]
    worst=Math.max(worst,Math.abs(amps-p.amps))
    checks++
 }
}
const dead=boardPath(close,0,18,false,a),loaded=boardPath(close,0,38,false,a)
assert(dead.amps===0&&dead.gain>0&&dead.gain*2.49<loaded.gain)
assert(worst<.000013)
console.log({patterns:patterns.size,bag,clicks,checks,worst,idle:dead.gain,live:loaded.gain})
