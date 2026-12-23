// Common geometry for the belt pitch line, keyed pulleys and Watt
// governor. In steady rotation the outwards force on the weighted
// joint balances gravity along the normal to the descending link.
const R=.4635,r=.075,lower=3.321,upper=5.177
const cos=(R-r)/(upper-lower),sin=Math.sqrt(1-cos*cos)
const arc=Math.acos(cos)
const tangent=(upper-lower)*sin
const bottom=(2*Math.PI-2*arc)*R,head=2*arc*r
const L=bottom+head+2*tangent
export const belt=Object.freeze({x:-7.375,R,r,lower,upper,arc,cos,sin,tangent,bottom,head,L,ratio:R/r})
export const watt=Object.freeze({x:-6.698,y:6.126,arm:.307,pivot:.098,mass:.111,radius:.082})
export function openAngle(speed){
 const u=speed*speed*belt.ratio*belt.ratio/9.81
 const {pivot,mass,arm}=watt
 let sine=1
 for(let i=0;i<11;i++){
    const a=u*(pivot+mass+arm*sine)
    sine=a/Math.sqrt(1+a*a)
 }
 return Math.asin(Math.max(.181,sine))
}
// Position of the running splice. Displacement is in metres from the
// lower tangent, not degrees around a single pulley.
export function contactAt(distance){
 const s=distance-L*Math.floor(distance/L)
 if(s<bottom){
   const a=arc+s/R
   return [lower+R*Math.cos(a),R*Math.sin(a),Math.cos(a),Math.sin(a)]
 }
 const span=s-bottom
 if(span<tangent)return [lower+R*cos+sin*span,-R*sin+cos*span,cos,-sin]
 const top=span-tangent
 if(top<head){
   const a=-arc+top/r
   return [upper+r*Math.cos(a),r*Math.sin(a),Math.cos(a),Math.sin(a)]
 }
 const u=top-head
 return [upper+r*cos-sin*u,r*sin+cos*u,cos,sin]
}
// Reduce phase before uploading it. After a few hours a float can only
// resolve centimetres at the spindle tip if the GPU multiplies the
// absolute time by the 6.18 transmission ratio. Each output has its own
// exact period, including the joiner's 5.485 m path.
export const rates=[1.261,.983,0,1.127],offset=[2.49,1.826,-.794,4.728]
const tau=2*Math.PI
export function driveCycle(a,id,t,loss){
 const theta=t*rates[id]+offset[id],quarter=theta+Math.PI*.5
 const i=4*id
 a[i]=theta%tau
 a[i+1]=(quarter*belt.ratio)%tau
 a[i+2]=(quarter*belt.R)%belt.L
 a[i+3]=Math.sin(openAngle(rates[id]*(1-loss)))
}
const f=a=>a.toFixed(10)
export const driveMotion=`
 if(code>=11){
    float spin=crankState[j].y;
    vec2 azimuth=vec2(cos(spin),sin(spin));
    mat2 rim=mat2(azimuth,vec2(-azimuth.y,azimuth.x));
    if(code==11){
       vec2 center=vec2(${upper},ticket.y);
       p.yz=center+rim*(p.yz-center);
       n.yz=rim*n.yz;
       return;
    }
    if(code==12){
       float s=mod(crankState[j].z+(p.z-ticket.y),${f(L)});
       float v=s-${f(bottom)};
       float w=v-${f(tangent)};
       vec2 path,axis;
       if(v<.0){
          float a=${f(arc)}+s/${R};
          axis=vec2(cos(a),sin(a));
          path=vec2(${lower},.0)+${R}*axis;
       }else if(w<.0){
          axis=vec2(${f(cos)},-${f(sin)});
          path=vec2(${lower},.0)+${R}*axis+vec2(-axis.y,axis.x)*v;
       }else if(w<${f(head)}){
          float a=w/${r}-${f(arc)};
          axis=vec2(cos(a),sin(a));
          path=vec2(${upper},.0)+${r}*axis;
       }else{
          axis=vec2(${f(cos)},${f(sin)});
          path=vec2(${upper},.0)+${r}*axis+vec2(-axis.y,axis.x)*(w-${f(head)});
       }
       p.yz=path+vec2(.0,ticket.y)+axis*(p.y-${f(lower+R)});
       n.yz=mat2(axis,vec2(-axis.y,axis.x))*n.yz;
       return;
    }
    vec3 datum=vec3(${watt.x},${watt.y},ticket.y);
    p-=datum;
    if(code!=13){
       float sinA=crankState[j].w;
       float cosA=sqrt(max(.0,1.-sinA*sinA));
       float offset=${watt.arm}*(1.-cosA);
       float side=sign(p.x);
       if(code==14||code==15){
          float turn=code==14?side*sinA:-side*sinA;
          mat2 tilt=mat2(cosA,turn,-turn,cosA);
          vec2 origin=vec2(side*${watt.pivot},code==14?.0:-${f(2*watt.arm)});
          p.xy=origin+tilt*(p.xy-origin);
          n.xy=tilt*n.xy;
          if(code==15)p.y+=2.*offset;
       }
       if(code==16)p.xy+=vec2(side*${watt.arm}*sinA,offset);
       if(code==17)p.y+=2.*offset;
    }
    p.xz=rim*p.xz;
    n.xz=rim*n.xz;
    p+=datum;
    return;
 }
`
