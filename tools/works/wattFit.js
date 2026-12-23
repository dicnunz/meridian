import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {construct} from '../../src/works/design.js'
import {Casting,stride} from '../../src/works/casting.js'
import {plumb} from '../../src/works/delivery.js'
import {engines} from '../../src/works/engines.js'
import {matrices,names as moves} from './wattTravel.js'
import {watt as W} from '../../src/works/wattPlan.js'
import {circuits} from '../../src/works/circuits.js'
import {typography} from '../../src/works/indicators.js'
import {prepareMotion} from '../../src/works/crank.js'
import {bearings} from '../../src/works/bounds.js'
import assert from 'node:assert/strict'
const dir='qa/works/tmp/checkMotion'
mkdirSync(dir,{recursive:true})
const exe='/tmp/mechanical-contact3'
const count=+(process.argv[2]||16)
execFileSync('g++',['-Wall','-Wextra','-std=c++20','-O3','-ffast-math','-fopenmp',
 '-I'+(process.env.EMBREE_INCLUDE||'/tmp/meridian-embree/usr/include'),'tools/works/contactMotion.cpp','-o',exe,'-l:libembree4.so.4'])
const g=new Casting()
const parts=process.argv.includes('--all')?construct():(()=>{
  engines(g);plumb(g);circuits(g);typography(g)
  const units=g.finish()
  prepareMotion(units)
  return units
})()
const group={0:0,2:1,11:2,13:3,14:4,15:6,16:8,17:10}
function triangles(n){
 const z=bearings[n]
 const chunks=[]
 let seen=0
 for(const [id,m] of parts.entries()){
   if(m.options.glass||m.options.liquid||m.options.custody)continue
   const {data,indices}=m
   let out=new Float32Array(indices.length*4),tag=new Uint32Array(out.buffer),at=0
   for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*stride,b=indices[i+1]*stride,c=indices[i+2]*stride
      const kind=m.options.animated?Math.round(-data[a+12]):0
      if(group[kind]===undefined)continue
      const side=kind>=14&&kind<=16?+(data[a]>W.x):0
      if(Math.max(data[a],data[b],data[c])< -7.68||Math.min(data[a],data[b],data[c])> -6.021)continue
      if(Math.max(data[a+2],data[b+2],data[c+2])<z-.716||
         Math.min(data[a+2],data[b+2],data[c+2])>z+.716)continue
      if(Math.max(data[a+1],data[b+1],data[c+1])<2.674||Math.min(data[a+1],data[b+1],data[c+1])>6.58)continue
      tag[at++]=group[kind]+side;tag[at++]=id;tag[at++]=Math.floor(indices[i]/4)
      for(let v of [a,b,c]){out[at++]=data[v];out[at++]=data[v+1];out[at++]=data[v+2]-z}
   }
   if(at)chunks.push(Buffer.from(out.buffer,0,at*4))
   seen+=at/12
 }
 return {chunks,seen}
}
let collisions=0
{
  const n=0,steps=count
  const track=new Float32Array(Array.from({length:steps},(_,k)=>matrices(k*.3,(k%31)/30)).flat())
  const {chunks,seen}=triangles(n)
  const bytes=Buffer.concat([Buffer.from(new Uint32Array([seen|0x80000000,11,steps]).buffer),Buffer.from(track.buffer),...chunks])
  const txt=execFileSync(exe,{input:bytes,encoding:'utf8',env:{...process.env,OMP_NUM_THREADS:process.env.OMP_NUM_THREADS||'3'}})
  const [head,...pairs]=txt.trim().split('\n')
  const z=bearings[n]
  const reports=[]
  console.log(n,steps,'phases',seen,'triangles',head,pairs.length,'pairs')
  for(let pair of pairs){
     const [i,j,a,b,n,tick,f,h,depth,x,y,u,...bb]=pair.split(' ').map(Number)
     const motion=moves[i]+' ↔ '+moves[j]
     const q={motion,sources:[parts[a].name,parts[b].name],n,tick,f,h,depth,at:[x,y,u],bb}
     console.log(motion,parts[b].name,n,'at',x,y,u,'faces',f,h)
     reports.push(q)
  }
  writeFileSync(dir+'/governor.json',JSON.stringify({head,steps,z,reports},null,2))
  collisions+=pairs.length
}
if(process.argv.includes('--strict'))assert.equal(collisions,0)
