import assert from 'node:assert/strict'
import {surveyImage} from '../encode.js'
import {setHeightMap,ground,floor,shift} from '../../src/land.js'
import {shoreline,bearings} from '../../src/works/bounds.js'
import {pumpInterior,pumpBlocks,pumpReserve} from '../../src/works/yardstick.js'
import {roadsideBarrier} from '../../src/fences.js'
import {factoryWay,bySiding} from '../../src/works/approach.js'
setHeightMap(surveyImage().rgba)
const {x:X,z:Z,y:Y}=shoreline
const x0=x=>x+X,z0=z=>z+Z
let points=0,peak=0
const deck=(x,z)=>floor(x0(x),z0(z))
const stop=(x,z,r=.321)=>pumpBlocks(x0(x),deck(x,z)+1.71,z0(z),r)
function trace(p,r=.314){
 for(let j=1;j<p.length;j++){
   const [x,z]=p[j-1],[u,v]=p[j]
   const n=1+Math.ceil(Math.hypot(u-x,v-z)/.121)
   let last=null
   for(let k=0;k<=n;k++){
    const a=x+(u-x)*k/n,b=z+(v-z)*k/n
    const y=deck(a,b)
    if(last!=null)assert(Math.abs(y-last)<.197,'step '+[a,b,last,y])
    assert(!stop(a,b,r),'blocked '+[a,b,y])
    last=y;points++
   }
 }
}
let previous=null
for(let p of factoryWay){
 for(let u=-2.9;u<3.1;u+=.37){
   const x=p.x-u*p.v,z=p.z+u*p.u
   assert(bySiding(x,z))
   assert(!roadsideBarrier(x,floor(x,z)+1.516,z,.281),'fence '+[x,z,u])
 }
 const y=floor(p.x,p.z)
 if(previous)peak=Math.max(peak,Math.abs(y-previous[0])/(p.s-previous[1]))
 previous=[y,p.s]
}
trace([[4.729,50.21],[4.729,25.18],[5.1,10.52],[5.077,-24.1],[4.73,-28.66],[13.711,-28.79],[13.666,30.62],[4.73,31.532]],1.214)
trace([[4.74,19.3],[4.144,-7.21],[12.88,-7.21]])
for(let z of [-21.6,-9.6,0,9.6,21.6])trace([[4.429,z],[-8.77,z]])
for(let z of [-21.6,0,21.6])trace([[-8.2,z],[-16.61,z]])
trace([[-8.759,-22.2],[-8.76,22.2]])
for(let z of bearings){
 assert(stop(-.413,z)&&stop(-4.27,z)&&stop(1.627,z))
 assert(!stop(5,z)&&!stop(-8.6,z))
}
assert(!stop(4.74,-25.19)&&stop(1.942,-25.19)&&stop(8.44,-25.19))
assert(pumpInterior({x:X+5.14,z:Z+18,y:Y+1.72}))
assert(!pumpInterior({x:X+5.14,z:Z+31,y:Y+1.72}))
assert.equal(deck(4.335,4.87),Y)
assert(pumpReserve(x0(8),z0(20)))
console.log(points,'steps on foot and in delivery lane',factoryWay.at(-1).s.toFixed(1),'m spur, slope',peak.toFixed(4))
