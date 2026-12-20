import { Matrix4 } from 'three'
import { R } from './land.js'
import { focus } from './receiver.js'
import { mountHeight } from './kestrel.js'

// Map camera-relative coordinates back into the local frame of the
// parabolic sheet. The X scale changes at altitude. Without this term,
// the tip of a 60 m reflector on Kestrel can miss by over a metre.
const tangent = new Matrix4()
export function apertureMatrix(out, centre, orientation, eye) {
  const a = (centre.x - eye.x) / R
  const s = Math.sin(a),
    c = Math.cos(a),
    radius = R - centre.y
  const x = radius * s
  const y = centre.y - eye.y + 2 * radius * Math.sin(0.5 * a) ** 2
  const z = centre.z - eye.z
  const scale = R / radius
  tangent.set(
    c * scale,
    s * scale,
    0,
    -(c * x + s * y) * scale,
    -s,
    c,
    0,
    s * x - c * y,
    0,
    0,
    1,
    -z,
    0,
    0,
    0,
    1,
  )
  return out.makeRotationFromQuaternion(orientation).transpose().multiply(tangent)
}

// Clip the sun ray at the rim of the bowl. The signed minimum of the
// quadratic along the remaining ray gives a soft silhouette, including
// when the dish has tilted far enough to see its own edge in profile.
// This avoids rerendering the static depth image on every servo update.
export const dishShade = `
uniform mat4 receiverFrame[4];
uniform vec3 receiverUp[4];
uniform bool arrayActive,motionDishes;
// The backing cylinder and conical pedestal are stationary, although
// their coordinates in the tilted bowl move. Project the closest point
// of the ray onto each frustum's finite vertical interval.
float pedestal(vec3 p,vec3 d,float h,float dh,float ymin,float ymax,float r0,float r1){
    if (h>ymax) return .0;
    float lo=max(.0,(ymin-h)/dh),hi=(ymax-h)/dh;
    float k=(r1-r0)/(ymax-ymin),r=r0+k*(h-ymin);
    float dr=k*dh;
    float b=dot(p,d)-dr*r;
    float a=dot(d,d)-dr*dr;
    float t=a>.000001?clamp(-b/a,lo,hi):a*(lo+hi)+2.*b<.0?hi:lo;
    float gap=length(p+t*d)-(r+t*dr);
    float width=clamp(t*.00564,.097,1.26);
    return 1.-smoothstep(-width,width,gap);
}
float receiverShadow(vec3 point){
 if(!arrayActive || !motionDishes || mirroring || day<.03 || dot(point,point)>810000.)return 1.;
 float stop=0.;
 for(int i=0;i<4;i++){
    mat4 frame=receiverFrame[i];
    vec3 p=(frame*vec4(point,1.)).xyz;
    if(dot(p,p)>490000.)continue;
    vec3 d=normalize(mat3(frame)*sun);
    vec3 up=receiverUp[i];
    float dy=dot(d,up);
    if(dy>.01){
      float y=dot(p,up);
      vec3 a=p-y*up,b=d-dy*up;
      float h=y+${mountHeight};
      if(dot(a,a)<122500.&&h<37.){
        stop=max(stop,pedestal(a,b,h,dy,-7.,2.41,17.63,15.86));
        stop=max(stop,pedestal(a,b,h,dy,2.41,25.56,11.16,6.11));
        stop=max(stop,pedestal(a,b,h,dy,24.49,27.86,8.03,8.47));
        stop=max(stop,pedestal(a,b,h,dy,27.86,37.,5.21,4.56));
      }
    }
    float lip=${(30 * 30) / (4 * focus)}-p.y;
    if(lip<0.&&d.y>=0.)continue;
    float a=dot(d.xz,d.xz);
    float b=dot(p.xz,d.xz)-${2 * focus}.*d.y;
    float t=max(.0,-b/max(.00001,a));
    float edge=lip/(d.y>=.0?max(.00005,d.y):min(-.00005,d.y));
    bool cap=d.y>=.0?t>edge:t<edge;
    if(cap)t=max(.0,edge);
    vec3 q=p+d*t;
    float f=dot(q.xz,q.xz)-${4 * focus}.*q.y;
    if(cap)f*=max(.085,abs(d.y));
    float halfWidth=60.*clamp(t*.00564,.157,1.674);
    stop=max(stop,1.-smoothstep(-halfWidth,halfWidth,f));
 }
 float weight=1.-smoothstep(580.,900.,length(point));
 return 1.-stop*weight*.494*smoothstep(.03,.54,day)*(.6+.4*day)*(1.-.76*storm);
}
`
