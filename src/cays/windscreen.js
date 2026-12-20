// Thin safety glass, evaluated after the opaque saloon. Wiper sweep
// uses the same pivot as the physical arm on each front window.
export const safetyGlass = `
varying vec3 wallPoint;
varying vec2 tex;
flat varying vec4 paint;
flat varying vec3 id;
float dew(vec2 windowPos,float size,float salt){
  vec2 f=windowPos*size;
  float r=noise(floor(f)+salt);
  vec2 w=vec2(fract(31.*r+.44),fract(11.*r+.17));
  vec2 v=fract(f)-.22-.56*w;
  v.y*=.73;
  float a=length(v);
  float s=step(.51,r);
  return (smoothstep(.006,.046,a)-smoothstep(.043,.157,a))*s;
}
void main(){
 float d=max(.003,length(vPos));
 vec3 ray=vPos/d;
 vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
 if(dot(n,ray)>.0)n=-n;
 float sight=clamp(dot(n,-ray),.0,1.);
 vec3 r=reflect(ray,n);
 float amber=1.-smoothstep(.05,.78,day);
 float wet=smoothstep(.645,.86,storm);
 float v=.5+.5*sin(2.6*r.x+3.6*r.z);
 float u=atan(r.z,r.x);
 float field=sin(u*27.26)+cos(12.6*u+v*.76);
 float dark=1.-smoothstep(.034,.14,r.y+.054*field);
 float glint=pow(max(.0,dot(r,sun)),419.);
 float band=.5+.5*sin(tex.x*8.14+tex.y*3.671);
 vec3 sea=mix(vec3(.244,.37,.391),vec3(.427,.581,.637),band);
 vec3 stone=mix(vec3(.24,.197,.14),vec3(.59,.511,.41),v*.67+.16*field);
 vec3 sky=mix(vec3(.904,.941,.934),vec3(.311,.448,.678),smoothstep(-.14,.72,r.y));
 vec3 color=mix(sky,mix(stone,sea,1.-smoothstep(-.53,-.071,r.y)),dark);
 float shine=pow(1.-sight,3.43);
 float opacity=.078+.55*shine+.039*band+.11*glint;
 color=mix(color,vec3(.072,.153,.178),.213)*(.73*day+.124);
 color+=vec3(.993,.702,.387)*(glint*(1.-wet)*3.+amber*.086*(1.+field)*dark);
 if(wet>.01&&d<32.){
   vec2 q=tex;
   float rain=wet*(1.-smoothstep(5.,32.,d));
   if(paint.w==93.){
     vec2 b=vec2(q.x-.5,1.034-q.y)*vec2(1.438,1.082);
     float phase=clock*4.711;
     float diff=atan(b.x,b.y)-.632*sin(phase);
     float angle=atan(b.x,b.y);
     float wiped=(1.-smoothstep(.593,.687,abs(angle)))*smoothstep(.166,.297,length(b))*(1.-smoothstep(1.02,1.06,length(b)));
     rain*=1.-wiped*(1.-.182*min(1.,abs(diff)));
   }
   float stroke=noise(q*vec2(86.,2.)+vec2(.0,clock*.63));
   float streak=smoothstep(.729,.866,stroke);
   float water=dew(q,32.,.233)*.459+dew(q,9.3,14.)*.328;
   water+=.163*streak;
   opacity+=rain*(water+.027);
   color+=rain*(.068+water*.632)*(.36+.77*day);
 }
 finish(color,min(.859,opacity)*(1.-smoothstep(68.,162.,d)));
}
`
