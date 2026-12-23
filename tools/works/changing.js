import {Casting,stride} from '../../src/works/casting.js'
import {changing} from '../../src/works/changing.js'
import {M} from '../../src/works/material.js'
import {collision} from './creaseTest.js'
import assert from 'node:assert/strict'
const g=new Casting()
const marks=[]
changing(g,name=>marks.push({name,start:g.current.count}))
const [{data,indices}]=g.finish()
const list=[],points=new Map()
let wall=-16,base=5
const hooks={wire:Array(5).fill(Infinity),band:[Infinity]}
for(let i=0;i<indices.length;i+=3){
 const offset=indices[i]*stride,key=data[offset+11]
 const label=marks.findLast(m=>m.start<=Math.floor(indices[i]/4)).name
 if(label!=='pegs'&&key!==M.twill.id&&key!==M.rubber.id)continue
 if(label==='hem')continue // raised stitching passes through the cloth
 const v=[0,1,2].map(j=>{
    const ix=indices[i+j]*stride
    const p=Array.from(data.slice(ix,ix+3))
    wall=Math.min(p[0],wall)
    base=Math.min(p[1],base)
    if((label==='wire'||label==='band')&&p[1]>=2.052&&p[0]>=-17.324&&p[0]<=-17.183){
      const line=label==='wire'?-2.806:-2.158
      const gap=Math.hypot(p[1]-2.052,p[2]-line)-.014
      const ix=label==='wire'?Math.min(4,Math.max(0,Math.round((p[0]+17.312)/.0281))):0
      hooks[label][ix]=Math.min(hooks[label][ix],gap)
    }
    const k=p.join(':')
    if(!points.has(k))points.set(k,p)
    return points.get(k)
 })
 const min=[0,1,2].map(k=>Math.min(...v.map(p=>p[k])))
 const max=[0,1,2].map(k=>Math.max(...v.map(p=>p[k])))
 list.push({id:Math.floor(indices[i]/4),v,min,max,label})
}
const pairs={},extent={}
let hits=0,scanned=0
list.sort((a,b)=>a.min[1]-b.min[1])
for(let i=0;i<list.length;i++){
   const p=list[i]
   for(let j=i+1;j<list.length&&list[j].min[1]<=p.max[1];j++){
     const q=list[j]
     if(p.label==='pegs'&&q.label==='pegs')continue
     scanned++
     if(!collision(p,q))continue
     const key=[p.label,q.label].sort().join(' vs ')
     const a=extent[key]??={y:[],z:[],item:[]}
     a.y.push(p.min[1],q.min[1]);a.z.push(p.min[2],q.min[2]);a.item.push(p.id,q.id)
     pairs[key]=(pairs[key]||0)+1
     hits++
   }
}
const range=a=>[+Math.min(...a).toFixed(4),+Math.max(...a).toFixed(4)]
for(const [key,{y,z,item}] of Object.entries(extent))console.log(key,pairs[key],range(y),range(z),range(item))
console.log({scanned,triangles:list.length,hits,wall,base,
   gapMM:Object.values(hooks).flat().map(m=>+(m*1000).toFixed(3))})
assert.equal(hits,0)
assert(wall>=-17.365&&base>.65)
assert(Object.values(hooks).flat().every(m=>m>-.0005&&m<.0017))
