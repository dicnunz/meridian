// First-person clothing is measured in mm on a set of flat patterns.
// Keep the grain of each pattern continuous over the elbow and knee.
// Vertex positions sent to the wardrobe are in the game's metres.
import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
const {PI,cos,sin,max,min,pow,abs,hypot,sign,round}=Math
export const turn=2*PI
export const sat=x=>max(0,min(1,x))
export const blend=(x,y,t)=>x+(y-x)*t
export function ease(lo,hi,x){
  const r=sat((x-lo)/(hi-lo))
  return r*r*(3-2*r)
}
export const signPower=(v,a)=>sign(v)*pow(abs(v),a)
export const canvas=0, twill=1, rib=2, hide=3, rubber=4, steel=5, brass=6,
  thread=7, binding=8, soot=9, dial=10, lamp=11, stamp=12, boot=13, reed=14, wax=15,
  cuff=16, denim=17, liner=18, enamel=19, brassRim=20
// Non-overshooting Hermite interpolation across measured stations.
// Inner tangents vanish at the peaks of a crease.
export function station(knots,x,i=1){
  let j=0
  while(j+1<knots.length&&x>knots[j+1][0])j++
  if(j+1>=knots.length)return knots[j][i]
  const a=knots[j],b=knots[j+1],l=b[0]-a[0]
  if(x<=a[0]||l<=0)return a[i]
  const c=knots[j-1],d=knots[j+2],e=b[i]-a[i]
  let u=e,v=e
  if(c){
    const n=(a[i]-c[i])*l/(a[0]-c[0])
    u=n*e>0?2*n*e/(n+e):0
  }
  if(d){
    const n=(d[i]-b[i])*l/(d[0]-b[0])
    v=n*e>0?2*n*e/(n+e):0
  }
  const t=(x-a[0])/l
  return a[i]+t*(u+t*(3*e-2*u-v+t*(u+v-2*e)))
}
// Round the bend of a narrow ribbon around the surface underneath.
// The rim and hem stitching use the same pattern as their lining.
export class Cutting {
  constructor(){
    this.p=[]
    this.n=[]
    this.dye=[]
    this.grain=[]
    this.id=[]
    this.index=[]
  }
  // The seam is doubled for continuous texture derivatives. Compute
  // the same surface normal for the vertices on either side of it.
  surface(bone,mat,colour,nx,ny,point,roundX=false){
    const {p,n,id,dye,grain,index}=this
    const base=id.length,stride=nx+1
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const v=point(i/nx,j/ny,i,j)
      const tint=v[7]??colour
      p.push(v[0]*.001,v[1]*.001,v[2]*.001)
      id.push(bone)
      dye.push(tint>>16&255,tint>>8&255,tint&255,mat)
      grain.push(v[3]*.001,v[4]*.001,v[5]??1,v[6]??0)
      if(i&&j){
        const b=id.length-1
        index.push(b-stride-1,b-1,b,b-stride-1,b,b-stride)
      }
    }
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const k=3*(base+j*stride+i)
      const r=k+(i<nx?3:roundX?3-3*nx:0)
      const l=k-(i>0?3:roundX?3-3*nx:0)
      const u=k+(j<ny?3*stride:0)
      const d=k-(j>0?3*stride:0)
      const a=p[r]-p[l],b=p[r+1]-p[l+1],c=p[r+2]-p[l+2]
      const e=p[u]-p[d],f=p[u+1]-p[d+1],g=p[u+2]-p[d+2]
      const x=b*g-c*f,y=c*e-a*g,z=a*f-b*e
      const length=hypot(x,y,z)
      if(length<1e-15){n.push(0,32767,0);continue}
      const h=32767/length
      n.push(round(x*h),round(y*h),round(z*h))
    }
  }
  // Each station contains height, lateral span, depth, X, Z, value,
  // pattern code, superellipse exponent, and optional pigment.
  rings(bone,mat,colour,sides,sections,tweak){
    this.surface(bone,mat,colour,sides,sections.length-1,(u,v,i,j)=>{
      const [y,w,h=w,x=0,z=0,ao=1,mark=0,power=1,tint]=sections[j]
      const angle=turn*(u-.5)
      const a=sin(angle),b=cos(angle)
      const point=[x+w*signPower(a,power),y,z+h*signPower(b,power),
        (u-.5)*turn*.5*(w+h),y,ao,mark,tint]
      if(tweak)tweak(point,a,b,j,angle)
      return point
    },true)
  }
  // Transport the frame along a cord. Use the last orientation at
  // shallow bends, including the long run on the front of the coat.
  cord(bone,mat,colour,sides,path,width=1,axis=[1,0,0],shape){
    const n=path.length-1
    const first=this.id.length
    const pts=path.map(p=>new Vector3(...p))
    const cross=new Vector3(...axis)
    const tangent=new Vector3(),bitangent=new Vector3()
    let s=0
    this.surface(bone,mat,colour,sides,n,(u,v,i,j)=>{
       const m=pts[j],q=path[j]
       if(!i){
          if(j)s+=m.distanceTo(pts[j-1])
          tangent.subVectors(pts[min(j+1,n)],pts[max(j-1,0)]).normalize()
          if(abs(cross.dot(tangent))>.9997){
            if(abs(tangent.x)<.8)cross.set(1,0,0)
            else cross.set(0,1,0)
          }
          bitangent.crossVectors(tangent,cross).normalize()
          cross.crossVectors(bitangent,tangent).normalize()
       }
       const a=(u-.5)*turn,r=q[3]??width,h=q[4]??r
       const dx=sin(a)*r,dy=cos(a)*h
       const p=[m.x+dx*cross.x+dy*bitangent.x,m.y+dx*cross.y+dy*bitangent.y,
         m.z+dx*cross.z+dy*bitangent.z,a*width,s,q[5]??1,q[6]??0]
       if(shape)shape(p,a,s,j)
       return p
    },true)
    // None of the small thread and fingertip ends are open, even
    // at an oblique angle under the palm.
    const last=this.id.length-1
    for(let i=1;i<sides-1;i++){
      this.index.push(first,first+i,first+i+1,last,last-i,last-i-1)
    }
  }
  // Button, stud or dial with its own local planar coordinates.
  disc(bone,mat,colour,p,n,rad,depth,sections=16,ref=[1,0,0]){
    const f=new Vector3(...n).normalize()
    const h=new Vector3(...ref)
    const y=new Vector3().crossVectors(f,h).normalize()
    const x=new Vector3().crossVectors(y,f)
    const rim=[[.97,-.93,.69],[1,-.34,.87],[.96,.21,.95],[.87,.48,1],[.05,.5,1]]
    this.surface(bone,mat,colour,sections,rim.length-1,(u,v,i,j)=>{
      const a=u*turn
      const [r,t,ao]=rim[j]
      const dx=sin(a)*rad*r,dy=cos(a)*rad*r,dz=depth*t
      return [p[0]+dx*x.x+dy*y.x+dz*f.x,p[1]+dx*x.y+dy*y.y+dz*f.y,
        p[2]+dx*x.z+dy*y.z+dz*f.z,dx,dy,ao,r]
    },true)
    // Close the centre inside the bevel. Do not make a zero-radius
    // ring which would give the normal solver a collapsed derivative.
    const last=this.id.length-1
    for(let i=1;i<sections-1;i++)this.index.push(last,last-i,last-i-1)
  }
  finish(){
    const geo=new BufferGeometry()
    geo.setAttribute('position',new BufferAttribute(new Float32Array(this.p),3))
    geo.setAttribute('normal',new BufferAttribute(new Int16Array(this.n),3,true))
    geo.setAttribute('shadeCode',new BufferAttribute(new Uint8Array(this.dye),4,true))
    geo.setAttribute('piece',new BufferAttribute(new Uint8Array(this.id),1))
    geo.setAttribute('stitch',new BufferAttribute(new Float32Array(this.grain),4))
    geo.setIndex(this.index)
    return geo
  }
}
