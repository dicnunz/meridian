// Check the complete cut of the jacket, including the two tubular
// sleeves where each is stitched to the shoulder and underarm.
import assert from 'node:assert/strict'
import {cuts} from '../../src/works/charts.js'
import {Casting} from '../../src/works/casting.js'
import {sleeveSet,workCoat} from '../../src/works/twill.js'
import {jacket} from '../../src/works/pattern.js'
import {net} from '../../src/works/textile.js'
import {dot,norm,cross,sub,add,mag} from '../../src/works/casting.js'
import {collision} from './creaseTest.js'
const threshold=process.env.MIN_DOT?Number(process.env.MIN_DOT):.42
const full=net(jacket)
const polys=[],points=new Map()
const merge=p=>{
 const k=p.map(x=>Math.round(1.e6*x)).join(':')
 if(!points.has(k))points.set(k,p)
 return points.get(k)
}
let worst=1,folds=[],bad=0
for(let side of [-1,0,1]){
 const {p,n,nx,ny}=side===0?full:sleeveSet(full,side)
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const order=side===0?[[i,j],[i,j+1],[i+1,j+1],[i+1,j]]:[[i,j],[i+1,j],[i+1,j+1],[i,j+1]]
   if(side===-1)order.reverse()
   for(let k of [1,2]){
     const a=[order[0],order[k],order[k+1]]
     const v=a.map(q=>merge(p(...q)))
     const nn=norm(a.map(q=>n(...q)).reduce(add))
     const dir=cross(sub(v[1],v[0]),sub(v[2],v[0]))
     const match=dot(nn,norm(dir))
     worst=Math.min(worst,match)
     if(!Number.isFinite(match)||match<threshold||mag(dir)<1.e-8){
        if(folds.length<9)folds.push([side,i,j,k,+match.toFixed(3)])
        bad++
     }
     const min=[0,1,2].map(d=>Math.min(...v.map(p=>p[d])))
     const max=[0,1,2].map(d=>Math.max(...v.map(p=>p[d])))
     polys.push({v,min,max,key:[side,i,j,k]})
   }
 }
}
// The badge, pocket and facing are separate panels. Run against their
// actual 3D edges. Seams and buttons are anchored through the weave.
const extra=[]
class Offcuts extends Casting {
 sweep(){}
 rod(){}
 lathe(){}
 face(a,b,c,d,mat,ns,uv){
   const k=this.current.count
   super.face(a,b,c,d,mat,ns,uv)
   if(this.current.count===k)return
   extra.push({k,v:[a,b,c,d],kind:mat.id})
 }
}
const coat=new Offcuts()
workCoat(coat)
const [design]=coat.finish()
const pattern=cuts(design)
for(let {v:face,k,kind} of extra){
 if(pattern.some((g,i)=>i!==1&&k>=g.at&&k<g.at+g.nx*g.ny))continue
 for(let l of [1,2]){
   const v=[face[0],face[l],face[l+1]].map(merge)
   if(new Set(v).size<3)continue
   const min=[0,1,2].map(d=>Math.min(...v.map(p=>p[d])))
   const max=[0,1,2].map(d=>Math.max(...v.map(p=>p[d])))
   polys.push({v,min,max,key:['trim',k,l,kind]})
 }
}
if(process.env.RANGES)console.log(pattern)
polys.sort((a,b)=>a.min[0]-b.min[0])
let tested=0,hits=[]
for(let j=0;j<polys.length;j++){
 const a=polys[j]
 for(let i=j+1;i<polys.length;i++){
   const b=polys[i]
   if(a.max[0]<b.min[0])break
   tested++
   if(collision(a,b))hits.push([a.key,b.key])
 }
}
console.log({triangles:polys.length,tested,bad,worst,hits:hits.length})
console.log('Folds',JSON.stringify(folds))
console.log('Cuts',JSON.stringify(hits.slice(0,12)))
if(process.env.RANGES){
 const key=([s,i])=>s==='trim'?i<pattern[1].at?'collar':i<pattern[2].at?'pocket':i<pattern[3].at?'left':i<pattern[3].at+1680?'right':i<pattern[3].at+1832?'flash':'chevron':s
 const stats={}
 for(let h of hits){
   const tag=h.map(key).sort().join('×')
   ;(stats[tag]??=[]).push(h)
 }
 for(let [k,h] of Object.entries(stats))console.log(k,h.length,JSON.stringify(h.at(h.length>>1)))
}
if(process.argv.includes('--strict')){
 assert(!hits.length&&!bad)
}
