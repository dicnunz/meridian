// Every relative phase of the two moving shafts, not a time sample.
// Orthogonal projection to (radius, bearing depth) preserves a lower
// bound on clearance for arbitrary rotation. Subdivide the triangles
// when the interval bounds don't separate a curved blade and a rib.
import assert from 'node:assert/strict'
import {Casting,sub,blend,stride} from '../../src/works/casting.js'
import {trunnion} from '../../src/works/ventPlan.js'
import {circulator} from '../../src/works/circulator.js'
const g=new Casting()
circulator(g)
const parts=g.finish()
const {min,max,hypot}=Math
const radial=p=>hypot(p[0],p[1])
const side=(a,b)=>a[0]*b[1]-a[1]*b[0]
function radialEdge(a,b){
 const u=b[0]-a[0],v=b[1]-a[1],d=u*u+v*v
 const k=d?min(1,max(0,-(a[0]*u+a[1]*v)/d)):0
 return hypot(a[0]+k*u,a[1]+k*v)
}
const len=(p,q)=>hypot(...sub(p,q))
function bound(a,b,c){
 const q=side(a,b),w=side(b,c),e=side(c,a)
 const inside=min(q,w,e)>0||max(q,w,e)<0
 const l=inside?0:min(radialEdge(a,b),radialEdge(b,c),radialEdge(c,a))
 const h=max(radial(a),radial(b),radial(c))
 const i=min(a[2],b[2],c[2]),j=max(a[2],b[2],c[2])
 return {l,h,i,j,a,b,c,span:h-l+j-i}
}
function mesh(name){
 const {data,indices}=parts.find(p=>p.name===name)
 const pt=k=>sub(data.subarray(k*stride,k*stride+3),trunnion)
 const blocks=[]
 for(let i=0;i<indices.length;i+=3){
    const p=pt(indices[i]),q=pt(indices[i+1]),r=pt(indices[i+2])
    blocks.push(bound(p,q,r))
 }
 return blocks
}
function split(t){
 if(!t.children){
    let {a,b,c}=t
    if(len(a,b)<len(a,c))[b,c]=[c,b]
    if(len(a,b)<len(b,c))[a,c]=[c,a]
    const q=blend(a,b,.5)
    t.children=[bound(a,q,c),bound(q,b,c)]
 }
 return t.children
}
let tests=0,refinements=0
const clearance=Number(process.argv[2]||.001798)
function compare(x,y,k=0){
  tests++
  const ax=max(x.i-y.j,y.i-x.j,0)
  if(ax>=clearance)return
  const ay=max(x.l-y.h,y.l-x.h,0)
  if(ax*ax+ay*ay>=clearance*clearance)return
  assert(k<44,JSON.stringify([x.a,x.b,x.c,y.a,y.b,y.c]))
  refinements++
  if(x.span>=y.span){
     for(const t of split(x))compare(t,y,k+1)
  }else{
     for(const t of split(y))compare(x,t,k+1)
  }
}
const cage=mesh('oscillator'),blades=mesh('vanes')
for(const u of blades)for(const v of cage)compare(u,v)
console.log({guard:cage.length,blades:blades.length,clearance,tests,refinements})
