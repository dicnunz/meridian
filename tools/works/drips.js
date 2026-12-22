import {construct} from '../../src/works/design.js'
import {stride} from '../../src/works/casting.js'
import {weeps} from '../../src/works/seepage.js'
import {stockRoom} from '../../src/works/locker.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const model=readFileSync('assets/rigging.dat')
const parts=construct().concat(stockRoom(new Uint16Array(model.buffer,model.byteOffset,model.length/2)))
function line(x,z){
 const hits=[]
 for(const {name,options,data} of parts){
   if(options.liquid)continue
   const face=(a,b,c)=>{
     const u=data[a],v=data[a+2]
     const dx=data[b]-u,dz=data[b+2]-v,kx=data[c]-u,kz=data[c+2]-v
     const det=dx*kz-dz*kx
     if(Math.abs(det)<1e-12)return
     const e=((x-u)*kz-(z-v)*kx)/det
     if(e< -1e-6||e>1.000001)return
     const f=(dx*(z-v)-dz*(x-u))/det
     if(f< -1e-6||f+e>1.000001)return
     const y=(1-e-f)*data[a+1]+e*data[b+1]+f*data[c+1]
     if(y>-.0003)hits.push({name,y})
   }
   for(let a=0;a<data.length;a+=stride*4){
     const b=a+stride,c=b+stride,d=c+stride
     if(x<Math.min(data[a],data[b],data[c],data[d])||x>Math.max(data[a],data[b],data[c],data[d])||
      z<Math.min(data[a+2],data[b+2],data[c+2],data[d+2])||z>Math.max(data[a+2],data[b+2],data[c+2],data[d+2]))continue
     face(a,b,c);face(a,c,d)
   }
 }
 return hits.sort((a,b)=>a.y-b.y)
}
let failures=0
for(const d of weeps){
 const hits=line(d.x,d.z)
 const first=hits.find(q=>q.y>.0001)
 const valid=first&&first.name===d.part&&Math.abs(first.y-d.y)<.004&&hits[0]?.name==='tiles'
 if(!valid)failures++
 console.log(d.id,d.x,d.z,d.y.toFixed(4),hits.slice(0,4).map(q=>q.name+'@'+q.y.toFixed(4)).join(' '),valid?'ok':'check')
}
assert.equal(failures,0)
