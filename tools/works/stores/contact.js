import {construct} from '../../../src/works/design.js'
import {stockRoom} from '../../../src/works/locker.js'
import {kit} from '../../../src/works/floorplan.js'
import {stride} from '../../../src/works/casting.js'
import {statSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const src='tools/works/stores/contact.cpp',target=join(tmpdir(),'meridian-shelf-support')
if(!existsSync(target)||statSync(target).mtimeMs<statSync(src).mtimeMs)
 execFileSync('g++',['-O3','-Wall','-Wextra','-std=c++20','-I'+(process.env.EMBREE_INCLUDE||'/tmp/meridian-embree/usr/include'),src,'-o',target,'-l:libembree4.so.4'])
const parts=construct().filter(p=>!p.options.liquid)
// Test the small fittings in both directions. A socket or a shim can
// pass entirely through the middle of a low-poly supporting surface
// without ever contacting one of that surface's three edges.
const handheld=parts.filter(p=>['toolSteel','repairLine','restore'].includes(p.name))
const rooms=parts.filter(p=>!handheld.includes(p))
const bytes=readFileSync('assets/rigging.dat')
const stock=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
const groups=kit.flatMap(([name,list])=>list.map((a,i)=>[name+'-'+a[0]+i,[a]]))
const goods=stockRoom(stock,groups).concat(handheld)
const all=rooms.concat(goods)
const data=[Buffer.from(new Uint32Array([all.length,rooms.length]).buffer)]
for(let [i,m] of all.entries()){
  const q=new Float32Array(3*m.count*(m.options.custody?1:4))
  for(let j=0,h=0;j<m.data.length;j+=stride){
    q[h++]=m.data[j];q[h++]=m.data[j+1];q[h++]=m.data[j+2]
  }
  const f=new Uint32Array(m.indices.subarray(0,m.options.levels?.[0]||m.indices.length))
  assert(f.every(k=>k<q.length/3))
  const wall=new Float32Array(3)
  if(m.options.custody){
    const [name,x,y,z,yaw]=groups[i-rooms.length][1][0]
    if(['hose','fuses','handset'].includes(name)){
       wall[0]=-Math.sin(yaw*Math.PI/180)
       wall[2]=-Math.cos(yaw*Math.PI/180)
    }
  }
  data.push(Buffer.from(new Uint32Array([q.length/3,f.length/3]).buffer),Buffer.from(wall.buffer),Buffer.from(q.buffer),Buffer.from(f.buffer))
}
const output=execFileSync(target,[],{input:Buffer.concat(data),maxBuffer:2e7,encoding:'utf8'})
const summary={unsupported:[],intersected:[],contacts:[]}
for(const row of output.trim().split('\n')){
 const [op,x,y,n,...pt]=row.split(' ')
 if(op==='n'){summary.tested=+x;continue}
 const a=all[x]?.name,b=all[y]?.name
 if(op==='s'){
   const r=[a,b,+n]
   summary.contacts.push(r)
   if(!b||+n>.0061)summary.unsupported.push(r)
 }else if(op==='h')summary.intersected.push([a,b,+n,pt.map(Number)])
}
console.log(summary.tested+' edges tested on '+goods.length+' objects, '+summary.unsupported.length+' without support, '+summary.intersected.length+' penetration reports')
for(let row of summary.unsupported)console.log('lift',...row)
for(let row of summary.intersected)console.log('edge',...row)
writeFileSync('qa/works/tmp/support.json',JSON.stringify(summary,null,2))
if(process.argv.includes('--strict')){
 assert.equal(summary.unsupported.length,0)
 assert.equal(summary.intersected.length,0)
}
