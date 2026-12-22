import fs from 'node:fs'
import assert from 'node:assert/strict'
import {setHeightMap,ground,wrap,C,hash} from '../../src/land.js'
import {marsh} from '../../src/valley/delta.js'
import {sx,sz,sections,pad,flower,shoreCell} from '../../src/valley/shore.js'
import {inflorescence} from '../../src/valley/reeds.js'
import {beds,sizes} from '../../src/valley/corridor.js'
setHeightMap(fs.readFileSync(process.argv[2]||'/tmp/heights'))
let geometry=0
const raw=[]
for(let i=0;i<5;i++)for(let j=0;j<3;j++){
 const mesh=inflorescence(i,j)
 raw.push(mesh)
 for(let a of Object.values(mesh))assert(a.every(Number.isFinite))
 const {p,n,uv,attr,index}=mesh
 assert(index.every(k=>k>=0&&k<p.length/3))
 assert.equal(n.length,p.length)
 assert.equal(attr.length*3,p.length*2)
 assert.equal(uv.length,attr.length)
 for(let t=0;t<n.length;t+=3)assert(Math.abs(Math.hypot(n[t],n[t+1],n[t+2])-1)<1e-6)
 geometry+=index.length/3
}
const stats=Array(5).fill(0),rings=new Set()
for(let j=-3236;j< -3220;j++)for(let i=-17;i<=28;i++){
 const cell=shoreCell(i,j)
 if(cell.length)assert.deepEqual(cell,shoreCell(i+sections,j))
 for(const q of cell){
   assert(Math.abs(marsh(q.x,q.z)-marsh(q.x+C,q.z))<1e-8)
   const y=ground(q.x,q.z)
   if(q.kind===pad||q.kind===flower){
     assert(y<-.134)
     assert(q.r<-.15)
     assert(Math.abs(q.r-y)<.041)
   }else assert(Math.abs(y-(q.y+.066))<.00001)
   assert(q.h>0)
   stats[q.kind]++
   rings.add(i)
 }
}
assert(stats.every(k=>k>0))
let locations=0
for(let i=0;i<3500;i++){
 const x=C*(hash(i,0,33)-.5),z=99981*(hash(i,1,34)-.5)
 if(Math.abs(ground(x,z))>4.772)continue
 const plants=shoreCell(Math.floor(x/sx),Math.floor(z/sz))
 if(plants.length)locations++
 for(let p of plants){
   assert(p.h>0&&Math.abs(wrap(p.x-x))<10&&Math.abs(p.z-z)<11)
 }
}
console.log({geometry,stats,rows:rings.size,locations})
const pct=(a,p)=>+a.slice().sort((a,b)=>a-b)[Math.floor((a.length-1)*p)].toFixed(3)
for(const fast of [false,true]){
 const run=beds()
 const timing=[],totals=[]
 const target=new Float32Array(10)
 let root=0
 const capacity=sizes.flat()
 const parts=raw.map((mesh,i)=>({n:0,capacity:capacity[i],tris:mesh.index.length/3,write(a,limit){
    root+=Math.sin(a.a)*Math.cos(a.a)*limit
 }}))
 for(let k=0;k<660;k++){
   const t=k/659,u=t*2*Math.PI
   const p={x:-2.763+28.32*Math.sin(u),y:2.166,z:-25831+14.163+Math.cos(u)*16.124}
   const a=performance.now()
   const passed=run(p,Math.sin(u)*3.38,.032-.38*Math.cos(u),.854,fast,parts)
   const ms=performance.now()-a
   assert(parts.every(x=>x.n<=x.capacity))
   if(passed){
     totals.push(parts.reduce((k,b)=>k+b.n*b.tris,0))
     if(k>12)timing.push(ms)
   }
 }
 assert(Number.isFinite(root))
 console.log(fast?'motion':'detail',{changes:totals.length,median:pct(timing,.5),p95:pct(timing,.95),p99:pct(timing,.99),peak:pct(timing,1),tris:pct(totals,.5),maxTris:pct(totals,1)})
}
