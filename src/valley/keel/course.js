// Dimensions along each route are metres. A and B are semi-axes,
// the next angle rotates the survey. Skew and sheer independently
// lengthen one reach and round the turn at the far end of the lake.
const {sin,cos,hypot,atan2,PI,abs}=Math
const tau=2*PI
export const marks=128
export const turnAngle=(a,b)=>atan2(sin(a-b),cos(a-b))
export function waypoint(line,a,o={}){
 const [x,z,w,h,angle,k,b]=line
 const sa=sin(a),ca=cos(a),c=cos(angle),s=sin(angle)
 const edge=ca*ca-sa*sa
 const X=w*sa*(1+k*ca),Z=h*(ca+b*sa*ca)
 const dx=w*(ca+k*edge),dz=h*(-sa+b*edge)
 o.x=x+X*c-Z*s;o.z=z+X*s+Z*c
 o.dx=dx*c-dz*s;o.dz=dx*s+dz*c
 const ax=w*(-sa-4*k*sa*ca),az=h*(-ca-4*b*sa*ca)
 const curvature=dx*az-dz*ax
 o.radius=(dx*dx+dz*dz)**1.5/curvature
 return o
}
export function wind(angle){
 return Math.sin(angle-.273)
}
// Wind blows from the open lake to the quay. A small auxiliary screw
// carries a vessel through stays. Time, not the viewer, determines position.
function pace(line,p){
 const length=hypot(p.dx,p.dz)
 const sign=Math.sign(line[7])
 const head=sign*(-.26963*p.dx+.96296*p.dz)/length
 const cross=abs(sign*(.96296*p.dx+.26963*p.dz)/length)
 return length/(abs(line[7])*(.657+.358*cross+.147*head))
}
// Integrate travel time and retain its derivative at each station.
// The monotone inverse gives the same position on either side of a
// visibility cut. The curvature and speed also feed the wake and heel.
export function passage(line){
 const sums=new Float64Array(marks+1),rates=new Float64Array(marks+1)
 const p={}
 const da=tau/marks
 rates[0]=pace(line,waypoint(line,0,p))
 let length=0
 for(let i=1;i<=marks;i++){
    const centre=pace(line,waypoint(line,da*(i-.5),p))
    length+=da*hypot(p.dx,p.dz)
    rates[i]=pace(line,waypoint(line,da*i,p))
    sums[i]=sums[i-1]+da*(rates[i-1]+4*centre+rates[i])/6
 }
 const period=sums[marks],sign=Math.sign(line[7])
 function timeAt(theta){
    let u=theta/da
    u-=marks*Math.floor(u/marks)
    const i=Math.min(marks-1,Math.floor(u)),v=u-i
    return sums[i]+(sums[i+1]-sums[i])*v*v*(3-2*v)+
       da*v*(1-v)*((1-v)*rates[i]-v*rates[i+1])
 }
 function sample(time,o={}){
    let u=time*sign
    u-=period*Math.floor(u/period)
    let i=0,j=marks
    while(j-i>1){
      const m=(j+i)>>1
      if(sums[m]>u)j=m
      else i=m
    }
    const span=sums[i+1]-sums[i],v=(u-sums[i])/span
    const f=v*v*(3-2*v),g=v*(1-v)
    const a=i*da+da*f+span*g*((1-v)/rates[i]-v/rates[i+1])
    waypoint(line,a,o)
    const norm=sign/hypot(o.dx,o.dz)
    o.speed=1/(pace(line,o)*abs(norm))
    o.dx*=norm;o.dz*=norm
    o.heading=atan2(o.dx,-o.dz)
    o.radius*=sign
    return o
 }
 return {period,length,sample,timeAt}
}
