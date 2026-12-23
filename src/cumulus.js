import {moisture,diffusion,curtains} from './valley/vapour.js'
import {bow} from './valley/spectrum.js'
import {skyLight} from './skyLight.js'
// Cloud light transport in a cylindrical shell. A ray can cross its lower
// and upper boundaries twice, or begin inside the cloud. Both intervals
// are integrated in order, clipped to the opaque scene and the end caps.
export const volumePass = `
precision highp sampler3D;
varying vec2 st;
uniform vec3 eye,sun;
uniform vec4 stormPulse;
uniform vec2 tanHalf,motionPhase;
uniform bool motionClouds;
uniform mat3 viewToWorld;
uniform float clock,day,gold,storm,strata;
uniform sampler2D depthMap,uplight;
uniform sampler3D cloudNoise;
const float R=15000.;
const float floorHeight=803.;
const float thickness=2155.;
const float extent=36500.;
vec3 wind(vec3 p,float phi){
  vec2 xy=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*p.xy;
  return vec3(xy,p.z);
}
${moisture}
${bow}
${curtains}
${skyLight}
// Sample the same moving cloud field as the terrain shadows. Sampling
// through the air on the camera side of the cloud produces shafts that
// move with a gap and stop at the silhouette of a hill or building.
vec4 underCloud(vec3 o,vec3 d,vec3 l,float end,float u,float cover,float shift){
  float weight=smoothstep(.31,.95,u)*day*(1.-smoothstep(.45,.81,storm));
  weight*=(1.-smoothstep(420.,1410.,eye.y))*smoothstep(.047,.25,sun.y);
  if(weight<.012||end<105.||strata<1.)return vec4(0.);
  float dist=min(end,4720.);
  float scatter=0.,total=0.;
  for(int i=0;i<9;i++){
    float t=(float(i)+shift)/9.;
    vec3 p=o+d*(dist*t);
    float r=length(p.xy);
    float h=R-r;
    if(h>1290.)break;
    float elevation=max(.193,-dot(p.xy,l.xy)/r);
    vec3 a=p+l*((1510.-h)/elevation);
    vec3 zone=parcel(a*vec3(.000035,.000035,.000039));
    vec3 mid=parcel(a*.000126+.348);
    vec3 eddy=parcel(a*.000423+vec3(.13,.35,clock*.001));
    float density=.428*zone.r+.452*mid.r+.12*mid.g+.106*(zone.b-.5)+.184*(.56*eddy.r+.44*eddy.g-.5);
    float sky=1.-smoothstep(.516-.226*cover,.692-.256*cover,density);
    float w=(1.-smoothstep(480.,1290.,h))*(1.-.76*t);
    scatter+=sky*w;
    total+=w;
  }
  if(total<.001)return vec4(0.);
  // The premultiplied colour can exceed the extinction term in direct
  // light. Hazy shadowed air absorbs more of the distant view.
  float openSky=scatter/total;
  float optical=weight*(.771+.416*gold)*(1.-exp(-.000401*dist*total/9.));
  float extinction=optical*mix(.381,.124,openSky);
  vec3 scattered=vec3(.278,.367,.498)*extinction*(1.-.76*openSky);
  scattered+=vec3(1.,.9-.228*gold,.774-.355*gold)*(.278*optical*openSky);
  return vec4(scattered,extinction);
}
void integrate(inout vec4 cloud,vec3 o,vec3 dir,vec3 light,vec2 interval,
               vec3 air,float scatter,float jitter,float weather){
  float lengthOf=interval.y-interval.x;
  if(lengthOf<=0.||cloud.a>.99)return;
  float start=interval.x;
  float far=smoothstep(3250.,22500.,start);
  // A tangent can cross kilometres of cloud. Spend more taps on its
  // visible front edge. Fractional counts keep all the other distances
  // continuous as the ray tips and the last sample appears or recedes.
  float steps=clamp(mix(23.,13.,far)*strata+min(8.,lengthOf*.0012),8.,56.);
  int count=int(ceil(steps));
  float dt=lengthOf/steps;
  float concentration=(.357+.452*smoothstep(2600.,14850.,lengthOf))*(1.-.812*far);
  ${diffusion}
    // Lamp light picks out the undersides of clouds. The volume uses
    // a co-rotating wind frame. Undo its drift to leave the light over
    // the streets. Use radians around the axis and metres along it.
    if(day<.82&&h<.82){
      float arc=atan(q.x,-q.y)+clock*.000245;
      vec2 pos=vec2(arc*.159154943,(q.z+clock*1.14)*.00001)+.5+.5/2048.;
      float power=textureLod(uplight,pos,.0).r;
      float under=(1.-smoothstep(.051,.82,h))*(1.-smoothstep(.0,.82,day));
      color+=vec3(.345,.139,.046)*power*power*under*(.726+.42*rho);
    }
    color=mix(color,air,1.-.968*exp(-dist*(.000053+.000089*weather)));
    cloud.rgb+=color*a*(1.-cloud.a);
    cloud.a+=a*(1.-cloud.a);
  }
}
void main(){
  vec3 v=vec3((st*2.-1.)*tanHalf,-1.);
  float r=length(v);
  vec3 ray=viewToWorld*(v/r);
  vec2 shift=compactDepth&&motionClouds?motionPhase:vec2(.0);
  float dist=decodeZ(texture2D(depthMap,st+shift).r)*r;
  float wall=(ray.z<0.?-50000.-eye.z:50000.-eye.z)/(abs(ray.z)>.00001?ray.z:.00001);
  float end=min(extent,min(dist,wall));
  gl_FragColor=vec4(0.);
  if(end<12.)return;
  // A street below the shell or an interior above it cannot reach any
  // cloud sooner than this. In full quality there may still be shafts.
  float gap=max(floorHeight-eye.y,eye.y-(floorHeight+thickness));
  if(strata<1.&&end<gap)return;
  vec3 origin=vec3(0.,eye.y-R,eye.z-1.14*clock);
  float radial=max(.0000001,dot(ray.xy,ray.xy));
  float mid=-dot(ray.xy,origin.xy)/radial;
  float perp=max(0.,dot(origin.xy,origin.xy)-radial*mid*mid);
  float outer=R-floorHeight,inner=outer-thickness;
  float a=sqrt(max(0.,outer*outer-perp)/radial);
  float b=sqrt(max(0.,inner*inner-perp)/radial);
  vec2 first=clamp(vec2(mid-a,mid-b),.0,end);
  vec2 second=clamp(vec2(mid+b,mid+a),.0,end);
  float phi=eye.x/R-clock*.000245;
  vec3 o=wind(origin,phi);
  vec3 dir=wind(ray,phi);
  vec3 light=wind(sun,phi);
  float phase=max(.0,dot(ray,sun));
  float scatter=.48*pow(phase,7.)+.63*pow(phase,48.);
  float weather=smoothstep(.08,.93,storm);
  vec3 horizon=air(ray);
  vec2 cell=floor(gl_FragCoord.xy);
  vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
  seed+=dot(seed,seed.yzx+19.19);
  float scramble=fract((seed.x+seed.y)*seed.z);
  float rank=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
  float jitter=fract(rank+.038*scramble);
  vec4 cloud=backscatter(ray,o,dir,end);
  cloud+=(1.-cloud.a)*rainBanks(o,dir,end,phase,jitter,max(weather,.621*rainAir.w));
  cloud+=(1.-cloud.a)*underCloud(o,dir,light,end,phase,weather,jitter);
  integrate(cloud,o,dir,light,first,horizon,scatter,jitter,weather);
  integrate(cloud,o,dir,light,second,horizon,scatter,fract(1.317-jitter),weather);
  if(stormPulse.w>.001){
    float coincidence=max(0.,dot(ray,normalize(stormPulse.xyz)));
    float scatterLight=.123+.438*pow(coincidence,6.)+.671*pow(coincidence,32.);
    cloud.rgb+=vec3(.724,.803,1.12)*stormPulse.w*scatterLight*cloud.a;
  }
  gl_FragColor=cloud;
}
`
