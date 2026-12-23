// Working drawings in metres. Keep the exact same quads for the indirect
// light solver, the survey and WebGL. Local coordinates retain fractions
// of a millimetre even on the far side of the habitat.
import { M } from './material.js'
export const PI=Math.PI,TAU=2*PI
export const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0]
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul=(a,v)=>[a[0]*v,a[1]*v,a[2]*v]
export const plus=(a,b,v)=>[a[0]+b[0]*v,a[1]+b[1]*v,a[2]+b[2]*v]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const mag=a=>Math.sqrt(dot(a,a))
export const norm=a=>mul(a,1/(mag(a)||1))
export const blend=(a,b,t)=>plus(a,sub(b,a),t)
export const radial=(x,y,t,r=1)=>plus(mul(x,Math.cos(t)*r),y,Math.sin(t)*r)
export function pseudo(seed){
 let s=seed|0
 return () => {s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)*2.3283064365386963e-10}
}
export const stride=14
const up=[X,Y,Z]
const world={origin:O,axes:up}
const vec=([u,v,w],a)=>[
 u*a[0][0]+v*a[1][0]+w*a[2][0],
 u*a[0][1]+v*a[1][1]+w*a[2][1],
 u*a[0][2]+v*a[1][2]+w*a[2][2]]
const map=(p,f)=>add(f.origin,vec(p,f.axes))
const st=(p,axis,f)=>{
 if(axis===0)return [p[2]*f,p[1]*f]
 if(axis===1)return [p[0]*f,-p[2]*f]
 return [p[0]*f,p[1]*f]
}
function dominant(n) {
 const a=Math.abs(n[0]),b=Math.abs(n[1]),c=Math.abs(n[2])
 return a>b&&a>c?0:b>c?1:2
}
export function normalBasis(axis,ref) {
 const z=norm(axis)
 const y=norm(cross(z,ref|| (Math.abs(z[0])>.759?Y:X)))
 return [cross(y,z),y,z]
}
// Each face gets four vertices so that it can carry an independent
// lighting chart and texel density. Zero area triangles are omitted.
class Run {
 constructor(name,settings){
   this.name=name
   this.options=settings
   this.data=new Float32Array(512*4*stride)
   this.triangles=0
   this.count=0
   this.kinds=new Uint8Array(512)
   this.chart=new Float32Array(512*2)
 }
 grow(){
   const expand=a=>{const b=new a.constructor(a.length*2);b.set(a);return b}
   this.data=expand(this.data);this.kinds=expand(this.kinds);this.chart=expand(this.chart)
 }
 emit(a,b,c,d,material,ns,uv,quality) {
   const ab=sub(b,a),ac=sub(c,a),ad=sub(d,a)
   const n1=cross(ab,ac),n2=cross(ac,ad)
   const valid1=dot(n1,n1)>1e-19,valid2=dot(n2,n2)>1e-19
   if(!valid1&&!valid2)return
   const normal=norm(add(n1,n2))
   if(this.count===this.kinds.length)this.grow()
   const idx=this.count++
   this.kinds[idx]=(+valid1)+2*(+valid2)
   this.triangles+=(+valid1)+(+valid2)
   const small=this.options.lowLight?.426:1
   this.chart[2*idx]=Math.max(mag(ab),mag(sub(c,d)))*quality*small
   this.chart[2*idx+1]=Math.max(mag(ad),mag(sub(c,b)))*quality*small
   const j=idx*4*stride
   const axis=dominant(normal),scale=1/material.repeat
   const col=material.colour
   const points=[a,b,c,d]
   const arr=this.data
   for(let k=0;k<4;k++){
     const p=points[k],n=ns?ns[k]:normal
     const u=uv?uv[k]:st(p,axis,scale)
     let h=j+k*stride
     arr[h++]=p[0];arr[h++]=p[1];arr[h++]=p[2]
     arr[h++]=n[0];arr[h++]=n[1];arr[h++]=n[2]
     arr[h++]=u[0];arr[h++]=u[1]
     arr[h++]=(col>>16&255)/255;arr[h++]=(col>>8&255)/255;arr[h++]=(col&255)/255
     arr[h++]=material.id
     arr[h++]=0;arr[h]=0
   }
 }
 finish(){
   const indices=new (this.count*4>65535?Uint32Array:Uint16Array)(this.triangles*3)
   let j=0
   for(let k=0;k<this.count;k++){
     const i=k*4,a=this.kinds[k]
     if(a&1){indices[j++]=i;indices[j++]=i+1;indices[j++]=i+2}
     if(a&2){indices[j++]=i;indices[j++]=i+2;indices[j++]=i+3}
   }
   this.indices=indices
   this.data=this.data.slice(0,this.count*4*stride)
   this.chart=this.chart.slice(0,this.count*2)
   this.kinds=null
   return this
 }
}
export class Casting {
 constructor(){
  this.bins=new Map()
  this.frame=world
  this.quality=1
  this.batch('fabric')
 }
 batch(name,settings={},fn){
   if(typeof settings==='function'){fn=settings;settings={}}
   const prev=this.current
   let b=this.bins.get(name)
   if(!b){b=new Run(name,settings);this.bins.set(name,b)}
   this.current=b
   if(fn){fn();this.current=prev}
 }
 accuracy(weight,fn){
   const q=this.quality
   this.quality=weight
   fn()
   this.quality=q
 }
 frameAt(origin,axes,fn){
   const old=this.frame
   this.frame={origin:map(origin,old),axes:axes.map(a=>vec(a,old.axes))}
   fn()
   this.frame=old
 }
 place(p,fn){this.frameAt(p,up,fn)}
 yaw(p,t,fn){
  const c=Math.cos(t),s=Math.sin(t)
  this.frameAt(p,[[c,0,-s],Y,[s,0,c]],fn)
 }
 roll(p,t,fn){
  const c=Math.cos(t),s=Math.sin(t)
  this.frameAt(p,[[c,s,0],[-s,c,0],Z],fn)
 }
 pitch(p,t,fn){
  const c=Math.cos(t),s=Math.sin(t)
  this.frameAt(p,[X,[0,c,s],[0,-s,c]],fn)
 }
 p(p){return map(p,this.frame)}
 face(a,b,c,d,material=M.iron,ns=null,uv=null){
  const f=this.frame
  if(f!==world){
    a=map(a,f);b=map(b,f);c=map(c,f);d=map(d,f)
    if(ns)ns=ns.map(n=>vec(n,f.axes))
  }
  this.current.emit(a,b,c,d,material,ns,uv,this.quality)
 }
 plane(center,u,v,mat,uv){
   const a=sub(center,mul(add(u,v),.5)),c=add(center,mul(add(u,v),.5))
   this.face(a,add(a,u),c,add(a,v),mat,null,uv)
 }
 box(x,y,z,w,h,d,mat=M.iron,omit=0){
   // Omit flags correspond to +Z, -Z, +X, -X, +Y, -Y.
   if(w<=0||h<=0||d<=0)return
   if(!(omit&1))this.plane([x,y,z+.5*d],[w,0,0],[0,h,0],mat)
   if(!(omit&2))this.plane([x,y,z-.5*d],[-w,0,0],[0,h,0],mat)
   if(!(omit&4))this.plane([x+.5*w,y,z],[0,0,-d],[0,h,0],mat)
   if(!(omit&8))this.plane([x-.5*w,y,z],[0,0,d],[0,h,0],mat)
   if(!(omit&16))this.plane([x,y+.5*h,z],[w,0,0],[0,0,-d],mat)
   if(!(omit&32))this.plane([x,y-.5*h,z],[w,0,0],[0,0,d],mat)
 }
 // Radiused edge rolled section. Broad faces retain their own plane,
 // while the shoulder and bevel catch light at grazing angles.
 bevel(x,y,z,w,h,d,r,mat,omit=0){
   r=Math.min(r,.48*Math.min(w,h,d))
   if(!(r>.0007))return this.box(x,y,z,w,h,d,mat,omit)
   const c=[x,y,z],a=.5*w-r,b=.5*h-r,f=.5*d-r,t=[a,b,f]
   for(let j=0;j<3;j++){
     let s=(j+1)%3,k=(j+2)%3
     for(let side of [-1,1]){
       const tag=(j===0?4:j===1?16:1)*(side>0?1:2)
       if(omit&tag)continue
       this.plane(plus(c,up[j],(t[j]+r)*side),mul(up[s],2*t[s]*side),mul(up[k],2*t[k]),mat)
     }
     for(let u of [-1,1])for(let v of [-1,1]){
       const m=mul(up[s],u),n=mul(up[k],v),q=plus(plus(c,m,t[s]),n,t[k])
       const lo=plus(q,up[j],-t[j]*u*v),hi=plus(q,up[j],t[j]*u*v)
       this.face(plus(lo,m,r),plus(lo,n,r),plus(hi,n,r),plus(hi,m,r),mat,[m,n,n,m])
     }
   }
   for(let i of [-1,1])for(let j of [-1,1])for(let k of [-1,1]){
     const p=add(c,[i*a,j*b,k*f])
     const U=[i,0,0],V=[0,j,0],W=[0,0,k]
     const n=i*j*k>0?[U,V,W,W]:[V,U,W,W]
     this.face(plus(p,n[0],r),plus(p,n[1],r),plus(p,W,r),plus(p,W,r),mat,n)
   }
 }
 girder(a,b,w,h,mat=M.iron,ref=null,rounded=0){
   const span=sub(b,a),len=mag(span)
   if(len<.00001)return
   const basis=normalBasis(span,ref)
   this.frameAt(blend(a,b,.5),basis,()=>{
     if(rounded)this.bevel(0,0,0,w,h,len,rounded,mat)
     else this.box(0,0,0,w,h,len,mat,3)
   })
 }
 // Circular sections in a specified axis. Lathe allows shoulder,
 // flange, bearing, lip and bead profiles without joined cylinders.
 lathe(origin,axis,profile,mat,steps=16,ref=null,start=0,end=TAU){
   if(!Number.isInteger(steps)||steps<1||!Number.isInteger(mat?.id))throw Error('Invalid turned section at '+origin)
   const [u,v,w]=normalBasis(axis,ref)
   const ring=(p,rad)=>plus(plus(origin,w,p[0]),rad,p[1])
   const rads=Array.from({length:steps+1},(_,i)=>radial(u,v,start+i*(end-start)/steps))
   let travel=0
   const base=dot(origin,w)
   for(let j=1;j<profile.length;j++){
    const a=profile[j-1],b=profile[j],dx=b[0]-a[0],dr=b[1]-a[1],ds=Math.hypot(dx,dr)
    if(ds<=.000001||(!a[1]&&!b[1]))continue
    const finish=b[2]||mat
    const shape=(e)=>plus(mul(e,dx/ds),w,-dr/ds)
    const flat=Math.abs(dx)<.00001
    const circum=Math.max(a[1],b[1])*(end-start)/finish.repeat
    for(let i=0;i<steps;i++){
     let U=rads[i],V=rads[i+1]
     const na=shape(U),nb=shape(V)
     const s=circum*i/steps,t=circum*(i+1)/steps
     const y=(base+travel)/finish.repeat,h=ds/finish.repeat
     // On a turned shoulder the finishing passes are circular. Keep
     // the tool feed continuous from sector to sector around the rim.
     const burnished=flat&&Math.min(a[1],b[1])>.029&&Math.min(a[1],b[1])>.441*Math.max(a[1],b[1])&&
       (finish.id===M.steel.id||finish.id===M.brass.id||finish.id===M.bronze.id)
     const inner=a[1]/finish.repeat,outer=b[1]/finish.repeat
     const coords=burnished?[[s,inner],[t,inner],[t,outer],[s,outer]]:flat?null:[[s,y],[t,y],[t,y+h],[s,y+h]]
     this.face(ring(a,U),ring(a,V),ring(b,V),ring(b,U),finish,steps>8||flat?[na,nb,nb,na]:null,coords)
    }
    travel+=ds
   }
 }
 rod(a,b,r,mat=M.iron,steps=12,closed=false,topRadius=r){
  const axis=sub(b,a),d=mag(axis)
  if(d<.00001||r<=0)return
  const p=[[0,r],[d,topRadius]]
  if(closed){p.unshift([0,0]);p.push([d,0])}
  this.lathe(a,axis,p,mat,steps)
 }
 ring(c,n,r,t,h,mat=M.iron,steps=32,start=0,end=TAU,ref=null){
   const k=h*.5,a=r-t*.5,b=r+t*.5
   this.lathe(c,n,[[-k,a],[-k,b],[k,b],[k,a],[-k,a]],mat,steps,ref,start,end)
 }
 // A continuous sweep has shared cross sections on both sides of a
 // bend. Parallel transport keeps tangent and texture coordinates from
 // changing orientation on the vertical leg of a pipe.
 sweep(path,r,mat=M.iron,steps=12,closed=false) {
   let ref=null,previous=null,dist=0,previousNormal=null,start,startNormals
   const loop=path.length>3&&mag(sub(path[0],path.at(-1)))<.0000001
   for(let j=0;j<path.length;j++){
     const p=path[j],before=j?norm(sub(p,path[j-1])):loop?norm(sub(p,path.at(-2))):null
     const after=j<path.length-1?norm(sub(path[j+1],p)):loop?norm(sub(path[1],p)):null
     const axis=before&&after?norm(add(before,after)):before||after
     if(ref&&Math.abs(dot(axis,ref))>.997)ref=null
     const [a,b]=normalBasis(axis,ref)
     ref=a
     const done=loop&&j===path.length-1
     const ns=done?startNormals:Array.from({length:steps+1},(_,i)=>radial(a,b,TAU*i/steps))
     const width=typeof r==='number'?r:r[j]
     const cur=done?start:ns.map(n=>plus(p,n,width))
     if(j===0){start=cur;startNormals=ns}
     if(j){
       const ds=mag(sub(p,path[j-1]))/mat.repeat
       for(let i=0;i<steps;i++){
        const w=TAU*(typeof r==='number'?r:r[0])/steps/mat.repeat,u=i*w
        this.face(previous[i],previous[i+1],cur[i+1],cur[i],mat,
        [previousNormal[i],previousNormal[i+1],ns[i+1],ns[i]],
        [[u,dist],[u+w,dist],[u+w,dist+ds],[u,dist+ds]])
       }
       dist+=ds
     }
     if(closed&&(j===0||j===path.length-1)){
       for(let i=0;i<steps;i++)this.face(p,cur[i+!j],cur[i+!!j],p,mat)
     }
     previous=cur;previousNormal=ns
   }
 }
 torus(p,axis,radius,gauge,mat,steps=32,sides=8,start=0,end=TAU,ref=null){
   const [a,b]=normalBasis(axis,ref)
   const sweep=[]
   for(let i=0;i<=steps;i++)sweep.push(add(p,radial(a,b,start+(end-start)*i/steps,radius)))
   this.sweep(sweep,gauge,mat,sides)
 }
 finish(){return Array.from(this.bins.values()).filter(b=>b.count).map(b=>b.finish())}
}
