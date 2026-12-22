import assert from 'node:assert/strict'
import {construct} from '../../src/works/design.js'
import {parcelLight} from '../../src/works/charts.js'
import {stride} from '../../src/works/casting.js'
import {skid,packCase,benchEdge} from '../../src/works/dispatch.js'
import {net} from '../../src/works/textile.js'
import {sheet,cover,towel} from '../../src/works/folds.js'
import {mag,sub,cross,norm,dot,add} from '../../src/works/casting.js'

function crosses(a,b,c,d,e){
 const ab=sub(b,a),u=sub(d,c),v=sub(e,c)
 const h=cross(ab,v),t=sub(a,c)
 const det=dot(u,h)
 if(Math.abs(det)<1e-13)return false
 const f=dot(t,h)/det
 if(f<0||f>1)return false
 const q=cross(t,u)
 const g=dot(ab,q)/det
 if(g<0||g+f>1)return false
 const k=dot(v,q)/det
 return k>.00001&&k<.99999
}
function collision(a,b){
 if(a.v.some(v=>b.v.includes(v)))return false
 for(let i=0;i<3;i++){
   if(a.min[i]>b.max[i]||a.max[i]<b.min[i])return false
 }
 for(let i=0;i<3;i++){
   if(crosses(a.v[i],a.v[(i+1)%3],...b.v)||crosses(b.v[i],b.v[(i+1)%3],...a.v))return true
 }
 return false
}
for(let [key,array] of Object.entries({sheet,towel,cover})){
 const {nx,ny,p,n}=net(array)
 const polys=[]
 let errors=0,bad=0,spans=[]
 function tri(a,b,c,i,j){
   const v=[a,b,c]
   const min=[0,1,2].map(k=>Math.min(a[k],b[k],c[k]))
   const max=[0,1,2].map(k=>Math.max(a[k],b[k],c[k]))
   polys.push({v,min,max,i,j})
   const fn=norm(cross(sub(b,a),sub(c,a)))
   const sn=norm(add(add(n(i,j),n(i+1,j+1)),add(n(i,j+1),n(i+1,j))))
   const alignment=dot(fn,sn)
   if(!Number.isFinite(alignment)||alignment<.42)bad++
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   assert(Math.abs(mag(n(i,j))-1)<1e-4)
   tri(p(i,j),p(i,j+1),p(i+1,j+1),i,j)
   tri(p(i,j),p(i+1,j+1),p(i+1,j),i,j)
 }
 polys.sort((a,b)=>a.min[2]-b.min[2])
 for(let i=0;i<polys.length;i++){
   const a=polys[i]
   for(let j=i+1;j<polys.length;j++){
     const b=polys[j]
     if(a.max[2]<b.min[2])break
     if(collision(a,b)){
       errors++
       if(spans.length<4)spans.push([a.i,a.j,b.i,b.j])
     }
   }
 }
 console.log(key,polys.length,'triangles,',bad,'folds,',errors,'intersections',JSON.stringify(spans))
 if(process.argv.includes('--strict')){assert.equal(errors,0);assert.equal(bad,0)}
}

const parts=construct()
// Inspect the actual two triangles per patch against the cargo, not
// only a box clearance estimate. The stitched binding is exempt.
const verifyPair=(cloth,solid)=>{
 const c=parts.find(a=>a.name===cloth),s=parts.find(a=>a.name===solid)
 const {nx,ny,at}=c.options.net
 const triangles=(g,a,b)=>{
   let out=[]
   const pt=i=>Array.from(g.data.slice(i*stride,i*stride+3))
   for(let t=0;t<g.indices.length;t+=3){
     const idx=Math.floor(g.indices[t]/4)
     if(idx<a||idx>=b)continue
     const v=[pt(g.indices[t]),pt(g.indices[t+1]),pt(g.indices[t+2])]
     const min=[0,1,2].map(k=>Math.min(v[0][k],v[1][k],v[2][k]))
     const max=[0,1,2].map(k=>Math.max(v[0][k],v[1][k],v[2][k]))
     out.push({v,min,max,idx})
   }
   return out.sort((a,b)=>a.min[2]-b.min[2])
 }
 const net=triangles(c,at,at+nx*ny),other=triangles(s,0,c===s?at:s.count)
 let count=0,which=new Set(),hits=[],ranges={}
 let start=0
 for(let a of net){
   while(start<other.length&&other[start].max[2]<a.min[2])start++
   for(let j=start;j<other.length&&other[j].min[2]<a.max[2];j++){
     const b=other[j]
     if(collision(a,b)){
       count++
       const tag=Math.floor(s.data[b.idx*4*stride+11])
       which.add(tag)
       let d=c.name==='unloading'?skid:c.name==='stores'?packCase:benchEdge
       let C=Math.cos(d.yaw||0),S=Math.sin(d.yaw||0)
       let x=a.v[0][0]-d.x,z=a.v[0][2]-d.z
       let point=[x*C-z*S,a.v[0][1]-(d.y||0),z*C+x*S,b.idx]
       const range=ranges[tag]??=point.map(v=>[v,v])
       for(let i=0;i<4;i++){range[i][0]=Math.min(range[i][0],point[i]);range[i][1]=Math.max(range[i][1],point[i])}
       if(hits.length<3)hits.push([a.idx-at,b.idx,a.v[0].map(x=>+x.toFixed(3)),tag])
     }
   }
 }
 if(process.argv.includes('--detail'))console.log(JSON.stringify(ranges,(_,v)=>typeof v==='number'?+v.toFixed(3):v))
 console.log(cloth,'cargo cuts',count,[...which],JSON.stringify(hits))
 if(process.argv.includes('--strict'))assert.equal(count,0)
}
verifyPair('unloading','unloading')
verifyPair('stores','stores')
verifyPair('wiping','workshop')
if(process.argv.includes('--quick'))process.exit(0)
let keys=0
for(let [size,density] of [[1536,6],[2816,13],[3072,15],[4096,24]]){
 const info=parcelLight(parts,size,density)
 let points=0
 for(let q of parts){
   if(!q.options.net)continue
   const {at,nx,ny}=q.options.net
   const uv=(i,j,k)=>{
     const idx=((at+j*nx+i)*4+k)*stride+12
     return [q.data[idx],q.data[idx+1]]
   }
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
     if(i+1<nx){
       assert.deepEqual(uv(i,j,3),uv(i+1,j,0))
       assert.deepEqual(uv(i,j,2),uv(i+1,j,1))
     }
     if(j+1<ny){
       assert.deepEqual(uv(i,j,1),uv(i,j+1,0))
       assert.deepEqual(uv(i,j,2),uv(i,j+1,3))
     }
     for(let k=0;k<4;k++){
       const [u,v]=uv(i,j,k)
       assert(u>0&&u<1&&v>0&&v<info.rows/size)
       points++
     }
   }
   keys++
 }
 console.log(size,density,points,'adjacent textile samples')
}
assert.equal(keys,12)
