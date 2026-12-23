// Run independently of the full hall and compare the bench model
// with dimensions as printed in the engineer's office.
import assert from 'node:assert/strict'
import {Vector3,Triangle} from 'three'
import {Casting,stride} from '../../src/works/casting.js'
import {overhaul,block} from '../../src/works/overhaul.js'
import {M} from '../../src/works/material.js'
const unit=.045/49,N=17,r=.0275*.5
const g=new Casting()
overhaul(g)
const [assembly]=g.finish(),{indices,data}=assembly
const v=[new Vector3(),new Vector3(),new Vector3()]
const probe=new Vector3(),tri=new Triangle(...v)
const a=Math.PI*.5-.144,s=Math.sin(a),c=Math.cos(a)
const pts=Array.from({length:N},(_,j)=>{
 const u=2*Math.PI*j/N
 return new Vector3(unit*96*Math.cos(u),unit*96*Math.sin(u),0)
})
const race=new Float64Array(N).fill(Infinity)
const band=new Float64Array(N).fill(Infinity)
const facets=new Int32Array(N)
let bore=Infinity,outer=0
const at=(i,v)=>{
 let j=stride*i
 const x=data[j]-block[0],y=data[j+1]-block[1]-.203,z=data[j+2]-block[2]
 v.set(c*x-s*z,y,s*x+c*z)
}
for(let i=0;i<indices.length;i+=3){
 const mat=data[indices[i]*stride+11]
 if(mat!==M.steel.id&&mat!==M.brass.id&&mat!==M.iron.id&&mat!==M.bronze.id)continue
 for(let j=0;j<3;j++)at(indices[i+j],v[j])
 const b=tri.getMidpoint(probe)
 if(Math.abs(b.z)>.036||Math.hypot(b.x,b.y)>.134)continue
 for(let k=0;k<N;k++){
   const p=pts[k]
   if(v.every(q=>Math.abs(q.distanceTo(p)-r)<.000006)){
     assert.equal(mat,M.steel.id)
     const n=tri.getNormal(new Vector3())
     assert(n.dot(probe.subVectors(v[0],p))>r*.944)
     facets[k]++
     continue
   }
   const dist=tri.closestPointToPoint(p,probe).distanceTo(p)-r
   const list=mat===M.steel.id?race:band
   list[k]=Math.min(list[k],dist)
 }
 for(let q of v)if(mat===M.steel.id&&Math.abs(q.z)<.029){
    const d=Math.hypot(q.x,q.y)
    bore=Math.min(bore,2*d)
    outer=Math.max(outer,2*d)
 }
}
const mm=d=>+(d*1000).toFixed(4)
const range=d=>[mm(Math.min(...d)),mm(Math.max(...d))]
console.log({bore:mm(bore),od:mm(outer),balls:facets.length,triangles:[...new Set(facets)],
   radialGap:range(race),cageClearance:range(band)})
assert(facets.every(n=>n>=220))
assert(Math.abs(.09-bore)<.000005)
assert(Math.abs(outer-288*unit)<.000005)
assert(race.every(n=>n>0&&n<.00035))
assert(band.every(n=>n>0&&n<.002))
