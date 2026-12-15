import { lux } from '../gleam.js'
import { streetProjection } from '../bitumen.js'

const stems = `
centroid varying vec3 gardenPoint,roundOff,uvHeight;
centroid varying vec4 pigment;
flat varying vec2 wash;
`
export const plantVertex =
  streetProjection +
  stems +
  `
attribute vec4 siting,stretch,detail,tint;
attribute vec3 roundNormal;
void main(){
   vec3 p=position*stretch.xyz;
   float s=sin(siting.w),c=cos(siting.w);
   mat2 turn=mat2(c,-s,s,c);
   float wave=siting.x*.93+siting.z*.47+1.76*clock;
   float b=clock*1.631+.421*wave;
   if(tint.w<4.5){
      float h=max(.0,position.y);
      vec2 wind=vec2(sin(wave)+.23*sin(2.62*b),.538*cos(b+position.y*.37));
      p.xz+=h*h*vec2(detail.z-.5,.19*sin(siting.x))*.011;
      p.xz+=wind*(.046+.126*storm)*smoothstep(5.,14.,h);
      p.y+=sin(wave*1.42+p.z*.253)*min(1.,dot(position.xz,position.xz)*.083)*(.078+.206*storm);
   }else{
      p.y+=dot(p.xz,detail.xy);
      float t=smoothstep(.0,1.,position.y);
      float f=wave+position.y*.53+.334*position.z;
      p.xz+=vec2(sin(f)+.32*sin(2.43*b),cos(b+position.x)*.61)*t*(.037+.069*storm);
   }
   p.xz=turn*p.xz;
   gardenPoint=siting.xyz+p;
   if(!casting){
     vec3 n=roundNormal/stretch.xyz;
     n.xz=turn*n.xz;
     roundOff=n;
     uvHeight=vec3(uv,position.y);
     wash=detail.zw;
     pigment=tint;
   }
   streetscape(modelMatrix[3].xyz-eye+gardenPoint);
}
`
export const plantSurface =
  stems +
  lux +
  `
uniform sampler2D bark_brown_02;
vec3 petalColour(float h) {
   if(h<.14)return vec3(.96,.923,.814);
   if(h<.28)return vec3(.942,.294,.294);
   if(h<.41)return vec3(.917,.387,.221);
   if(h<.58)return vec3(.993,.742,.22);
   if(h<.72)return vec3(.605,.545,.924);
   if(h<.86)return vec3(.813,.523,.872);
   return vec3(.964,.389,.573);
}
void main(){
   float d=length(vPos);
   vec3 eyeDir=vPos/max(d,.001);
   vec3 N=cross(dFdx(vPos),dFdy(vPos));
   if(dot(roundOff,roundOff)>.019)N=roundOff;
   N=normalize(N);
   if(dot(N,eyeDir)>.0)N=-N;
   vec3 base=pigment.rgb*(.929+.136*wash.x);
   float kind=floor(pigment.w+.5);
   vec2 g=uvHeight.xy;
   float h=uvHeight.z;
   bool small=kind>4.5;
   float fill=small?.627+.405*smoothstep(-.163,.457,h):1.;
   float transmit=.417;
   if(kind==1.){
     float ring=h*7.738+.103*sin(h*51.7+g.x*3.76)+.143*noise(g*12.+h*.183);
     float shade=1.-smoothstep(.042,.17,abs(fract(ring)-.39));
     float lines=1.-smoothstep(.086,.72,fwidth(ring));
     vec3 bark=texture2D(bark_brown_02,g*.95).rgb;
     float fibre=noise(g*vec2(45.,147.)+vec2(h*3.19,.0));
     base*=.358+1.469*bark+lines*(.357*fibre-.086-.186*shade);
     base*=.794+.187*smoothstep(.95,2.64,h);
     transmit=0.;
   }else if(kind==2.||kind==5.||kind==6.){
     float spine=1.-smoothstep(.003,.059+fwidth(g.x),abs(g.x-.5));
     base*=.798+.218*g.y+.124*spine;
     if(kind==2.)base*=1.08;
   }else if(kind==10.){
     if(d<54.){
       vec2 at=gardenPoint.xz*16.+gardenPoint.y*vec2(5.882,16.684);
       float veins=noise(at)+.54*noise(at*2.476);
       base*=.654+veins*.392;
     }
     transmit=.182;
   }else if(kind==7.||kind==11.){
     base*=petalColour(wash.y)*(1.06+.17*g.y);
     transmit=.624;
     if(kind==11.){
       float centre=1.-smoothstep(.136,.75,g.y);
       base*=vec3(1.,.86,.94)*(.813+g.y*.263);
       base=mix(base,vec3(.431,.194,.274),.39*centre);
       float mottled=noise(g*vec2(4.68,9.766)+uvHeight.z*61.163);
       float speckle=smoothstep(.695,.812,mottled);
       base=mix(base,vec3(.433,.137,.149),speckle*(1.-smoothstep(1.43,4.173,d)));
     }
   }
   float back=max(.0,-dot(sun,N));
   float front=max(.0,dot(sun,N));
   float incidence=front+back*transmit;
   float directShade=streetShade(gardenPoint,N,d);
   float sky=.494+.094*N.y+.151*transmit;
   float shade=mix(.48+.52*directShade,directShade,day);
   vec3 colour=lit(base*(sky+.54*incidence)*fill)*mix(shade,1.,small?.19:.028);
   colour+=base*back*transmit*day*vec3(.37,.351,.189)*directShade*fill;
   if(d<87.&&transmit>.01){
      float shine=pow(max(.0,dot(reflect(eyeDir,N),sun)),27.);
      colour+=vec3(.181,.159,.116)*shine*shade*day*fill;
   }
   if(day<.868)colour+=lampColour(districtLight(gardenPoint.xz),base,.627)*fill;
   finish(atmos(max(colour,vec3(.006)),vPos),1.);
}
`
