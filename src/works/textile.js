import {M,colour,tone} from './material.js'
import {norm,sub,plus,cross} from './casting.js'
import {cover,towel,sheet} from './folds.js'
import {benchEdge} from './dispatch.js'
const seams=colour(M.cork,0x544532)
// Positions are compressed only after convergence of the cloth, so
// neighbouring quads share the very same millimetre-scale silhouette.
export function net([nx,ny,code]){
 const binary=atob(code)
 const points=new Array((nx+1)*(ny+1))
 const read=i=>((binary.charCodeAt(i)+256*binary.charCodeAt(i+1))<<16>>16)/16000
 for(let i=0;i<points.length;i++)points[i]=[read(6*i),read(6*i+2),read(6*i+4)]
 const p=(i,j)=>points[Math.min(ny,Math.max(0,j))*(nx+1)+Math.min(nx,Math.max(0,i))]
 const normal=(i,j)=>{
   const ds=sub(p(i+1,j),p(i-1,j)),dt=sub(p(i,j+1),p(i,j-1))
   return norm(cross(dt,ds))
 }
 const ns=points.map((q,i)=>normal(i%(nx+1),Math.floor(i/(nx+1))))
 const n=(i,j)=>ns[j*(nx+1)+i]
 const st=(i,j)=>[i/nx,1-j/ny]
 return {nx,ny,n,p,st}
}
export function blanket(g,asset,mat=M.canvas){
 const {nx,ny,n,p,st}=net(asset)
 const at=g.current.count
 g.current.options.net={at,nx,ny}
 const order=(fn,i,j)=>[fn(i,j),fn(i,j+1),fn(i+1,j+1),fn(i+1,j)]
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   g.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),mat,order(n,i,j),order(st,i,j))
 }
 if(g.current.count-at!==nx*ny)throw Error('Degenerate sheet')
 const heavy=mat.id===M.canvas.id
 const r=heavy?.0062:.0021
 const hem=heavy?tone(mat,.718):tone(mat,.796)
 // Sew round the cut edge and turn back the selvage. The tracing
 // follows the actual solved points on each side of a fold.
 let perimeter=[]
 for(let i=0;i<nx;i++)perimeter.push(p(i,0))
 for(let i=0;i<ny;i++)perimeter.push(p(nx,i))
 for(let i=nx;i>0;i--)perimeter.push(p(i,ny))
 for(let i=ny;i>0;i--)perimeter.push(p(0,i))
 perimeter.push(p(0,0))
 g.sweep(perimeter,r,hem,6)
 if(heavy){
   for(const j of [1,ny-1]){
     for(let k=0;k<=4;k++){
       const i=1+Math.round((nx-2)*k/4)
       const q=p(i,j),axis=n(i,j)
       g.rod(plus(q,axis,-.0034),plus(q,axis,.0034),.015,seams,12,true)
       g.ring(q,axis,.0119,.0058,.009,M.brass,16)
     }
   }
 }
}
export function cloths(g){
 g.batch('wiping',{sampling:.741},()=>{
   g.place([benchEdge.x,benchEdge.y,benchEdge.z],()=>blanket(g,towel,M.drill))
 })
}
export const tarpaulin=(g)=>blanket(g,cover,colour(M.canvas,0x877e5e))
export const crateLinen=(g)=>blanket(g,sheet,colour(M.canvas,0x917657))
