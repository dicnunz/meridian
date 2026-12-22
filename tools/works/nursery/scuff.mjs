// Replay the same path and isolated contacts against the actual
// settling-bed scan and windrows. Check all five LOD columns.
import {strict as assert} from 'node:assert'
import {execFileSync} from 'node:child_process'
import {Vector3} from 'three'
import {RippleField} from '../../../src/works/filmFlow.js'
import {scuff} from '../../../src/works/scuff.js'
import {windrows,obstructed} from '../../../src/works/drift.js'
import {hedgeGeometry} from '../../../src/works/leaves.js'
import {windowGroups} from '../../../src/works/sight.js'
import {tubEdge} from '../../../src/works/beds.js'
import {contours} from '../../../src/works/venation.js'
const image=execFileSync('ffmpeg',['-v','error','-threads','1','-i','assets/cistern.webp','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:1<<24})
const film=new RippleField(image)
const options={leaf:true,drift:true,blade:'herbarium'}
const sun=new Vector3(.861,.548,-.491).normalize()
function court(level=0,bed=film){
 const parts=windowGroups([{name:'loam',data:windrows(),options}])
 return scuff(parts.map(p=>({userData:{options:p.options},geometry:hedgeGeometry(p)})),bed,{},level)
}
const eye=new Vector3(4.718,1.72,18.934)
let stations=0,highest=0,bottom=1e9,settleError=0
const sample=p=>{
 const a=p.buffer.array,i=p.k
 const A=new Vector3().fromArray(a,i+4)
 const B=new Vector3().fromArray(a,i+8)
 const N=A.clone().cross(B)
 assert(Math.abs(A.dot(B))<1e-5&&Math.abs(N.length()-1)<1e-5)
 assert(!tubEdge(p.x,p.y,p.z,.687*p.len))
 assert.equal(obstructed(p.x,p.z,.687*p.len),false)
 let lowest=Infinity
 for(let j=p.first;j<p.first+132;j+=4){
   for(let k=0;k<=4;k++){
      const x=contours[j]+(contours[j+1]-contours[j])*.25*k
      const r=Math.abs(x-contours[j+3])*p.wide
      const t=contours[j+2],age=a[i+11]
      const d=(.011+.093*age+.028*Math.sin(p.phase))*t*t+.022*t
      const offset=Math.max(0,r*r*(.082+.378*age)+r*(.042+.133*age)+d)
      const y=a[i+1]+(A.y*x*p.wide+B.y*t+N.y*offset)*p.len
      assert(y>.000737,'floor penetration')
      lowest=Math.min(y,lowest)
      highest=Math.max(y,highest)
      bottom=Math.min(y,bottom)
      stations++
   }
 }
 if(!p.y)settleError=Math.max(settleError,lowest)
}
const field=court()
field.update(eye,3.919,0,sun)
const raw=field.shade.field
assert(raw.some((v,i)=>i%2===0&&v>119))
assert(raw.some((v,i)=>i%2===1&&v>195))
for(let p of field.rows)sample(p)
let active=0
field.contact(4.687,18.626,0,1,4,4.23)
let frames=[]
for(let i=0;i<161;i++){
 const start=performance.now()
 field.update(eye,4+i/120,0,sun)
 frames.push(performance.now()-start)
 active=Math.max(active,field.active.size)
 for(let p of field.active)sample(p)
}
assert(active>2)
assert.equal(field.active.size,0)
for(let p of field.rows)sample(p)
console.log({total:field.rows.length,active,highest,bottom,settleError,stations,stats:field.stats})
const at=(a,u)=>Number(a.sort((a,b)=>a-b)[Math.floor((a.length-1)*u)].toFixed(3))
console.log('kick: update ms, median, 95th, max',at(frames,.5),at(frames,.95),at(frames,1))
const step=(fps,storm)=>{
 const q=court(2)
 let count=0
 const e=new Vector3(3.481,1.72,24.18)
 let tim=[],n=0
 for(let i=0;i<=fps*9;i++){
    const t=i/fps
    e.z=24.18-t*2.393
    if(count<24&&t>=.153+count*.319){
      q.contact(e.x+(count%2?-.096:.096),24.18-(.153+count*.319)*2.393,0,[1,-1][count%2],.153+count*.319,2.393)
      count++
    }
    const start=performance.now()
    q.update(e,t,storm,sun)
    tim.push(performance.now()-start)
    n=Math.max(n,q.active.size)
    for(let p of q.active)sample(p)
 }
 console.log('walk',storm,fps,q.stats,n,at(tim,.5),at(tim,.95),at(tim,1))
 return q
}
for(let weather of [0,1]){
 const slow=step(24,weather),fast=step(144,weather)
 let diff=0,any=0
 for(let i=0;i<slow.rows.length;i++){
   const a=slow.rows[i],b=fast.rows[i]
   const d=Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)
   if(d>.0001)any++
   diff=Math.max(diff,d)
 }
 assert.equal(diff,0)
 console.log('divergence',diff,any)
}
const kick=wet=>{
 const f=court(2,{wet:()=>wet})
 const row=f.rows.find(p=>p.x>4.6&&p.x<4.84&&p.z>18.4&&p.z<18.9)
 const x=row.x,z=row.z
 f.update(eye,1,0,sun)
 f.contact(x,z,.12,1,1.01,4.21)
 f.update(eye,1.115,0,sun)
 const h=row.y
 f.update(eye,2.94,0,sun)
 assert.equal(f.active.size,0)
 return [Math.hypot(x-row.x,z-row.z),h]
}
const dry=kick(0),wet=kick(1)
assert(dry[1]>.11)
assert.equal(wet[0],0)
console.log({dry,wet})
