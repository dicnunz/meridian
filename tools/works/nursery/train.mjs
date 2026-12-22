// Fit flowers and broad leaves around the supports in the propagation
// line. Only the small integer growth corrections ship in the game.
import {readFileSync,writeFileSync,mkdirSync,openSync,closeSync,writeSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {Casting,stride} from '../../../src/works/casting.js'
import {copperhouse} from '../../../src/works/copperhouse.js'
import {bloom} from '../../../src/works/arum.js'
import {propagate} from '../../../src/works/propagate.js'
import {contours} from '../../../src/works/venation.js'
import {strict as assert} from 'node:assert'
const tmp=process.env.NURSERY||'qa/works/tmp/flora'
mkdirSync(tmp,{recursive:true})
const branch=tmp+'/spring.js'
function geometry(draw,...rest){
 const g=new Casting()
 draw(g,...rest)
 return g.finish().find(u=>u.count>0)
}
const heads=[],shoots=[]
const flowers=geometry(bloom,[],(i,p,a,d,h,start,end)=>heads[i]=[...p,a,d,h,start,end])
const copper=geometry(copperhouse)
const brush=geometry(propagate,new Array(2000).fill([9999]),(i,foot,elbow,root,...args)=>shoots[i]=[...foot,...elbow,...root,...args])
const out=openSync(tmp+'/frame.raw','w')
const data=a=>{
   if(!a.every(Number.isFinite))throw Error('Invalid data')
   const buf=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
   assert.equal(writeSync(out,buf),buf.length)
}
const points=d=>{
 const p=new Float32Array(d.count*12)
 for(let i=0;i<p.length;i++)p[i]=d.data[Math.floor(i/3)*stride+i%3]
 data(p)
}
const tiny=brush.foliage[0][1]
assert.equal(brush.foliage[1][1].length,0,'oversize pinnae')
data(new Uint32Array([heads.length,shoots.length,flowers.count,copper.count,brush.count,tiny.length/16]))
data(contours)
data(new Float32Array(heads.flat()))
data(new Float32Array(shoots.flat()))
points(flowers)
points(copper)
points(brush)
data(tiny)
closeSync(out)

const cmd=process.env.CXX||'g++'
execFileSync(cmd,['-Ofast','-std=c++17','-Wall','-Wextra','-march=native','tools/works/nursery/train.cpp','-o',tmp+'/train'],{stdio:'inherit'})
const input=openSync(tmp+'/frame.raw','r')
const output=openSync(branch,'w')
try{
 execFileSync(tmp+'/train',process.argv.includes('raw')?['raw']:[],{stdio:[input,output,'inherit']})
}finally{closeSync(input);closeSync(output)}
if(process.argv.includes('install')){
 const plan=readFileSync(branch,'utf8')
 assert(plan.startsWith('// Grown by ')&&plan.endsWith(']\n'))
 writeFileSync('src/works/spring.js',plan)
}
