import assert from 'node:assert/strict'
import {surveyImage} from '../encode.js'
import {setHeightMap,ground,floor,shift} from '../../src/land.js'
import {shoreline,bearings} from '../../src/works/bounds.js'
import {annex,stair,treadHeight,gallery} from '../../src/works/walkways.js'
import {pumpInterior,pumpBlocks,pumpReserve,pumpFoot} from '../../src/works/yardstick.js'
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
// Quayside clear paths with room to round the stop, pass a person
// under the canopy and walk the back of either new casting.
trace([[4.73,-23.104],[4.73,-28.764],[-9.231,-28.712],[-16.44,-28.444]],.69)
trace([[4.83,-28.42],[4.73,-31.279],[.863,-31.293],[.62,-28.54]],.332)
trace([[4.44,-31.264],[8.664,-31.288],[8.96,-30.252],[8.736,-28.588]],.329)
trace([[4.941,-29.395],[5.16,-26.78],[5.097,-24.134]],.541)
trace([[-7.172,-28.141],[-6.718,-27.301],[-.457,-27.337],[.65,-28.714]],.36)
assert(stop(6.793,-26.12)&&stop(2.715,-26.869))
assert(stop(7.872,-30.627)&&stop(1.576,-30.627))
assert(stop(-.45,-26.18)&&stop(-2.17,-30.393))
assert(pumpInterior({x:x0(4.73),y:Y+1.717,z:z0(-29.788)}))
assert(!pumpInterior({x:x0(8.77),y:Y+1.717,z:z0(-29.788)}))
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
// Check both orders, changing elevation through the real walker's
// previous eye height. A ground-only query would miss stacked routes.
const interior=annex.south,exterior=annex.north
function walk(route,initial=0,r=.328,speed=.089){
 let h=initial
 for(let j=1;j<route.length;j++){
  let [x,z]=route[j-1],[u,v,expect]=route[j]
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/speed))
  for(let k=0;k<=n;k++){
    const a=x+(u-x)*k/n,b=z+(v-z)*k/n
    const y=Y+h+1.72
    assert(!pumpBlocks(x0(a),y,z0(b),r),'collision '+[a,b,h,r])
    const level=pumpFoot(x0(a),z0(b),y,ground)-Y
    assert(Math.abs(level-h)<.1776,'step '+[a,b,h,level])
    h=level;points++
  }
  if(expect!=null)assert(Math.abs(expect-h)<.002,'elevation '+[u,v,h,expect])
 }
 return h
}
for(const lateral of [0,-.274,.274]){
 const S=interior+lateral,N=exterior+lateral
 const route=[
  [-8.721,0,0],[S,0,0],[S,5.347],[S,9,2.13],[S,14.386,4.26],
  [-9.147,14.386,4.26],[-9.128,-14.398,4.26],[N,-14.398,4.26],
  [N,-9,2.13],[N,-3.98,0],[N,0,0],[-8.721,0,0]]
 for (let s of [.071,.199,.274]){
    walk(route,0,.301,s)
    walk(route.reverse(),0,.301,s)
 }
}
walk([[interior,-20,4.26],[interior,6.446,4.26],[-13.661,6.446,4.26],[-13.493,22.26,4.26]],4.26)
walk([[-8.74,0],[-13.084,0],[-12.91,15.44],[-12.88,20.196],[-8.99,21.6]])
walk([[-8.769,-21.6],[-14.426,-21.6],[-14.426,-26.811]])
walk([[-8.769,-21.6],[-18.916,-21.6]])
const obstruct=(x,y,z)=>pumpBlocks(x0(x),Y+y+1.72,z0(z),.28)
for(let j=0;j<75;j++){
 const t=stair.base+.037+(stair.top-stair.base-.074)*j/74
 for(let d of [-1,1])for(let s of [-1,1])
   assert(obstruct((s>0?interior:exterior)+d*.653,treadHeight(t),s*t),'passing through stair rail at '+t)
}
assert(obstruct(interior,4.26,annex.insideCut-.154))
assert(obstruct(gallery.east-.136,4.26,0))
assert(obstruct(-10.88,0,14.4))
assert(!obstruct(-10.88,4.26,14.4))
assert(!obstruct(-10.88,0,0))
assert(obstruct(-10.88,4.26,0))
assert(pumpInterior({x:x0(-14.163),y:Y+1.72,z:z0(-12.2)}))
assert(!pumpInterior({x:x0(-14.163),y:Y+5.98,z:z0(-12.2)}))
assert(pumpInterior({x:x0(-14.163),y:Y+5.98,z:z0(12.2)}))
console.log(points,'steps on foot and in delivery lane',factoryWay.at(-1).s.toFixed(1),'m spur, slope',peak.toFixed(4))
