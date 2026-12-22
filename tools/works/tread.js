// Contact material, water pickup and transfer have to agree with the
// actual upper floor, slipway and five walkovers at different eye heights.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {installWater} from '../../src/works/tread.js'
import {RippleField} from '../../src/works/filmFlow.js'
import assert from 'node:assert/strict'
import {Vector4} from 'three'
import {setHeightMap} from '../../src/land.js'
import {shoreline,loft,tail} from '../../src/works/bounds.js'
import {treadHeight,annex,stair} from '../../src/works/walkways.js'
import {factoryWay} from '../../src/works/approach.js'
import {tread,erasePrints,traceLength,shoeMarks,imprintCount} from '../../src/footfall.js'
import {soleSample,materials,foleyRate} from '../../src/shoeSound.js'
setHeightMap(fs.readFileSync(process.argv[2]||'/tmp/heights'))
const buffer=Array.from({length:imprintCount},()=>new Vector4()),box=new Vector4()
const p={now:0,yaw:0,hiker:{heading:0},impact:0,rainLevel:0,sheltered:true}
function step(x,z,level=0){
 p.now+=.32;p.impact++
 p.x=x+shoreline.x;p.z=z+shoreline.z;p.y=shoreline.y+1.72+level
 tread(p,p.impact%2?-1:1,0,0,2.2)
 return p.contactStep.groundType
}
const reset=()=>{p.soleWet=null;erasePrints()}
for(const z of tail.ports){
 reset()
 assert.equal(step(4.7,z),'tile')
 assert.equal(step(2.03,z),'steel')
 assert.equal(traceLength(),0)
 assert.equal(step(2.69,z),'steel')
 for(let x=3.31;x<7;x+=.712){
   assert.equal(step(x,z),'tile')
   assert.equal(p.contactStep.kind,7)
 }
 assert.equal(traceLength(),6)
 assert.equal(shoeMarks(p,p.now,buffer,box),6)
 const pressure=buffer.slice(0,6).map(v=>Math.abs(v.w)-7)
 assert(pressure[5]>pressure[0]&&pressure[0]>.07&&pressure[5]<1)
 assert.equal(shoeMarks(p,p.now+22,buffer,box),0)
}
reset()
assert.equal(step(-13,20),'wood')
assert.equal(step(-13,16),'tile')
assert.equal(step(-13,20,loft),'tile')
assert.equal(step(-9.56,12,loft),'steel')
assert.equal(step(-9.56,12),'tile')
assert.equal(traceLength(),0)
for(let i of [1,-1])for(let u=stair.base;u<stair.top;u+=.14)
 assert.equal(step(i>0?annex.south:annex.north,i*u,treadHeight(u)),'tile')
for(let v of factoryWay.slice(12,86))assert.equal(step(v.x-shoreline.x,v.z-shoreline.z),'road')
reset()
p.rainLevel=.88
assert.equal(step(4.8,12),'tile')
assert.equal(traceLength(),0)
p.sheltered=false
step(4.8,25.83)
assert(p.soleWet)
p.sheltered=true
step(4.8,25.08)
assert.equal(traceLength(),1)
p.now+=21
step(4.8,24.54)
assert.equal(p.contactStep.kind,0)
assert.equal(shoeMarks(p,p.now,buffer,box),0)
const sheet=execFileSync('ffmpeg',['-v','error','-threads','1','-i','assets/cistern.webp','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:1<<24})
const film=new RippleField(sheet)
installWater(film,{value:0})
reset()
assert.equal(step(3.43,18),'tile')
assert.equal(p.contactStep.wet,1)
assert.equal(p.contactStep.kind,7)
assert.equal(film.queued.length,2)
assert.equal(traceLength(),1)
assert.equal(p.soleWet.length,0)
assert.equal(step(4.19,18.45),'tile')
assert.equal(p.contactStep.kind,7)
assert.equal(traceLength(),2)
assert.equal(shoeMarks(p,p.now,buffer,box),2)
for(const material of materials)for(let j=0;j<7;j++){
 const data=soleSample(material,j)
 const max=data.reduce((s,v)=>Math.max(s,Math.abs(v)),0)
 const rms=Math.sqrt(data.reduce((s,v)=>s+v*v,0)/data.length)
 assert(max<=.659&&max>.18&&rms>.008&&rms<.061&&data[0]===0&&data.at(-1)===0)
 if(material==='steel'){
   const tail=data.slice(Math.round(.234*foleyRate),Math.round(.367*foleyRate))
   assert(Math.sqrt(tail.reduce((s,v)=>s+v*v,0)/tail.length)>.002)
 }
}
console.log(p.impact,'walking contacts checked on both floors and approaches,',materials.length*7,'impact buffers')
