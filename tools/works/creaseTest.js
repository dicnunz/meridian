import {sub,cross,dot} from '../../src/works/casting.js'
function crosses(a,b,c,d,e){
 const ab=sub(b,a),u=sub(d,c),v=sub(e,c)
 const h=cross(ab,v),t=sub(a,c)
 const det=dot(u,h)
 if(Math.abs(det)<1e-13)return false
 const f=dot(t,h)/det
 if(f<0||f>1)return false
 const q=cross(t,u)
 const g=dot(ab,q)/det
 if(g<0||g+f>1)return false
 const k=dot(v,q)/det
 return k>.00001&&k<.99999
}
export function collision(a,b){
 if(a.v.some(v=>b.v.includes(v)))return false
 for(let i=0;i<3;i++){
   if(a.min[i]>b.max[i]||a.max[i]<b.min[i])return false
 }
 for(let i=0;i<3;i++){
   if(crosses(a.v[i],a.v[(i+1)%3],...b.v)||crosses(b.v[i],b.v[(i+1)%3],...a.v))return true
 }
 return false
}
