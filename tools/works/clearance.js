import {construct} from '../../src/works/design.js'
import {stockRoom} from '../../src/works/locker.js'
import {kit} from '../../src/works/floorplan.js'
import {stride} from '../../src/works/casting.js'
import {statSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {shoreline,apron,loft} from '../../src/works/bounds.js'
import {westLip,eastLip,gateN,footway} from '../../src/works/pierWay.js'
import {footLevel} from '../../src/works/walkways.js'
import {pumpBlocks} from '../../src/works/yardstick.js'
import assert from 'node:assert/strict'
const src='tools/works/clearance.cpp',target=join(tmpdir(),'meridian-clearance-test')
if(!existsSync(target)||statSync(target).mtimeMs<statSync(src).mtimeMs)
 execFileSync('g++',['-O3','-Wall','-Wextra','-std=c++20','-fopenmp','-I'+(process.env.EMBREE_INCLUDE||'/tmp/meridian-embree/usr/include'),src,'-o',target,'-l:libembree4.so.4'])
const rooms=construct().filter(p=>!p.options.liquid)
const bytes=readFileSync('assets/rigging.dat')
const stock=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
const groups=kit.flatMap(([name,list])=>list.map((a,i)=>[name+'-'+a[0]+i,[a]]))
const models=rooms.concat(stockRoom(stock,groups))
const points=[]
const step=+(process.argv[2]||.117)
for(let z=-31.772;z<40.22;z+=step)for(let x=-20.321;x<apron.east;x+=step){
 const walk=[footLevel(x,z,1.72)],top=footLevel(x,z,loft+1.72)
 if(top>0&&top!==walk[0])walk.push(top)
 for(let y of walk){
   const ok=!pumpBlocks(shoreline.x+x,shoreline.y+y+1.72,shoreline.z+z,.28)
   if(ok)points.push(x,y,z)
 }
}
// Walk the actual curved, graded plank surfaces. A wider rectangular
// mask would place test bodies in the lake beyond the rail.
let deckSamples=0
for(let x=westLip;x<eastLip;x+=step)for(let z=gateN;z<2.414;z+=step){
 const y=footway(x,z)
 if(y===null||pumpBlocks(shoreline.x+x,shoreline.y+y+1.72,shoreline.z+z,.28))continue
 points.push(x,y,z)
 deckSamples++
}
console.log('gangway standing points',deckSamples)
assert(deckSamples*step*step>28)
const n=points.length/3
const data=[Buffer.from(new Uint32Array([models.length,n]).buffer)]
for(const m of models){
 const q=new Float32Array(3*m.count*(m.options.custody?1:4))
 for(let j=0,h=0;j<m.data.length;j+=stride){
    q[h++]=m.data[j];q[h++]=m.data[j+1];q[h++]=m.data[j+2]
 }
 const f=new Uint32Array(m.indices.subarray(0,m.options.levels?.[0]||m.indices.length))
 data.push(Buffer.from(new Uint32Array([q.length/3,f.length/3]).buffer),Buffer.from(q.buffer),Buffer.from(f.buffer))
}
data.push(Buffer.from(new Float32Array(points).buffer))
const output=execFileSync(target,[],{input:Buffer.concat(data),maxBuffer:n*12+16384,env:{...process.env,OMP_NUM_THREADS:'4'}})
assert(output.length===n*12)
const report={},hits=[]
for(let j=0;j<n;j++){
 const kind=output.readUInt32LE(j*12)
 if(!kind)continue
 const hit=output.readUInt32LE(j*12+4),step=output.readFloatLE(j*12+8)
 const o=points.slice(j*3,j*3+3).map(a=>+a.toFixed(3))
 const group=(kind===1?'body ':kind===2?'side ':'')+(kind===3?'fall':models[hit].name)
 hits.push([group,...o,+step.toFixed(3)])
 let box=report[group]??={min:o.slice(),max:o.slice(),n:0,step:0}
 box.n++
 box.step=Math.max(box.step,+step.toFixed(3))
 for(let i=0;i<3;i++){
   box.min[i]=Math.min(box.min[i],o[i])
   box.max[i]=Math.max(box.max[i],o[i])
 }
}
console.log(n,'standing points,',hits.length,'reportable contacts')
for(const [k,v] of Object.entries(report).sort((a,b)=>b[1].n-a[1].n))console.log(k,v.n,v.min.join(','),'to',v.max.join(','),'step',v.step)
writeFileSync('qa/works/tmp/clearance.json',JSON.stringify({n,step,hits,report}))
if(process.argv.includes('--strict'))assert.equal(hits.length,0)
