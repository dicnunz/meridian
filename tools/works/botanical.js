import assert from 'node:assert/strict'
import {Casting,dot} from '../../src/works/casting.js'
import {verdure,growth} from '../../src/works/growth.js'
import {hedgeGeometry,detailLeaf} from '../../src/works/leaves.js'
import {Vector3} from 'three'
function grow(){
 const g=new Casting()
 growth(g)
 return verdure(g.finish()).filter(v=>v.options.leaf)
}
const one=grow(),two=grow()
let num=0,full=0,light=0
for(let [j,part] of one.entries()){
 assert.deepEqual(part.data,two[j].data,'should not grow new leaves after a reload')
 const g=hedgeGeometry(part),n=g.instanceCount,arr=part.data
 const pos=g.attributes.position
 assert.equal(n,arr.length/16)
 for(let i=0;i<n;i++){
   const a=arr.subarray(16*i,16*i+16)
   assert(a.every(Number.isFinite))
   const x=a.subarray(4,7),y=a.subarray(8,11)
   assert(Math.abs(dot(x,y))<1e-5)
   assert(Math.abs(dot(x,x)-1)<1e-5&&Math.abs(dot(y,y)-1)<1e-5)
   if(part.options.canopy){
      assert(a[3]>=.024&&a[3]<(part.options.broad?1.351:.27))
      assert(a[11]>.0&&a[11]<2.56)
   }else assert(a[3]>.028&&a[3]<.312)
   assert(g.boundingSphere.containsPoint(new Vector3().fromArray(a)))
   if(a[15]<0)assert(a[1]>0&&a[1]<.019&&a[9]===0)
 }
 num+=n
 for(let rich of part.options.blade?[false,1,true]:[false,true]){
   detailLeaf(g,rich)
   const {start,count}=g.drawRange,indices=g.index.array
   for(let k=start;k<start+count;k+=3){
     const [a,b,c]=Array.from(indices.subarray(k,k+3),i=>new Vector3().fromBufferAttribute(pos,i))
     assert(b.sub(a).cross(c.sub(a)).z>0,'backwards or degenerate leaf triangle')
   }
   if(rich===1)continue
   if(rich)full+=n*count/3
   else light+=n*count/3
 }
}
console.log({instances:num,full,light})
