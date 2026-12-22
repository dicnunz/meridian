import assert from 'node:assert/strict'
import * as T from 'three'
import {construct} from '../../src/works/design.js'
import {stockRoom,chooseSet} from '../../src/works/locker.js'
import {stride} from '../../src/works/casting.js'
import {parcelSections} from '../../src/works/partition.js'
import {worksGeometry} from '../../src/works/transfer.js'
import {fullRange,crop} from '../../src/works/sections.js'
import {readFileSync} from 'node:fs'
import {views} from './views.js'
const data=readFileSync('assets/rigging.dat')
const store=new Uint16Array(data.buffer,data.byteOffset,data.length/2)
const parts=construct().concat(stockRoom(store))
const frustum=new T.Frustum(),cam=new T.PerspectiveCamera(60,1.78,.028,227)
const m=new T.Matrix4()
let draws=0,sections=0,seen=0,missed=0,total=0,objects=0,checked=0
const order=(index,start,count)=>{
 const ranges=[]
 for(let i=start;i<start+count;i+=3)ranges.push(index[i]*2**36+index[i+1]*2**18+index[i+2])
 return ranges.sort((a,b)=>a-b)
}
for(let part of parts){
 const prior=part.indices
 parcelSections(part)
 if(!part.options.sections)continue
 assert(prior!==part.indices)
 const g=worksGeometry(part)
 let start=0
 for(let [level,count] of (part.options.levels||[prior.length]).entries()){
   const cells=g.userData.sections[level]
   assert.deepEqual(order(prior,start,count),order(part.indices,start,count))
   chooseSet(g,level)
   for(let section of cells){
     sections++
     for(let i=section.start;i<section.end;i++){
        const j=part.indices[i]*stride
        for(let k of [0,1,2]){
           const value=part.data[j+k]
           assert(value>=section.local.min.getComponent(k)&&value<=section.local.max.getComponent(k))
        }
        checked++
     }
   }
   const poses=Object.values(views)
   for(let [origin,target,fov] of poses){
     cam.fov=fov
     cam.position.fromArray(origin)
     cam.lookAt(new T.Vector3(...target))
     cam.updateProjectionMatrix()
     cam.updateMatrixWorld()
     frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
     const vis=crop(g,frustum)
     const a=g.drawRange.start,b=a+g.drawRange.count
     draws++
     total+=count/3
     seen+=g.drawRange.count/3
     if(vis)assert(a>=start&&b<=start+count)
     for(let c of cells){
       if(vis&&c.start>=a&&c.end<=b)continue
       if(frustum.intersectsBox(c.local))missed++
     }
   }
   fullRange(g)
   assert.deepEqual(g.drawRange,{start,count})
   start+=count
 }
 assert.equal(start,prior.length)
 objects++
}
assert(missed===0)
assert(checked>1e6)
console.log({objects,sections,checked,draws,missed,total,seen,culled:(total-seen)/total})
