import {linePath} from '../../src/works/line.js'
import {blend,sub,dot,mag} from '../../src/works/casting.js'
import assert from 'node:assert/strict'

// Exact distance of two finite segments. Test the four boundary
// minima as well as the free solution on the two supporting lines.
const clip=x=>Math.max(0,Math.min(1,x))
function distance(a,b,c,d) {
 const u=sub(b,a),v=sub(d,c),w=sub(a,c)
 const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w)
 const det=A*C-B*B
 const at=(s,t)=>mag(sub(blend(a,b,s),blend(c,d,t)))
 let m=Math.min(at(0,clip(E/C)),at(1,clip((E+B)/C)),at(clip(-D/A),0),at(clip((B-D)/A),1))
 if(det>1e-18){
   const s=(B*E-C*D)/det,t=(A*E-B*D)/det
   if(s>=0&&s<=1&&t>=0&&t<=1)m=Math.min(m,at(s,t))
 }
 return m
}
const {path,r,first}=linePath()
let total=0,tightest=1,closest=[],pairs=0
const s=[0]
for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i]
 assert(b[1]>=r-1e-8)
 total+=mag(sub(b,a))
 for(let j=i-2;j>0;j--){
    if(total-mag(sub(b,a))-s[j]<.095)continue
    const d=distance(path[j-1],path[j],a,b)
    pairs++
    if(d<tightest){tightest=d;closest=[j,i]}
 }
 s.push(total)
}
const contacts=path.slice(first).filter(p=>p[1]>r*2.9)
console.log(total.toFixed(3)+' m, '+pairs+' segment pairs. '+contacts.length+' samples supported by underlying turns, minimum clearance '+(1000*(tightest-r*2)).toFixed(3)+' mm at '+closest)
assert(contacts.length>=2)
assert(tightest>=r*2,'Hose intersection')
assert(tightest<r*2+.003,'Unsupported tail')
