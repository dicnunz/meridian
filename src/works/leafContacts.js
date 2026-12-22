// A shadow-map texel covers several fallen leaves at once. Rasterise
// their measured contours separately, in a small sliding window. Red
// is sky occlusion, green the projected silhouette in the current sun.
import * as T from 'three'
import {contours} from './venation.js'
const {min,max,abs,floor,round}=Math
const clamp=v=>max(0,min(1,v))
function stamp(p,N,field,left,top,scale,sx,sz,direct){
 const a=p.buffer.array,j=p.k
 const k=p.first
 const l=p.len
 const h=max(.0,a[j+1]+l*(.532*a[j+9]+.021+.061*a[j+11]))
 // A free corner casts a wider penumbra. The anisotropic sunlight
 // component follows a leaf even as it is tumbling over the floor.
 const strength=direct?.942/(1+1.53*h):.688/(1+27.42*h)
 if(strength<.096)return
 const w=p.wide
 const base=h-l*.494*a[j+9]
 const x0=a[j]-base*sx,z0=a[j+2]-base*sz
 const X=a[j+4]-a[j+5]*sx,Z=a[j+6]-a[j+5]*sz
 const U=a[j+8]-a[j+9]*sx,V=a[j+10]-a[j+9]*sz
 const det=X*V-U*Z
 if(abs(det)<.061)return
 const q=1/(det*scale)
 const cx=(x0+.494*U*l)*scale-left-.5
 const cz=(z0+.494*V*l)*scale-top-.5
 const softness=(direct?.36+.018*h*scale:.687+.671*h*scale)/scale
 const padding=softness*1.4*scale
 const reachX=l*scale*(abs(X)*w*.622+abs(U)*.651)+padding
 const reachZ=l*scale*(abs(Z)*w*.622+abs(V)*.651)+padding
 const ax=max(0,floor(cx-reachX)),bx=min(N-1,floor(cx+reachX+1))
 const az=max(0,floor(cz-reachZ)),bz=min(N-1,floor(cz+reachZ+1))
 if(ax>bx||az>bz)return
 const lo=l*contours[k+2],hi=l*contours[k+130],inv=32/(hi-lo)
 const du=V*q,dv=-Z*q
 const depth=.5/softness,mul=l*w
 for(let b=az;b<=bz;b++){
    const dj=b-cz
    let x=(ax-cx)*du-dj*U*q
    let y=(ax-cx)*dv+dj*X*q+.494*l
    for(let i=ax,o=(ax+b*N)*2+direct;i<=bx;i++,o+=2,x+=du,y+=dv){
      if(y<lo-softness||y>hi+softness)continue
      const real=max(0,min(31.999,(y-lo)*inv)),cut=floor(real),f=real-cut,m=k+cut*4
      const le=mul*(contours[m]+f*(contours[m+4]-contours[m]))
      const ri=mul*(contours[m+1]+f*(contours[m+5]-contours[m+1]))
      const inside=min(x-le,ri-x,y-lo,hi-y)
      if(inside<=-softness)continue
      const alpha=clamp(.5+inside*depth)
      field[o]+=(255-field[o])*strength*(3-2*alpha)*alpha*alpha
    }
 }
}
export function leafContacts(u,level=0){
 const size=[640,448,288][level],scale=size/5
 const field=new Uint8Array(size*size*2)
 const image=new T.DataTexture(field,size,size,T.RGFormat)
 image.minFilter=image.magFilter=T.LinearFilter
 image.needsUpdate=true
 image.name='Windrow cast'
 const bounds=new T.Vector4(0,0,.2,0)
 u.driftBox={value:bounds}
 u.leafCast={value:image}
 let left=-1e6,top=-1e6
 const dir=new T.Vector3()
 const fixed=new Uint8Array(field.length)
 let cx,cz,dx,dz
 function write(p,dest){
   if(abs(p.x-cx)>2.88+p.y*4.7||abs(p.z-cz)>2.88+p.y*4.7)return
   stamp(p,size,dest,left,top,scale,0,0,0)
   stamp(p,size,dest,left,top,scale,dx,dz,1)
 }
 function update(eye,blades,sun,pickup,active,settled){
   if(eye.y>5.444||eye.x<.361||eye.x>13.494||abs(eye.z)>27.57){
     bounds.w=0
     return false
   }
   const x=eye.x*scale-size/2,z=eye.z*scale-size/2
   const scroll=!bounds.w||abs(x-left)>scale*.49||abs(z-top)>scale*.49
   if(scroll){left=round(x);top=round(z)}
   const relight=dir.distanceToSquared(sun)>.000053
   if(!pickup&&!scroll&&!relight&&!active.size&&!settled.length)return false
   // Retain the settled wet and dry silhouettes. Only redraw those in
   // flight until the camera, sun, or set of moving leaves changes.
   if(pickup||scroll||relight){
     bounds.set(left/scale,top/scale,.2,1)
     dir.copy(sun)
     dx=sun.x/max(.233,sun.y);dz=sun.z/max(.233,sun.y)
     cx=left/scale+2.5;cz=top/scale+2.5
     fixed.fill(0)
     for(let p of blades)if(!active.has(p))write(p,fixed)
   }else for(let p of settled)write(p,fixed)
   field.set(fixed)
   for(let p of active)write(p,field)
   image.needsUpdate=true
   return true
 }
 return {image,field,bounds,update}
}
