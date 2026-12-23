// Check the rear-view glass, ball joint and roof bracket against the
// ACTUAL triangulated windscreen in the eight cabin bodies. Units mm.
import {rear,windowLine} from '../../src/motors/cabin/glasshouse.js'
import {spec,Panels} from '../../src/motors/cabin/trim.js'
import assert from 'node:assert/strict'
const {min,max,floor,abs}=Math
function evaluate(k) {
 const P=[]
 for(let j=0;j<=14;j++)for(let i=0;i<=22;i++)P.push(k.pane(i/22,j/14))
 const mesh=[]
 for(let j=0;j<14;j++)for(let i=0;i<22;i++){
    const l=j*23+i
    for(let [A,B,C] of [[l,l+1,l+24],[l,l+24,l+23]]){
       const [x,y,z]=P[A]
       const [u,v,w]=P[B]
       const [a,b,c]=P[C]
       const det=(u-x)*(b-y)-(a-x)*(v-y)
       const nx=((v-y)*(c-z)-(w-z)*(b-y))/det
       const ny=((w-z)*(a-x)-(u-x)*(c-z))/det
       const nn=1/Math.sqrt(1+nx*nx+ny*ny)
       mesh.push([x,y,z,(b-y)/det,(x-a)/det,(y-v)/det,(u-x)/det,nx,ny,nn])
    }
 }
 return (a,b,c)=>{
    for(const [x,y,z,u,v,r,s,X,Y,Z] of mesh){
      const h=u*(a-x)+v*(b-y),t=r*(a-x)+s*(b-y)
      if(min(h,t,1-h-t)< -1e-7)continue
      return ((a-x)*X+(b-y)*Y+c-z)*Z
    }
 }
}
let rows=[]
for(let id=0;id<8;id++){
 const k=windowLine(spec(id))
 const B=new Panels()
 rear(B,spec(id),k)
 const cut=evaluate(k)
 let low=Infinity,miss=0,behind=0,deep=Infinity,layer=Infinity,over=0
 let point=null
 const a=B.positions
 for(let i=0;i<a.length;i+=3){
   const x=a[i],y=a[i+1],z=a[i+2]
   const inside=cut(x,y,z)
   if(inside===undefined){miss++;continue}
   if(inside<0)behind++
   if(inside<low){
      low=inside
      point=[x,y,z].map(Math.round)
   }
   if(B.tints[i/3*4+3]===3){
      deep=min(deep,inside)
      layer=min(layer,Math.atan2(y,-z)*180/Math.PI)
      over=max(over,Math.atan2(y,-z)*180/Math.PI)
   }
 }
 const fix=v=>+v.toFixed(4)
 rows.push({id,total:a.length/3,miss,behind,gap:fix(low),at:point.join(),glass:fix(deep),lower:fix(layer),top:fix(over)})
}
console.table(rows)
if(!process.env.SCAN)for(let r of rows){
   assert(!r.miss&&!r.behind&&r.gap>.08&&r.gap<.4&&r.glass>37)
   assert(r.lower>9&&r.top<27)
}
