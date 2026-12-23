// Gather the matching vertices of all four presses. Only the paint and
// the mounting height of their surroundings may differ. Calculate the
// light curve once per moving vertex, in its own local reference frame.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {frames} from './jig.js'
import {construct} from '../../src/works/design.js'
import {stride} from '../../src/works/casting.js'
import {bearings} from '../../src/works/bounds.js'
import {benchLamp} from '../../src/works/addresses.js'
import {motionCodes} from '../../src/works/crank.js'

const phases=+(process.argv[2]||36), rays=+(process.argv[3]||64)
const dir='qa/works/tmp/journals'
mkdirSync(dir,{recursive:true})
const exe='/tmp/intake-journals'
const parts=construct()
const z=bearings[0]
const digest=createHash('sha256')
const chunks=[]
const counts=[]
for(const [i,name] of motionCodes.slice(0,6).entries()){
 const part=parts.find(p=>p.name===name),a=part.data
 const n=part.count
 const b=new Float32Array(n*10)
 const cursor=new Uint32Array(4)
 for(let j=0;j<a.length;j+=stride){
   const id=Math.round((a[j+13]-z)/9.6),p=cursor[id]++*10
   assert.equal(-a[j+12],i+1)
   if(id){
      assert.equal(b[p],i+1,name+' motion tag')
      for(let u=0;u<6;u++){
        const value=a[j+u]-(u===2?bearings[id]:0)
        assert(Math.abs(b[p+1+u]-value)<.0000032,name+' shape '+u+' '+id+' '+p+' '+value+' '+b[p+1+u])
      }
      continue
   }
   b[p]=i+1
   const s=j-j%(4*stride)
   for(let u=0;u<3;u++){
      b[p+1+u]=a[j+u]-(u===2?z:0)
      b[p+4+u]=a[j+3+u]
      b[p+7+u]=.25*(a[s+u]+a[s+u+stride]+a[s+u+stride*2]+a[s+u+stride*3])-a[j+u]
   }
 }
 for(let k=0;k<4;k++)assert.equal(cursor[k],n,name+' station '+k)
 counts.push(n)
 chunks.push(Buffer.from(b.buffer))
 digest.update(chunks.at(-1))
}
const faces=[]
let triangles=0
for(let part of parts){
 if(part.options.glass||part.options.liquid||part.options.custody)continue
 const {data:d,indices:a}=part
 const out=new Float32Array(a.length*4),tag=new Uint32Array(out.buffer)
 let size=0
 for(let i=0;i<a.length;i+=3){
    const q=a[i]*stride,r=a[i+1]*stride,s=a[i+2]*stride
    const kind=part.options.animated?-d[q+12]:0
    if(kind>6||kind<0)continue
    if(Math.max(d[q],d[r],d[s])<-9.42||Math.min(d[q],d[r],d[s])>2.13)continue
    if(Math.min(d[q+1],d[r+1],d[s+1])>9.179||Math.max(d[q+1],d[r+1],d[s+1])<-1.331)continue
    if(Math.max(d[q+2],d[r+2],d[s+2])<z-4.373||Math.min(d[q+2],d[r+2],d[s+2])>z+4.373)continue
    tag[size++]=kind;tag[size++]=0;tag[size++]=0
    for(let j of [q,r,s]){
       out[size++]=d[j];out[size++]=d[j+1];out[size++]=d[j+2]-z
    }
 }
 triangles+=size/12
 if(size)faces.push(Buffer.from(out.buffer,0,size*4))
}
const vertices=counts.reduce((a,b)=>a+b,0)
const lamp=new Float32Array(benchLamp.slice(0,2).flatMap(l=>[l.x,l.y,l.z-z,l.r]))
const tag=digest.digest('hex')
const report={counts,vertices,triangles,tag,lamps:[...lamp]}
console.log(report)
if(process.argv.includes('--check')){
   const val=readFileSync('assets/journal.bin')
   const metadata=JSON.parse(readFileSync('tools/works/journals.json'))
   const {hash,...rest}=metadata
   assert.deepEqual(rest,report)
   assert.equal(val.length,vertices*12+32)
   assert.equal(createHash('sha256').update(val).digest('hex'),hash)
}else{
   execFileSync('g++',['-Wall','-Wextra','-std=c++20','-O3','-ffast-math','-fopenmp',
     '-I'+(process.env.EMBREE_INCLUDE||'/tmp/meridian-embree/usr/include'),'tools/works/journals.cpp','-o',exe,'-l:libembree4.so.4'])
   const input=Buffer.concat([Buffer.from(new Uint32Array([vertices,triangles,phases,rays]).buffer),Buffer.from(lamp.buffer),
      Buffer.from(frames(0,phases).buffer),...chunks,...faces])
   const raw=execFileSync(exe,{input,env:{...process.env,OMP_NUM_THREADS:process.env.OMP_NUM_THREADS||'4'},
       stdio:['pipe','pipe','inherit'],maxBuffer:12*vertices})
   assert.equal(raw.length,12*vertices)
   const head=new Uint32Array([3193614,vertices,...counts])
   const pack=Buffer.concat([Buffer.from(head.buffer),raw])
   writeFileSync(dir+'/journal.bin',pack)
   report.hash=createHash('sha256').update(pack).digest('hex')
   if(process.argv.includes('--install')){
     writeFileSync('assets/journal.bin',pack)
     writeFileSync('tools/works/journals.json',JSON.stringify(report,null,2)+'\n')
   }
}
