import {electric,trouble,task,inspection,extension,portable,drillLamp,shelfLight} from './addresses.js'
import {bayLength} from './bounds.js'
const glsl=n=>Number(n).toFixed(6)
const pick=(kind,sign)=>electric.find(f=>f.kind===kind&&Math.sign(f.x)===sign)
const literal=a=>'vec'+a.length+'('+a.map(glsl).join(',')+')'
const filament=f=>literal([f.x,f.y,f.z,f.p])
export const nightDesk=`
const vec4 troubleLamp=${filament(trouble)};
const vec4 drawingLamp=${filament(task)};
const vec4 shelfLamp=${filament(shelfLight[1])};
const vec3 shelfAxis=${literal(shelfLight[1].axis)};
const vec4 toolLamp=${filament(drillLamp)};
const vec3 toolAxis=${literal(drillLamp.axis)};
const vec4 handLamp=${filament(portable)};
const vec4 repairLamp=${filament(extension)};
const vec3 repairAxis=${literal(extension.axis)};
const vec3 shadeAxis=${literal(task.axis)};
`
export const returnLine=`
const vec4 firstLamp=${filament(inspection[0])};
vec3 railLight(vec3 p){
  float index=clamp(round((p.z-firstLamp.z)/9.6),.0,3.);
  return vec3(firstLamp.xy,firstLamp.z+9.6*index)-p;
}
`
export const closestPendant=`
vec4 canopyLight(vec3 p){
  if(p.x< -10.922&&p.y<4.11){
    if(p.z>17.68)return ${filament(pick('office',-1))};
    vec4 c=${filament(pick('shop',-1))};
    c.z+=clamp(round((p.z-c.z)/6.142),.0,6.)*6.142;
    return c;
  }
  vec4 c=p.x< -2.162?${filament(pick('pendant',-1))}:${filament(pick('pendant',1))};
  c.z=${glsl(bayLength)}*clamp(round(p.z/${glsl(bayLength)}),-3.,3.);
  return c;
}
`
// The source field in each depth cell is the analytic line integral
// of a softened inverse square. This keeps tiny bulbs from strobing
// between samples as the owner walks under a bell. Integrate in a
// frame centred on the midpoint to avoid subtracting two deep ranges.
export const hotAir=closestPendant+nightDesk+`
float bulbLight(vec3 to,vec3 D,float span,float width,float power,float gain,vec3 up){
  float distance2=dot(to,to);
  if(distance2>19.81)return 0.;
  float along=dot(to,D);
  float halfSpan=span*.5;
  vec3 narrow=to-D*clamp(along,-halfSpan,halfSpan);
  float radius2=max(.0,distance2-along*along)+width*width;
  float radius=sqrt(radius2);
  float accumulated=atan(span*radius,radius2+along*along-halfSpan*halfSpan)/radius;
  float cone=dot(narrow,up)*inversesqrt(dot(narrow,narrow)+width*width);
  float direction=.096+.904*smoothstep(-.061,.762,cone+.062);
  float outside=1.-smoothstep(2.35,3.557,abs(to.z));
  outside*=1.-smoothstep(6.3,18.02,distance2);
  return accumulated*direction*power*gain*outside;
}
float lampDepth(vec3 p,vec3 D,float span){
  vec4 bulb=canopyLight(p);
  float d=bulbLight(bulb.xyz-p,D,span,.346,bulb.w,.338,vec3(.0,1.,.0));
  if(p.x< -10.922){
     d*=roomAir(p);
     if(abs(p.z-shelfLamp.z)<3.6)d+=bulbLight(shelfLamp.xyz-p,D,span,.168,shelfLamp.w,1.212,shelfAxis);
     if(abs(p.z-toolLamp.z)<3.6)d+=bulbLight(toolLamp.xyz-p,D,span,.071,toolLamp.w,.433,toolAxis);
     if(abs(p.z-troubleLamp.z)<3.6)d+=bulbLight(troubleLamp.xyz-p,D,span,.091,troubleLamp.w,.257,vec3(.0,1.,.0));
     if(p.z>20.)d+=bulbLight(drawingLamp.xyz-p,D,span,.064,drawingLamp.w,.47,shadeAxis);
  }else if(abs(p.x)>5.54&&p.y<7.){
    vec4 side=p.x<.0?${filament(pick('bay',-1))}:${filament(pick('bay',1))};
    side.z+=14.4*round((p.z-side.z)/14.4);
    if(p.x>5.54&&abs(p.z-handLamp.z)<3.6)d+=bulbLight(handLamp.xyz-p,D,span,.11,handLamp.w,.439,vec3(.0,1.,.0));
    if(p.x>5.54&&abs(p.z-repairLamp.z)<3.6)d+=bulbLight(repairLamp.xyz-p,D,span,.072,repairLamp.w,.455,repairAxis);
    if(abs(side.z)<24.)d+=bulbLight(side.xyz-p,D,span,.208,side.w,.417,vec3(.0,1.,.0));
  }
  return d;
}
`
