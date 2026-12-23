// Arrange solid triangles along the longest axis in the geometry worker.
// The resulting section boundaries survive serialization as plain numbers.
// Each section's bounds cover the *complete* triangles including any long
// truss, wall or chair that straddles a division.
import {rotatingSections} from './swept.js'
import {stride} from './casting.js'
export function parcelSections(part){
 const {data:d,indices:items,options:o}=part
 if(o.animated)return rotatingSections(part)
 if(!items||items.length<8400||o.leaf||o.liquid||o.glass||o.transparent)return
 const total=o.levels||[items.length]
 let start=0
 const ranges=[]
 const order=new items.constructor(items.length)
 let used=false
 const empty=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
 function include(b,i){
   for(let j=0;j<3;j++){
     const v=d[i+j]
     if(v<b[j])b[j]=v
     if(v>b[j+3])b[j+3]=v
   }
 }
 for(let size of total){
   const end=start+size
   const bounds=empty()
   for(let i=start;i<end;i++)include(bounds,items[i]*stride)
   let axis=0,span=0
   for(let j=0;j<3;j++){
      const length=bounds[j+3]-bounds[j]
      if(length>span){axis=j;span=length}
   }
   const count=Math.min(39,Math.max(1,Math.ceil(span/1.8)),Math.max(1,Math.floor(size/1542)))
   if(count<3){
      order.set(items.subarray(start,end),start)
      ranges.push([[start,size,...bounds]])
      start=end
      continue
   }
   used=true
   const boxes=Array.from({length:count},empty)
   const bin=new Uint8Array(Math.ceil(size/3)),first=new Uint32Array(count)
   const lengths=new Uint32Array(count)
   for(let i=start;i<end;i+=3){
      const a=items[i]*stride,b=items[i+1]*stride,c=items[i+2]*stride
      const mid=(d[a+axis]+d[b+axis]+d[c+axis])/3
      const n=Math.max(0,Math.min(count-1,Math.floor((mid-bounds[axis])*count/span)))
      lengths[n]+=3
      bin[(i-start)/3]=n
      const box=boxes[n]
      include(box,a);include(box,b);include(box,c)
   }
   let pos=start
   const rows=[]
   for(let i=0;i<count;i++){
     first[i]=pos
     if(lengths[i])rows.push([pos,lengths[i],...boxes[i]])
     pos+=lengths[i]
   }
   for(let i=start;i<end;i+=3){
      const n=bin[(i-start)/3],dest=first[n]
      first[n]+=3
      order[dest]=items[i]
      order[dest+1]=items[i+1]
      order[dest+2]=items[i+2]
   }
   ranges.push(rows)
   start=end
 }
 if(!used)return
 if(start!==items.length)throw Error('Mismatched index membership on '+part.name)
 part.options={...o,sections:ranges}
 part.indices=order
}
