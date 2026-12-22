import {strict as assert} from 'node:assert'
import {Vector3} from 'three'
import {bloom} from '../../../src/works/arum.js'
import {propagate} from '../../../src/works/propagate.js'
import {hoops,earthenware,troughs,tubEdge} from '../../../src/works/beds.js'
import {shoreline as O,bayLength as B} from '../../../src/works/bounds.js'
import {pumpBlocks,buildingBlocks} from '../../../src/works/yardstick.js'
import {Casting,stride} from '../../../src/works/casting.js'
import {copperhouse} from '../../../src/works/copperhouse.js'
import {electric} from '../../../src/works/addresses.js'

const g=new Casting()
copperhouse(g)
let ground=0,points=0
for(const part of g.finish()){
 const a=part.data
 assert(a.every(Number.isFinite))
 for(let i=0;i<a.length;i+=stride){
   const p=new Vector3().fromArray(a,i)
   if(p.y<1.724)ground++
   assert(p.y>=-1e-5&&p.x>7.2&&p.x<11.063&&Math.abs(p.z)<24.511,JSON.stringify(p))
   if(p.x<9.2)assert(Math.abs(p.z+7.2)>1.839||p.y>3.961)
   points++
 }
}
for(const [i,[x,z,r]] of earthenware.entries()){
 assert(!buildingBlocks(x+O.x,O.y+1.72,z+O.z,r),[x,z,r].join(' '))
 assert(tubEdge(x,1.72,z,.19))
 assert(pumpBlocks(x+O.x,O.y+1.72,z+O.z,.185))
 for(let [j,[a,b,t]] of earthenware.entries()){
    if(i!==j)assert(Math.hypot(x-a,z-b)>=r+t+.019)
 }
}
for(let [pier,h,x,y,z,r] of hoops){
 assert(Math.abs(pier/B-Math.round(pier/B))===.5)
 assert(y-.93*r>2.61)
 assert(h-y>r*1.9+.761)
 for(let l of electric){
   const d=Math.hypot(l.x-x,l.z-z,l.y-y)
   assert(d>r+l.r+.431)
 }
}
for(let [x,z,l,y,d] of troughs){
 assert(x+d*.5<10.795)
 assert(Math.abs(z-Math.round(z/B)*B)+l*.5<2.359)
}
console.log({ground,points,planters:troughs.length+hoops.length+earthenware.length})

let sprigs=0
for(let plant of [propagate,bloom]){
 const test=new Casting()
 plant(test)
 for(let part of test.finish()){
   const a=part.data
   assert(a.every(Number.isFinite))
   for(let i=0;i<a.length;i+=stride){
     const x=a[i],y=a[i+1],z=a[i+2]
     const w=Math.abs(z-Math.round(z/B)*B)
     const wall=w>3.077?10.001:w>2.409?10.353:y<2.003?10.414:10.81
     const m=Math.hypot(a[i+3],a[i+4],a[i+5])
     assert(m>.997&&m<1.003,plant.name+' normal '+[i,m])
     assert(y>.003&&x<wall&&(y>2.122||x>7.693),plant.name+' '+[x,y,z,wall])
     sprigs++
   }
 }
}
console.log({sprigs})
