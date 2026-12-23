import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setHeightMap,ground,floor} from '../../src/land.js'
import {slab} from '../../src/works/ramp.js'
import {rampElevation,endLine,split} from '../../src/works/slope.js'
import {apron,shoreline as E} from '../../src/works/bounds.js'
import {suspension,border,cable} from '../../src/works/verges.js'
import {cabinet,poles,markerPosts,roadside,rails,signs} from '../../src/works/paddock.js'
import {factoryWay} from '../../src/works/approach.js'
import {pumpBlocks} from '../../src/works/yardstick.js'
import {Casting,stride,mag,sub} from '../../src/works/casting.js'
import {turnpike,roadPiers,sidePiers,openWings,gateZ} from '../../src/works/gateplan.js'
setHeightMap(readFileSync(process.argv[2]||'/tmp/heights'))
const height=(x,z)=>ground(E.x+x,E.z+z)-E.y
const surfaces=(x,z)=>floor(E.x+x,E.z+z)-E.y
for(let x=apron.west+.001;x<apron.east;x+=.0073){
 const expected=height(x,endLine)+.053
 assert(Math.abs(rampElevation(x,endLine)-expected)<1e-6)
 for(let z=40.37;z<50.43;z+=.429)assert(Math.abs(surfaces(x,z)-rampElevation(x,z))<1e-6)
}
// Check the two possible diagonal interpolants at each patch centre.
let error=0,patches=0,ends=0
slab({face(a,b,c,d){
 if(a[0]===c[0]||a[2]===c[2])return
 assert(a[0]>=split-1e-9||c[0]<=split+1e-9)
 const x=(a[0]+c[0])*.5,z=(a[2]+c[2])*.5
 const mid=surfaces(x,z)
 error=Math.max(error,Math.abs(mid-(a[1]+c[1])*.5),Math.abs(mid-(b[1]+d[1])*.5))
 if(Math.abs(c[2]-endLine)<1e-8){
    ends++
    assert(Math.abs((b[1]+c[1])*.5-height(x,endLine)-.053)<1e-6)
 }
 patches++
}})
assert(patches>200&&ends>30&&error<.00081)
console.log('ramp',patches,ends,'max diagonal error in mm',error*1000)
const spans=suspension(height)
const g=new Casting()
border(g,height)
let vertices=0
for(let {data,indices} of g.finish()){
 assert(data.every(Number.isFinite))
 assert(indices.every(i=>i*stride<data.length))
 for(let i=0;i<data.length;i+=stride){
   assert(Math.abs(1-Math.hypot(...data.slice(i+3,i+6)))<1e-5)
   vertices++
 }
}
let min=Infinity,gap=Infinity
for(let j=1;j<spans.length;j++){
 let left
 for(let i=0;i<3;i++){
   const a=spans[j-1][i],b=spans[j][i]
   const run=cable(a,b,1.296+i*.073+(j-1)*.078,184)
   assert(mag(sub(run[0],a))<1e-9)
   assert(mag(sub(run.at(-1),b))<1e-9)
   for(let k=0;k<run.length;k++){
     const [x,y,z]=run[k]
     const dist=y-surfaces(x,z)
     if(left)gap=Math.min(gap,mag(sub(left[k],run[k])))
     min=Math.min(min,dist)
     if(Math.abs(z-gateZ)<.3)assert(y>4.676)
   }
   left=run
 }
}
assert(min>5.8)
assert(gap>.668)
console.log('verge',vertices,'vertices, conductor clearance',min.toFixed(3),'m, wire separation',gap.toFixed(3),'m')
let blocks=0,clear=0
function hit(x,z,r){
 const a=E.x+x,b=E.z+z
 return pumpBlocks(a,floor(a,b)+1.72,b,r)
}
for(let p of [...rails.flat(),...poles,...markerPosts,...signs.filter(p=>p.w<2),cabinet]){
 assert(hit(p.x,p.z,.31))
 blocks++
}
for(let p of factoryWay){
 for(let d=-2.621;d<=2.63;d+=.037){
    const x=p.x-p.v*d-E.x,z=p.z+p.u*d-E.z
    assert(!hit(x,z,.557))
    clear++
 }
}
for(let d=-3.695;d<3.71;d+=.137)for(let z=26.96;z<51;z+=.118){
 assert(!hit(4.729+d,z,.533),[4.729+d,z]+' lane')
 clear++
}
for(let x of [...roadPiers,...sidePiers])assert(hit(x,gateZ,.298))
for(let a of openWings)assert(hit(a.x+a.c*(a.span-.01),a.z-a.s*(a.span-.01),.298))
console.log('structure contacts tested',blocks+6,'unobstructed through lane',clear)
