import {construct} from '../../src/works/design.js'
import {stride} from '../../src/works/casting.js'
import {M} from '../../src/works/material.js'
import {views} from './views.js'
import {spawnSync,execFileSync} from 'node:child_process'
import {readFileSync,existsSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const source='tools/works/overlaps.cpp'
const target=join(tmpdir(),'haven-visible-faces')
if(!existsSync(target)||statSync(target).mtimeMs<statSync(source).mtimeMs)
 execFileSync('g++',['-O3','-Wall','-Wextra','-I'+(process.env.EMBREE_INCLUDE||'/tmp/meridian-embree/usr/include'),'-std=c++20','-fopenmp',source,'-l:libembree4.so.4','-o',target])
const parts=construct().filter(a=>!a.options.glass&&!a.options.liquid)
const section=process.argv[2]||'*'
const width=+process.argv[3]||390
const selected=section==='*'?Object.keys(views):section.split(',')
const total=parts.reduce((k,v)=>k+v.count,0)
const data=new Float32Array(3+12*total+7*selected.length)
new Uint32Array(data.buffer).set([total,selected.length,width])
let k=3
const names=Object.keys(M)
for(let a of parts){
 a.start=(k-3)/12
 for(let j=0;j<a.data.length;j+=stride){
   data[k++]=a.data[j];data[k++]=a.data[j+1];data[k++]=a.data[j+2]
 }
}
for(const key of selected){
 const [eye,aim,fov]=views[key]
 data.set([...eye,...aim,fov],k)
 k+=7
}
assert(k===data.length)
const result=spawnSync(target,[],{input:Buffer.from(data.buffer),encoding:'utf8',env:{...process.env,OMP_NUM_THREADS:'4'},maxBuffer:16000000})
assert.equal(result.status,0,result.stderr)
const [summary,...rest]=result.stdout.trim().split('\n').map(str=>str.split(' ').map(Number))
const [tested,seen,same]=summary
const part=id=>parts.findLast(a=>a.start<=id)
function info(id){
 const p=part(id)
 const i=id-p.start,namestr=names[Math.round(p.data[4*i*stride+11])]
 const t=3+id*12
 const b=data.subarray(t,t+12)
 const pos=[0,1,2].map(a=>.25*(b[a]+b[a+3]+b[a+6]+b[a+9]))
 return {part:p.name,id:i,material:namestr,center:pos.map(t=>+t.toFixed(4))}
}
const list=rest.map(([hits,i,j,v])=>({hits,a:info(i),b:info(j),view:selected[v]}))
list.sort((a,b)=>b.hits-a.hits)
console.log({tested,seen,same,pairs:list.length,ppm:Math.round(same*1e6/seen)})
const groups=new Map()
for(let {hits,a,b} of list){
 const key=[a.part,a.material,b.part,b.material].join(' ')
 groups.set(key,(groups.get(key)||0)+hits)
}
console.log([...groups].sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,h])=>h+' '+k).join('\n'))
for(let {hits,a,b,view} of list.slice(0,12))console.log(hits,view,a.part,a.id,a.material,a.center.join(','),b.part,b.id,b.material,b.center.join(','))
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify({tested,seen,same,list},null,1))
