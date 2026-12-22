import {C,hash,setHeightMap,ground,floor,developed,wrap,crop,lane,Z} from '../../src/land.js'
import {fieldHedges,margins,coppice,approachWood} from '../../src/valley/belt.js'
import {field} from '../../src/fields.js'
import {pasture} from '../../src/range.js'
import {bySiding,factoryWay,sidingLift} from '../../src/works/approach.js'
import {serviceWay} from '../../src/works/road.js'
import {M} from '../../src/works/material.js'
import {Casting,stride} from '../../src/works/casting.js'
import {shoreline as E} from '../../src/works/bounds.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
setHeightMap(fs.readFileSync(process.argv[2]||'/tmp/heights'))
const size=C/512,counts=new Map(),raw=new Map()
const {abs,round,max,min}=Math
let lines=0,error=0,cost=[]
const toKey=([x,z,w,t])=>[round(wrap(x)*1000),round(z*1000),round(w*1000),t].join(',')
function tile(a,b,stream=true,m=size){
 const x=a*size,z=b*size,pts=[]
 if(stream)margins(x,z,m,(u,v,i,j,along)=>{
    const q=field(u,v)[+along]
    const diff=abs(q-round(q))
    error=max(diff,error)
    assert(diff<.0014)
    lines++
 })
 for(const generator of [fieldHedges,coppice,approachWood]){
   const start=performance.now()
   generator(x,z,m,(a,b,w,t)=>{
      assert(a>=x&&a<x+m&&b>=z&&b<z+m)
      const key=generator.name
      if(!stream){pts.push([a,b,w,t]);return}
      raw.set(key,(raw.get(key)||0)+1)
      if(abs(lane(a,b))<7.35||abs(b-Z*round(b/Z))<7.35||ground(a,b)<1) return
      if(pasture(a,b,1.4)||developed(a,b,3)||crop(a,b))return
      assert(!bySiding(a,b,3))
      counts.set(key,(counts.get(key)||0)+1)
   })
   if(stream&&generator===fieldHedges)cost.push(performance.now()-start)
 }
 return pts.map(toKey).sort()
}
for(let i=-8;i<9;i++)for(let j=-148;j<=-134;j++)tile(i,j)
for(let i=0;i<307;i++)tile(Math.floor(hash(i,0,168)*512)-256,Math.floor(hash(i,1,168)*542)-271)
for(let i of [-161,-68,0,154,254]){
 for(let j of [-212,-28,37,108,212]){
   const one=tile(i,j,false)
   assert.deepEqual(one,tile(i+512,j,false))
   const two=[]
   for(let s=0;s<2;s++)for(let t=0;t<2;t++)two.push(...tile(i+s*.5,j+t*.5,false,size*.5))
   assert.deepEqual(one,two.sort())
 }
}
console.log('field layout',lines,error,'hedges per cell sort ms',cost.sort((a,b)=>a-b)[cost.length>>1],cost[Math.floor(cost.length*.95)])
console.log('raw',Object.fromEntries(raw),'filtered',Object.fromEntries(counts))
const g=new Casting()
serviceWay(g)
const [road]=g.finish()
const data=road.data
let peak=0,mean=0,number=0
for(let j=0;j<data.length;j+=stride){
 assert(Number.isFinite(data[j+1]))
 if(data[j+11]!==M.pitch.id||data[j+7]*2.25<6)continue
 const x=data[j]+E.x,z=data[j+2]+E.z
 const delta=abs(data[j+1]+E.y-floor(x,z))
 peak=max(peak,delta)
 mean+=delta;number++
 assert(data[j+4]>.966)
}
let hubs=0
for(let s of factoryWay.slice(2,-1))for(let d=-3;d<3;d+=.1){
 const x=s.x-s.v*d,z=s.z+s.u*d
 assert(sidingLift(x,z)>.052)
 hubs++
}
console.log('lane tests',hubs,'support',number,'absolute mean vertical error',mean/number,'peak',peak)
assert(mean/number<.003)
assert(peak<.012)
