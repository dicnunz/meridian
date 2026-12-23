import { M,colour,tone } from './material.js'
import { stride,X,Y,Z,PI,TAU,add,mul,plus,sub,mag,norm,normalBasis,radial,blend } from './casting.js'
// Circular elbows have tangent starts and ends. They are swept as a
// single tube with shared sections at both tangencies.
export function elbow(path,r,steps=7){
 const pts=[path[0]]
 for(let j=1;j+1<path.length;j++){
  const a=path[j-1],b=path[j],c=path[j+1]
  const sa=sub(a,b),sb=sub(c,b)
  const da=mag(sa),db=mag(sb)
  const u=norm(sa),v=norm(sb)
  const reach=Math.min(.481*da,.481*db,r)
  const center=plus(plus(b,u,reach),v,reach)
  for(let i=0;i<=steps;i++)
   pts.push(add(center,radial(v,u,i*PI*.5/steps,-reach)))
 }
 pts.push(path.at(-1))
 return pts
}
export function tube(g,path,r,material,bend=r*1.73,sides=14,arcs=6){
 g.sweep(elbow(path,bend,arcs),r,material,sides)
}
export function nut(g,p,axis,r=.047,mat=M.iron,wide=false){
 if(wide)g.rod(p,plus(p,axis,r*.156),r*1.31,M.coal,10)
 g.rod(plus(p,axis,r*(wide?.122:-.217)),plus(p,axis,r*.657),r,mat,6,false)
 const s=normalBasis(axis)
 let h=plus(p,axis,r*.657)
 let a=plus(h,s[0],r)
 for(let i=1;i<=3;i++){
   const at=q=>add(h,radial(s[0],s[1],q*TAU/6,r))
   if(i===1)g.face(a,at(1),at(2),at(3),mat)
   if(i===2)g.face(a,at(3),at(4),at(5),mat)
 }
}
export function flange(g,p,axis,r,mat=M.green,bolts=8,boltMat=M.iron,n=16){
 const h=.041+r*.249
 g.lathe(p,axis,[[-h,r],[-h*.818,r*1.103],[-h*.719,r*1.374],[-h*.116,r*1.374],
  [-h*.108,r*1.338],[h*.107,r*1.338,M.soot],[h*.113,r*1.374],[h*.72,r*1.374],[h*.732,r*1.113],[h,r]],mat,n)
 if(!bolts)return
 const s=normalBasis(axis)
 for(let i=0;i<bolts;i++){
   const pt=add(p,radial(s[0],s[1],TAU*(i+.37)/bolts,1.219*r))
   const radius=Math.max(.016,.114*r)
   nut(g,plus(pt,axis,h*.728),axis,radius,boltMat)
 }
}
export function valve(g,p,axis,r=.329,mat=M.flywheel,spokes=5){
 const basis=normalBasis(axis)
 const k=Math.min(.028,r*.147)
 g.torus(p,axis,r,k,mat,24,7)
 g.rod(plus(p,axis,-2*k),plus(p,axis,2*k),r*.21,mat,12,true)
 g.rod(plus(p,axis,2*k),plus(p,axis,2.861*k),r*.127,M.brass,6,true)
 for(let j=0;j<spokes;j++){
   const dir=radial(basis[0],basis[1],TAU*j/spokes)
   g.rod(plus(p,dir,r*.152),plus(p,dir,r*.992),k*.918,mat,7)
 }
}
export function pipeSupport(g,p,sign,r){
 g.ring(p,Z,r+.006,.025,.074,M.coal,16)
 g.box(p[0],p[1]-.221,p[2],.076,.43,.093,M.bridge)
 g.box(p[0]+sign*r*.327,p[1]-.436,p[2],r*2.53,.037,.16,M.iron)
}
export function rail(g,path,mat=M.green,top=M.bronze,h=1.053,step=1.84){
 for(let j=0;j<path.length;j++){
   const p=path[j]
   let n=1
   const b=path[j+1]
   if(b){
     for(let y of [h*.516,h])g.rod(plus(p,Y,y),plus(b,Y,y),y===h?.036:.024,y===h?top:mat,10)
     n=Math.ceil(mag(sub(b,p))/step)
   }
   for(let i=0;i<n;i++){
    const a=i?blend(p,b,i/n):p
    g.rod(a,plus(a,Y,h),.035,mat,9)
    g.rod(a,plus(a,Y,.105),.067,mat,10,true)
    if(!i)g.rod(plus(a,Y,h-.062),plus(a,Y,h+.064),.052,top,12,true)
   }
 }
}

// The source scan runs lengthways up the roll. Across a horizontal
// plank rotate the texture frame and vary the cut between boards.
// The surface program derives its tangent frame from these coordinates.
export function plank(g,seed,emit){
 const run=g.current,start=run.count
 emit()
 const data=run.data
 const a=(.41421356*seed)%1,b=(.309016994*seed)%1
 for(let i=start*4*stride;i<run.count*4*stride;i+=stride){
   const s=data[i+6],t=data[i+7]
   data[i+6]=a+t*1.591
   data[i+7]=b-s*.742
 }
}
