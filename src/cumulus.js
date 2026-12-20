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
float shape(vec3 q, float layer,float weather,bool light){
  if(layer<=0.||layer>=1.)return 0.;
  vec3 slow=q*vec3(.000035,.000035,.000039);
  float zones=textureLod(cloudNoise,slow,0.).r;
  float mid=textureLod(cloudNoise,q*.000126+.348,0.).r;
  float bottom=clamp(.108+.34*(zones-.5)+.12*(mid-.5),.018,.261);
  float h=smoothstep(bottom,bottom+.112,layer)*(1.-smoothstep(.371,.963,layer));
  float cover=.528*zones+.472*mid;
  float threshold=.644-.298*weather+.354*(1.-h);
  if(cover<threshold-.103)return 0.;
  float rough=textureLod(cloudNoise,q*.000423+vec3(.13,.35,clock*.001),0.).r;
  // Shape erosion is strongest on windward edges. Use the large
  // billows to displace the small features, so the clouds keep their
  // depth when passing from a clear patch into thick vapour.
  float edge=cover+.271*(rough-.5)-threshold;
  if(edge<-.132)return 0.;
  if(!light){
    vec3 billow=vec3(mid-rough,rough-.5,mid-zones);
    float detail=textureLod(cloudNoise,q*.001417+.212*billow,0.).r;
    edge+=.127*(detail-.502);
    if(strata>.94 && edge<.097){
      vec3 fold=vec3(detail-.5,billow.z,billow.x);
      float wisp=textureLod(cloudNoise,q*.002863+fold*.167,.0).r;
      edge+=.043*(wisp-.54);
    }
  }
  return h*smoothstep(-.061,.146,edge);
}
float heightOf(vec3 q){
   return (R-length(q.xy)-floorHeight)/thickness;
}
float sunPath(vec3 point,vec3 light,float weather){
  vec3 a=point+light*98.;
  vec3 b=point+light*297.;
  vec3 c=point+light*614.;
  float shadow=shape(a,heightOf(a),weather,true)*1.124;
  shadow+=shape(b,heightOf(b),weather,true)*1.35;
  shadow+=shape(c,heightOf(c),weather,true)*1.614;
  // A broad lobe carries the second scattering into the shade.
  return .768*exp(-shadow)+.232*exp(-.283*shadow);
}
vec3 sky(vec3 ray,float phase){
  vec3 c=mix(vec3(.81,.87,.904),vec3(.297,.573,.793),smoothstep(-.08,.9,ray.y));
  c+=phase*vec3(.329,.222,.11)+gold*vec3(.17,.019,-.138)*(1.-ray.y);
  c=mix(c,vec3(.513,.553,.617),storm*.94);
  return mix(vec3(.033,.064,.133)+.081*phase,c,day);
}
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
    float zones=textureLod(cloudNoise,a*vec3(.000035,.000035,.000039),0.).r;
    float mid=textureLod(cloudNoise,a*.000126+.348,0.).r;
    float eddy=textureLod(cloudNoise,a*.000423+vec3(.13,.35,clock*.001),0.).r;
    float density=.528*zones+.472*mid+.208*(eddy-.5);
    float sky=1.-smoothstep(.526-.265*cover,.696-.285*cover,density);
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
  int count=int(mix(21.,12.,far)*strata);
  count=clamp(count+int(min(8.,lengthOf*.0012)),8,52);
  float dt=lengthOf/float(count);
  vec3 bright=mix(vec3(.112,.144,.251),vec3(1.149,1.149,1.142)+gold*vec3(.123,-.037,-.182),day);
  vec3 dark=mix(vec3(.039,.061,.108),vec3(.261,.356,.478)+gold*vec3(.171,.023,-.059),day);
  for(int i=0;i<52;i++){
    if(i>=count||cloud.a>.986)break;
    // Rotate through a low-discrepancy sequence down each ray. Reusing
    // the same offset in every slice turns soft edges into dotted bands.
    float sub=fract(jitter+float(i)*.61803399);
    float dist=start+(float(i)+.075+.85*sub)*dt;
    vec3 q=o+dir*dist;
    float h=heightOf(q);
    float rho=shape(q,h,weather,false);
    if(rho<.0022)continue;
    float a=1.-exp(-rho*dt*.00494);
    a*=1.-smoothstep(24000.,extent,dist);
    float transmittance=sunPath(q,light,weather);
    float elevation=smoothstep(-.33,1.,h);
    float ambient=.087+.531*elevation;
    float lit=.615*transmittance+.073*sqrt(transmittance)+ambient-.13*rho;
    // Warm light along a sunward rim, cool light reflected from the
    // surface below. Thin highlights must stay separate from the body.
    vec3 color=mix(dark,bright,lit);
    float rim=.067+.49*scatter;
    float powder=1.-exp(-3.7*rho);
    float lining=transmittance*(.81+.71*powder)*(1.-.858*rho);
    color+=vec3(1.,.867-.125*gold,.703-.204*gold)*rim*lining*day;
    color+=vec3(.024,.033,.027)*powder*(1.-elevation)*day;
    float peak=max(.001,max(color.r,max(color.g,color.b)));
    float toe=max(0.,peak-.937);
    color*=1.-(toe-.263*(1.-exp(-3.8*toe)))/peak;
    color*=1.-weather*.402;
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
    color=mix(color,air,.059+.732*smoothstep(220.,31000.,dist));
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
  vec3 air=sky(ray,scatter);
  vec2 cell=floor(gl_FragCoord.xy);
  vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
  seed+=dot(seed,seed.yzx+19.19);
  float scramble=fract((seed.x+seed.y)*seed.z);
  float rank=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
  float jitter=fract(rank+.33*scramble);
  vec4 cloud=underCloud(o,dir,light,end,phase,weather,jitter);
  integrate(cloud,o,dir,light,first,air,scatter,jitter,weather);
  integrate(cloud,o,dir,light,second,air,scatter,fract(1.317-jitter),weather);
  if(stormPulse.w>.001){
    float coincidence=max(0.,dot(ray,normalize(stormPulse.xyz)));
    float scatterLight=.123+.438*pow(coincidence,6.)+.671*pow(coincidence,32.);
    cloud.rgb+=vec3(.724,.803,1.12)*stormPulse.w*scatterLight*cloud.a;
  }
  gl_FragColor=cloud;
}
`
