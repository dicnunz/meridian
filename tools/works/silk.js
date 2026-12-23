// Verlet sheet relaxation for the oiled canvas, coarse laundry, aprons
// and folded covers. Used at authoring time, never in the render loop.
// Length units are metres. Rest lengths, shear and bend derive from the
// actual cut pattern. Elliptical/box colliders use hard contact and grip.
const {min,max,sqrt,sin,cos,abs,round}=Math
export function relax(pattern){
 const {nx,ny,w,h,yaw=0,centre,objects,grain=0,shrink=.98,turn=0,nudge=.013,pins=[],steps=198,drag=.991}=pattern
 const length=(nx+1)*(ny+1),F=new Float64Array(3*length),P=F.slice()
 const frozen=new Uint8Array(length)
 const point=(i,j)=>3*(j*(nx+1)+i)
 const skip=(i,j)=>i<0||i>nx||j<0||j>ny
 const du=w/nx,dv=h/ny
 const abc=[]
 function stitch(i,j,dx,dy,stiff){
   if(skip(i+dx,j+dy))return
   const a=point(i,j),b=point(i+dx,j+dy)
   const L=sqrt(du*du*dx*dx+dv*dv*dy*dy)
   abc.push(a,b,L,stiff)
 }
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const index=point(i,j),u=(i/nx-.5)*w,v=(j/ny-.5)*h
   const a=shrink*u,b=shrink*v,omega=turn*u
   F[index]=centre[0]+cos(yaw)*a+sin(yaw)*b+nudge*.3*cos(v*14.29+u)
   F[index+1]=centre[1]+omega+grain*(cos(u*26.13+v*4.2)+.731*sin(v*14.978+u*3.21)+.281*sin(v*36.-u*49.13))
   F[index+2]=centre[2]+cos(yaw)*b-sin(yaw)*a+nudge*.66*sin(u*6.3+v*13.41)
   // A pattern too long to drop flat between fixed objects can
   // start in a loosely folded state, with the same rest lengths.
   if(pattern.initial)F.set(pattern.initial(F[index],F[index+1],F[index+2],u,v),index)
   stitch(i,j,1,0,1);stitch(i,j,0,1,1)
   stitch(i,j,1,1,.68);stitch(i,j,-1,1,.68)
   const flex=pattern.flex??.158
   stitch(i,j,2,0,flex);stitch(i,j,0,2,flex)
   stitch(i,j,3,0,flex*.39);stitch(i,j,0,3,flex*.39)
 }
 for(let [u,v,xyz] of pins){
   const i=point(round(u*nx),round(v*ny))
   frozen[i/3]=1
   F.set(xyz,i)
 }
 const links=new Float64Array(abc)
 P.set(F)
 const contact=new Uint8Array(length)
 const skin=pattern.pad??.008
 for(const o of objects)if(o.pitch){o.sin=sin(o.pitch);o.cos=cos(o.pitch)}
 function touch(){
   for(let i=0;i<F.length;i+=3){
     if(frozen[i/3])continue
     let a=F[i],b=F[i+1],c=F[i+2]
     for(let k=0;k<objects.length;k++){
       const o=objects[k]
       const x=a-o.x,b0=b-o.y,c0=c-o.z
       const y=o.pitch?b0*o.cos+c0*o.sin:b0
       const z=o.pitch?c0*o.cos-b0*o.sin:c0
       const rx=o.half[0]+skin,ry=o.half[1]+skin,rz=o.half[2]+skin
       const px=rx-abs(x),py=ry-abs(y),pz=rz-abs(z)
       if(min(px,py,pz)<=0)continue
       // Minkowski-sum contact for a seat rail or a padded shoulder.
       // Treat the corners as spheres and the long edges as cylinders.
       if(o.round){
         const r=o.round
         const u=x-min(rx-r,max(r-rx,x)),v=y-min(ry-r,max(r-ry,y)),w=z-min(rz-r,max(r-rz,z))
         const length=sqrt(u*u+v*v+w*w)
         if(length>=r)continue
         if(length>1.e-9){
           const t=r/length-1
           a+=u*t
           b+=o.pitch?(o.cos*v-o.sin*w)*t:v*t
           c+=o.pitch?(o.sin*v+o.cos*w)*t:w*t
           contact[i/3]=1
           continue
         }
       }
       if(o.form==='barrel'){
         const n=sqrt(x*x/(rx*rx)+y*y/(ry*ry))
         if(n>=1)continue
         const t=min(rx,ry)*(1-n)
         if(pz<t)c+=z<0?-pz:pz
         else{a=o.x+x/n;b=o.y+y/n}
       }else if(px<py&&px<pz)a+=x<0?-px:px
       else if(o.pitch){
         const dy=py<pz?(y<0?-py:py):0
         const dz=py<pz?0:(z<0?-pz:pz)
         b+=o.cos*dy-o.sin*dz;c+=o.sin*dy+o.cos*dz
       }
       else if(py<pz)b+=y<0?-py:py
       else c+=z<0?-pz:pz
       contact[i/3]=1
     }
     F[i]=a;F[i+1]=b;F[i+2]=c
   }
 }
 const g=-9.81/104**2
 for(let frame=0;frame<steps;frame++){
   let decay=drag-.135*max(0,1-(steps-frame)*.014)
   for(let i=0;i<F.length;i+=3){
    if(frozen[i/3])continue
    const loss=contact[i/3]?.556:decay
    const vx=(F[i]-P[i])*loss,vy=(F[i+1]-P[i+1])*loss,vz=(F[i+2]-P[i+2])*loss
    P[i]=F[i];P[i+1]=F[i+1];P[i+2]=F[i+2]
    F[i]+=vx;F[i+1]+=vy+g;F[i+2]+=vz
    contact[i/3]=0
   }
   const passes=pattern.passes??9
   for(let k=0;k<passes;k++){
    const rev=(k+frame)%2,inc=rev?-4:4
    for(let j=rev?links.length-4:0;j>=0&&j<links.length;j+=inc){
     const a=links[j],b=links[j+1]
     const x=F[b]-F[a],y=F[b+1]-F[a+1],z=F[b+2]-F[a+2]
     const length=sqrt(x*x+y*y+z*z)
     if(length<1e-8)continue
     const f=(length-links[j+2])/length*links[j+3]
     const A=frozen[a/3],B=frozen[b/3]
     const aa=A?0:B?f:.5*f,bb=B?0:A?f:.5*f
     F[a]+=aa*x;F[a+1]+=aa*y;F[a+2]+=aa*z
     F[b]-=bb*x;F[b+1]-=bb*y;F[b+2]-=bb*z
    }
    touch()
   }
 }
 let sum=0,peak=0,count=0,largest=null
 for(let i=0;i<links.length;i+=4){
   if(links[i+3]<.9)continue
   const a=links[i],b=links[i+1]
   const d=Math.hypot(F[b]-F[a],F[b+1]-F[a+1],F[b+2]-F[a+2])
   const strain=abs(d/links[i+2]-1)
   sum+=strain;count++
   if(strain>peak){
     peak=strain
     largest=[a,b].map(i=>[i/3%(nx+1),Math.floor((i/3)/(nx+1)),...F.slice(i,i+3)].map(t=>+t.toFixed(5)))
   }
 }
 if(!(sum/count<.035&&peak<.44))throw Error('excessive distortion '+[sum/count,peak]+' at '+JSON.stringify(largest))
 return {F,nx,ny,mean:sum/count,peak,largest}
}
