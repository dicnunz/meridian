import {construct} from '../../src/works/design.js'
import {stride} from '../../src/works/casting.js'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
console.time('drawings')
const parts=construct()
console.timeEnd('drawings')
let vertices=0,tris=0,tiles=0
const sha=createHash('sha256')
for(const p of parts){
 assert(p.data.length===p.count*4*stride&&p.indices.length===p.triangles*3,p.name)
 const f=p.data.findIndex(n=>!Number.isFinite(n))
 assert(f===-1,p.name+' at '+f)
 sha.update(Buffer.from(p.data.buffer))
 sha.update(Buffer.from(p.indices.buffer))
 for(let j=0;j<p.data.length;j+=stride){
   const n=Math.hypot(p.data[j+3],p.data[j+4],p.data[j+5])
   if(Math.abs(n-1)>.0001)throw Error(p.name+' invalid normal at '+j+' '+n)
 }
 vertices+=p.count*4;tris+=p.triangles
 for(let i=0;i<p.count;i++){
   const u=p.chart[i*2],v=p.chart[i*2+1]
   tiles+=Math.max(2,1+Math.ceil(u*16))*Math.max(2,1+Math.ceil(v*16))
 }
 console.log(p.name,p.count,p.triangles)
}
console.log('vertices',vertices,'triangles',tris,'receivers',tiles,sha.digest('hex').slice(0,13))
