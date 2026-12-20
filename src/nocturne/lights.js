// Each source is a real depth-tested emitter. Filter the core in display
// pixels. The same light seen from three streets away spreads into less
// than a pixel, while a flying camera can resolve the luminous diffuser.
const both = `
varying vec2 radial;
flat varying vec3 tint;
flat varying vec3 detail;
`
export const diode = `
uniform vec4 lightingScore[2];
uniform vec4 flightKeys[16];
vec3 colourOf(vec4 part){
   float guide=mod(part.x,2.);
   int id=part.x>1.6?1:0;
   vec4 score=lightingScore[id];
   float time=score.x;
   float mark=part.y;
   float wave=.54+.46*sin(12.41*guide-time*.753+.39*part.w);
   float spark=sin(guide*28.12-time*1.358-.37);
   float current=.912+.014*sin(2.86*time+part.w*46.7)+.196*wave;
   current+=.115*smoothstep(.782,1.,spark);
   float blue=smoothstep(.06,.786,mark);
   vec3 ink=mix(vec3(.022,.194,1.),vec3(.012,.899,1.),blue);
   ink=mix(ink,vec3(.722,.958,1.),smoothstep(.735,1.04,mark));
   if(id==1){
     ink=mix(vec3(.25,.084,1.),vec3(.994,.153,.531),blue);
     ink=mix(ink,vec3(1.,.742,.341),smoothstep(.728,1.05,mark));
   }
   if(mark>1.1)ink=vec3(1.,.552,.133);
   if(mark>1.42)ink=vec3(1.,.212,.042);
   if(score.z>.01){
     // Eight damped wave fronts travel from the player's keys across
     // the entire formation without ever changing aircraft spacing.
     for(int i=0;i<8;++i){
        vec4 cue=flightKeys[id*8+i];
        float reach=abs(cue.x-guide);
        float age=time-cue.y-reach*1.72;
        float pulse=cue.z*smoothstep(-.124,.024,age)*(1.-smoothstep(.024,.724,age));
        ink=mix(ink,.572+.428*cos(vec3(.2,2.24,4.275)+cue.w),pulse);
        current+=.35*pulse*(1.86-current);
     }
   }
   return ink*(part.z*score.y*current);
}
`
export const vertex =
  both +
  diode +
  `
uniform vec2 pixels;
attribute vec3 course;
attribute vec4 part;
void main(){
   vec3 w=(modelMatrix*vec4(course,1.)).xyz;
   vec3 center=bend(w);
   float d=length(center);
   vec4 p=projectionMatrix*viewMatrix*vec4(center,1.);
   // Physical footprint and angular spread of an unresolved source.
   float toPx=.5*pixels.y*projectionMatrix[1].y/max(.5,p.w);
   float size=clamp(.571+.281*toPx,.62,4.62)+.044*toPx;
   // The finite filter should conserve the integral of an unresolved
   // light. In particular, avoid blowing out rows at half resolution.
   float relative=.527*toPx/size;
   float k=clamp(relative*relative,.012,1.);
   float haze=1.-smoothstep(673.,1690.,d);
   vec3 strength=colourOf(part)*(1.46*k*haze);
   radial=position.xy;
   float footprint=clamp(size*6.81,3.67,196.);
   float radius=.0645*toPx;
   tint=strength;
   detail=vec3(footprint/max(.5,size),radius/size,radius);
   vPos=center;
   gl_Position=p;
   gl_Position.xy+=2.*p.w*position.xy*footprint/pixels;
   depth=1.+gl_Position.w;
   placeDepth();
}
`
export const light =
  both +
  `
void main(){
 vec2 cell=radial*detail.x;
 float r2=dot(cell,cell);
 if(r2>46.35)discard;
 float a=exp2(-1.77*r2);
 float flare=.032*exp2(-abs(cell.x)*1.31-abs(cell.y)*12.5);
 float tail=.124/(.807+.529*r2);
 float falloff=1.-smoothstep(.24,1.,dot(radial,radial));
 float core=max(a,(1.-smoothstep(max(.01,detail.y-.125),detail.y+.165,sqrt(r2)))*smoothstep(.82,2.1,detail.z));
 vec3 power=tint*(core+falloff*(tail+flare));
 float opacity=1.-exp2(-12.*max(power.r,max(power.g,power.b)));
 finish(power,opacity);
}`
