import {loft as H,shoreline} from './bounds.js'
// Survey lines for the fitters' shop, watch office and both flights of
// stairs. The render mesh and the foot solver use these same dimensions.
export const annex={
 west:-17.616,east:-11.118,end:24.93,door:-14.426,partition:17.68,office:-12.88,
 north:-19.021,south:-15.72,stairHalf:.791,insideCut:7.348,slot:1.006,
 landing:15.682,shed:[7.174,17.681],verge:-17.712
}
export const gallery={west:-10.482,east:-7.889,end:19.638,door:14.4}
export const stair={base:5.04,mid:8.4,flat:9.7,top:13.06,steps:12}
const W=annex,A=stair,G=gallery
const within=(x,l,r,k=0)=>x>l-k&&x<r+k
const clamp=t=>Math.max(0,Math.min(1,t))

// Interpolate along the nosings of each flight. This keeps the eyes on
// a continuous grade, including when walking the stairs backwards.
export const treadHeight=t=>{
 const run=A.mid-A.base,edge=run/(A.steps*2)
 return H*.5*(clamp((t-A.base+edge)/run)+clamp((t-A.flat+edge)/run))
}
export function footLevel(x,z,height){
 if(height==null||x>G.east+.182||Math.abs(z)>25.246)return 0
 const outer=z<0,u=Math.abs(z),c=outer?W.north:W.south
 if((outer||height<4.493||z>=W.insideCut)&&Math.abs(x-c)<W.stairHalf+.122&&within(u,A.base-.17,A.top+.064))return treadHeight(u)
 // The head never reaches the gallery on a jump from the ground floor.
 if(height<4.493)return 0
 if(within(x,W.west-.296,G.west)&&Math.abs(z)<W.end+.17)return H
 if(within(x,G.west-.5,G.east)&&Math.abs(z)<G.end)return H
 if(within(x,-20.197,W.west)&&within(-z,A.top-.034,W.landing))return H
 return 0
}
export function ahead(x,y,z,r){
 if(x>G.east+.215+r||Math.abs(z)>W.end+.69+r||y>7.857)return false
 const over=(l,h,a,b)=>within(x,l,h,r)&&within(z,a,b,r)
 const fence=(a,b,q,w)=>over(a-.042,b+.042,q-.042,w+.042)
 const high=y>4.493
 const s=z<0?-1:1,u=z*s,c=s===1?W.south:W.north
 const d=Math.abs(x-c)
 // The side stringers are continuous barriers alongside the stairs.
 // At the top of the inside flight, a return protects the stairwell.
 if(within(u,A.base,A.top,r)){
   if(d>W.stairHalf-.067-r&&d<W.stairHalf+.079+r&&(!high||s<0||u>W.insideCut-r))return true
   if(d<W.stairHalf+r&&u>A.base+.04&&treadHeight(u)>y-.997)return true
   if(high&&s>0&&within(u,W.insideCut-.13,A.top+.077,r)){
     if(d<W.slot+r&&d>W.slot-.099-r)return true
     if(Math.abs(u-(W.insideCut-.117))<.081+r&&d<W.slot+r)return true
   }
 }
 if(!high){
   if(over(c-.846,c+.846,s<0?-A.top:A.top-.13,s<0?-A.top+.13:A.top)&&y<4.011)return true
   if(Math.abs(x-W.west)<.338+r&&u<W.end+r){
     if(y>2.936||Math.min(u,Math.abs(z+21.6))>1.079-r)return true
   }
   if(Math.abs(u-W.end)<.316+r&&within(x,W.west-.145,W.east,r)){
     if(s>0||Math.abs(x-W.door)>.991-r||y>2.968)return true
   }
   if(Math.abs(z-W.partition)<.133+r&&within(x,W.west,W.east,r)&&
      (Math.abs(x-W.office)>.714-r||y>2.493))return true
   if(over(-20.107,W.west-.097,-W.landing,-A.top+.021))return true
   if(x>W.west&&x<W.east&&y>3.779&&!(d<W.stairHalf&&z>W.insideCut-.33&&z<A.top+.124))return true
 }else{
   if(Math.abs(x-(W.west+.193))<.095+r&&Math.abs(z-12.427)<5.352+r){
     const post=(W.shed[1]-W.shed[0])*.5
     if(Math.abs(Math.abs(z-12.427)-post)<.082+r||Math.abs(z-12.427)<.082+r)return true
   }
   if(fence(G.east-.114,G.east,-G.end,G.end))return true
   if(u>G.end-.179-r&&u<G.end+.094+r&&within(x,G.west,G.east,r))return true
   if(Math.abs(x-W.verge)<.113+r&&u<W.end+r&&!within(-z,A.top+.134,W.landing-.115,-r))return true
   if(Math.abs(u-W.end)<.095+r&&within(x,W.verge,W.east,r))return true
   if(within(x,-20.138,W.verge,r)){
     if(Math.abs(z+W.landing-.114)<.091+r)return true
     if(within(u,A.top,W.landing,r)&&x< -20.011+r)return true
     if(Math.abs(z+A.top+.088)<.096+r&&d>W.stairHalf-.071-r)return true
   }
 }
 return false
}
const coverage=(x,y,z,w,h,d)=>[x+shoreline.x,y+shoreline.y,z+shoreline.z,w,h,d]
const shop=coverage(-14.354,2,0,3.27,2.21,25.12)
const canopy=coverage(-14.41,5.57,12.427,3.381,1.482,5.311)
export function coveredShop(x,y,z){
 if(!within(x,W.west-.193,-10.919)||Math.abs(z)>W.end+.116||y<-.36)return null
 if(y<4.09)return shop
 return y<6.914+.118*(x-W.west)&&within(z,...W.shed)?canopy:null
}
