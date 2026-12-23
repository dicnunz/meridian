// Change the camera distance all the way from leaf-litter scale to a
// view across the hall. No jumps between any two successive index lists.
import * as T from 'three'
import assert from 'node:assert/strict'
import {hedgeGeometry,leafPatch,leafDetailAt,detailLeaf} from '../../src/works/leaves.js'
import {formName} from '../../src/works/lamina.js'

const subject={options:{leaf:true,blade:formName,canopy:true},name:'reed',
 data:new Float32Array([.54,0,0,.2,1,0,0,.8,0,1,0,.4,.4,.18,.81,18.47])}
const g=hedgeGeometry(subject),other=hedgeGeometry(subject)
assert.notEqual(g.attributes.position.array,other.attributes.position.array)
const rungs=g.userData.rungs
const normal=(j,fold)=>j-Math.round(fold)*(j&-j)
function triangles(){
 const pos=g.attributes.position,ids=g.index.array
 const {start,count}=g.drawRange
 const result=[]
 for(let i=start;i<start+count;i+=3){
   const face=[ids[i],ids[i+1],ids[i+2]].map(id=>{
     const j=pos.getY(id),t=normal(j,pos.getZ(id))
     return 5*t+2*(pos.getX(id)+1)
   })
   if(new Set(face).size===3)result.push(face.join('/'))
 }
 return result.sort()
}
const base=triangles()
for(let i=0;i+1<rungs.length;i++){
 leafPatch(g,i,1)
 const end=triangles()
 leafPatch(g,i+1,0)
 assert.equal(end.length,rungs[i+1].count/3)
 assert.deepEqual(end,triangles())
}
const p=new T.Vector3(),before=other.attributes.position.array.slice()
let cases=0
for(const category of [{broad:true,canopy:true},{canopy:true},{drift:true}]){
 const o={leaf:true,blade:formName,...category}
 const form=hedgeGeometry({...subject,options:o})
 for(const fast of [false,true])for(let level=0;level<3;level++){
   let previous=Infinity
   const visits=new Set()
   for(let k=0;k<3012;k++){
     p.set(.6+k*.01,0,0)
     leafDetailAt(form,o,p,level,fast)
     const {start,count}=form.drawRange
     assert(count<=previous)
     previous=count
     visits.add(count/3)
     // The shadow and mirror passes share these 15 invariant vertices.
     const pos=form.attributes.position
     for(let j=0;j<=32;j+=8)for(let x=0;x<=4;x+=2){
       const index=j*5+x
       assert.equal(pos.getX(index),x*.5-1)
       assert.equal(pos.getY(index),j)
       assert.equal(pos.getZ(index),0)
     }
     const revision=pos.version
     detailLeaf(form,false)
     assert.equal(form.drawRange.count/3,16)
     leafDetailAt(form,o,p,level,fast)
     assert.equal(form.drawRange.start,start)
     assert.equal(form.drawRange.count,count)
     assert.equal(revision,pos.version)
     cases++
   }
   assert.deepEqual([...visits],[256,128,64,32,16])
 }
}
assert.deepEqual(other.attributes.position.array,before)
detailLeaf(g,true)
assert.deepEqual(triangles(),base)
console.log('Passed',cases,'leaf distances, four exact topology joins and mirror and shadow reuse')
