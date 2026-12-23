// Geometric scene metering in a two-pixel GPU target. A bright street
// lamp covers too little of the field to send the entire view to black.
// Reset the meter on map jumps, clock rewinds and long frame gaps.
import * as T from 'three'
import {measurePupil} from './valley/accommodation.js'
import {rangeMeter} from './valley/stock.js'
import {sourceMask,opticalSun} from './valley/sunImage.js'
export const measure = `
  uniform sampler2D previousMeter,colour;
  uniform float response,day;
  uniform vec3 eye;
  ${sourceMask}
  ${measurePupil}
  void main(){
    if(gl_FragCoord.x>1.){
       gl_FragColor=rackFocus();
       return;
    }
    float logs=0.,light=0.,samples=0.;
    float squareSum=0.,under=0.,over=0.;
    for(int i=0;i<257;i++){
      float k=float(i);
      vec2 point=fract(vec2(.754877666,.56984029)*k+.3617);
      vec3 rgb=texture2D(colour,point).rgb;
      if(volume>.0){
        vec4 haze=textureLod(volumeColor,point-motionPhase,.0);
        float amount=smoothstep(3.,76.,decodeZ(textureLod(depthMap,point,.0).r));
        rgb+=amount*(haze.rgb-haze.a*rgb);
      }
      vec2 rel=point-.5;
      float weight=1.22-.96*dot(rel,rel);
      float value=dot(rgb,vec3(.236,.667,.097));
      float lv=log(max(.019,value));
      logs+=weight*lv;
      squareSum+=weight*lv*lv;
      under+=weight*(1.-smoothstep(.204,.398,value));
      over+=weight*smoothstep(.536,.95,value);
      light+=weight*smoothstep(.31,.68,value);
      samples+=weight;
    }
    float mean=exp(logs/samples);
    float low=1.-smoothstep(.065,.248,mean);
    low*=1.-.687*smoothstep(.015,.167,light/samples);
    float needed=low*(1.-smoothstep(.084,.51,day));
    float previous=texture2D(previousMeter,vec2(.25,.5)).r;
    float value=mix(previous,needed,response);
    if(abs(value-previous)<.00196&&abs(needed-previous)>.003)value=previous+.00394*sign(needed-previous);
    // Use the log mean in daylight too. Protect small, intense
    // highlights while giving the eye time to settle inside a room.
    float gain=clamp(pow(.395/max(mean,.065),.345),.843,1.462);
    float level=clamp((gain-.75)/.78,0.,1.);
    float oldGain=texture2D(previousMeter,vec2(.25,.5)).g;
    float next=mix(oldGain,level,min(1.,response*(level<oldGain?1.87:.852)));
    if(response>.999)next=level;
    if(abs(next-oldGain)<.00196&&abs(level-oldGain)>.003)next=oldGain+.00394*sign(level-oldGain);
    float pow2log=(logs/samples)*(logs/samples);
    ${rangeMeter}
    gl_FragColor=vec4(value,next,apertureMeasure(),surround);
  }
`
export function exposureMeter(uniforms, material) {
  const options = { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }
  let front = new T.WebGLRenderTarget(2, 1, options),
    back = front.clone()
  uniforms.previousMeter = { value: front.texture }
  uniforms.response = { value: 1 }
  uniforms.meter = { value: front.texture }
  uniforms.eyeAdapt = { value: 0 }
  uniforms.daylightImage = {value:new T.Vector4(0,0,1,0)}
  uniforms.daylightGain = { value: 1 }
  const shade = material(measure),
    position = new T.Vector3(0, -1e6, 0)
  let prior = -1,
    day = -1
  const expose = (renderer, screen, scene, camera) => {
    const eye = uniforms.eye.value,
      t = uniforms.clock.value
    const dt = t - prior
    const m=uniforms.viewToWorld.value.elements
    const s=uniforms.sun.value
    const x=m[0]*s.x+m[1]*s.y+m[2]*s.z
    const y=m[3]*s.x+m[4]*s.y+m[5]*s.z
    const z=-(m[6]*s.x+m[7]*s.y+m[8]*s.z)
    const f=uniforms.tanHalf.value
    const image=uniforms.daylightImage.value
    image.w=0
    if(z>.176&&f.x>0&&f.y>0&&!uniforms.panoramic.value){
      const u=.5+.5*x/(z*f.x),v=.5+.5*y/(z*f.y)
      const d=Math.max(0,Math.min(u,v,1-u,1-v))
      const mask=Math.min(1,14.7*d)
      image.set(u,v,.5/(z*f.y),mask*mask*(3-2*mask)*uniforms.day.value)
    }
    if (uniforms.habitat.value < 0.5 || eye.y < 0) {
      uniforms.eyeAdapt.value = 0
      prior = -1
      return
    }
    const jump =
      prior < 0 ||
      dt < 0 ||
      dt > 0.7 ||
      position.distanceToSquared(eye) > 141 * 141 ||
      Math.abs(day - uniforms.day.value) > 0.111
    day = uniforms.day.value
    prior = t
    position.copy(eye)
    uniforms.eyeAdapt.value = 1
    uniforms.response.value = jump || dt === 0 ? 1 : 1 - Math.exp(-dt * 2.74)
    uniforms.previousMeter.value = front.texture
    screen.material = shade
    renderer.setRenderTarget(back)
    renderer.render(scene, camera)
    const swap = front
    front = back
    back = swap
    uniforms.meter.value = front.texture
  }
  expose.pass = shade
  expose.meter = () => front
  return expose
}

export const darkAdaptation = `
uniform sampler2D meter;
uniform float eyeAdapt,daylightGain;
${opticalSun}
vec3 lowLight(vec3 c){
  if(eyeAdapt<.001)return c;
  float amount=texture2D(meter,vec2(.25,.5)).r;
  vec3 shoulder=clamp(1.-c,0.,1.);
  vec3 light=c*(1.+amount*shoulder*shoulder*vec3(.767,.694,.557));
  float gain=.75+.78*texture2D(meter,vec2(.25,.5)).g;
  return light*mix(1.,gain,daylightGain*smoothstep(.12,.82,day));
}
`
// Rays that cross the inversion layer see irregular banks of fog from
// above and can emerge into clean air a few hundred metres up.
export const inversionNoise = `
float bankNoise(vec2 uv,float n) {
  vec2 a=uv*n;
  vec2 i=floor(a),f=fract(a);
  f=f*f*(3.-2.*f);
  vec2 x=mod(i.x+vec2(0.,1.),n);
  return mix(mix(hash(vec2(x.x,i.y)),hash(vec2(x.y,i.y)),f.x),
             mix(hash(vec2(x.x,i.y+1.)),hash(vec2(x.y,i.y+1.)),f.x),f.y);
}
`
export const temperatureInversion = `
 if(storm>.54) {
   float mist=smoothstep(.86,1.,storm);
   float damp=smoothstep(.54,.83,storm);
   float target=R-length(vec2(p.x,R-eye.y-p.y));
   float midpoint=eye.y+.5*p.y-p.x*p.x/(7.8*R);
   float lift=1.-smoothstep(189.,869.,midpoint);
   float base=1.-smoothstep(116.,672.,eye.y);
   float fall=1.-smoothstep(116.,762.,target);
   float apron=.186*base+.587*lift+.227*fall;
   float spray=(.316+.684*apron)*damp;
   float density=.000251*spray;
   float high=smoothstep(177.,801.,eye.y);
   float reach=1.-smoothstep(1463.,4960.,eye.y);
   if((mist>.02||high>.001)&&d>34.){
     // Intersect the sightline with a thin, curved layer of suspended
     // droplets. Match the radius on both sides of the meridian seam.
     float r=R-eye.y;
     float radius=R-min(210.,eye.y-.51);
     float direct=r*dir.y;
     float xy=max(.000009,dot(dir.xy,dir.xy));
     float dest=(direct+sqrt(max(.0,direct*direct+xy*(radius-r)*(radius+r))))/xy;
     float run=mix(d*.69,min(d,dest),high);
     vec2 hold=vec2(R*atan(dir.x*run,r-dir.y*run),dir.z*run);
     vec2 uv=(eye.xz+hold+clock*vec2(.867,.462))/C;
     float bank=bankNoise(uv,119.);
     float broad=bankNoise(uv,37.);
     vec2 vapour=uv+(vec2(bank,broad)-.5)*.00182;
     float cloud=bankNoise(vapour,271.);
     float moisture=.238*broad+.407*bank+.219*cloud;
     float hot=high*smoothstep(63.,220.,d)*(1.-.938*smoothstep(4200.,15800.,run));
     if(hot>.0){
       #ifdef ECONOMY
       float cap=cloud,wisps=.5;
       #else
       float cap=bankNoise(vapour+vec2(.17,.43)*.00041,883.);
       float wisps=bankNoise(vapour+vec2(.36,.17)*.00015,1861.);
       #endif
       moisture+=.092*cap+.044*wisps;
       float silver=smoothstep(.294,.741,moisture);
       float billow=.793+.298*silver+.117*(cloud-.416)+.116*(cap-.47)+.072*(wisps-.51);
       haze*=mix(1.,billow,hot*mix(.318,.98,mist));
       haze+=vec3(.017,.021,.027)*hot*mist*silver*(1.-day);
     }
     float drift=mix(.194,1.52,smoothstep(.211,.682,moisture));
     density+=mist*.00357*apron*mix(1.,drift,smoothstep(34.,158.,d));
     a*=mix(1.,.487+.396*drift,hot*mist);
   }else density+=mist*.00357*apron;
   a+=d*density*reach;
 }
`

// Lamps sit above each eighth segment of the bridge rail. Their diffuse
// pools remain on the deck while the terrain shader takes over at range.
export const bridgeLamp = `
vec3 guideLights(vec2 p,vec2 r){
   float along=abs(r.x)<abs(r.y)?p.y:p.x;
   float edge=min(abs(r.x),abs(r.y));
   vec2 v=vec2(edge-4.84,mod(along+32.,64.)-32.);
   float pool=exp(-dot(v*vec2(1.36,.87),v*vec2(1.36,.87))*.156);
   return vec3(.413,.271,.135)*pool*(1.-smoothstep(.08,.89,day));
}
`

// At cruise altitude the physical lamps are smaller than a pixel.
// Integrate a dim representation of the road lights over a larger patch
// and fade its peak. The time of day, road alignment and bridge interval
// match nearby geometry. Pool and marker share the same atmospheric loss.
export const distantTraffic = `
// The alpha survey is a six-bit square-root encoding of local flux.
// At street level, individual 3D windows and puddles carry the light.
// At a distance, preserve the main sources and their diffuse glow.
vec3 windowLight(vec2 p,vec2 r,vec2 waypoint,float h,float d){
  float fade=smoothstep(332.,1625.,d)*(1.-smoothstep(.041,.829,day));
  if(fade<=0.)return vec3(.0);
  float e=textureLod(height,p/vec2(C,100000.)+.5+.5/2048.,.0).a;
  if(e<.002)return vec3(.0);
  float flux=6.385*e*e;
  float far=smoothstep(2800.,25500.,d);
  vec2 area=p*vec2(5379./C,1./17.521);
  vec2 lot=floor(area);
  float k=hash(lot);
  float seed=hash(lot+32.49);
  vec2 delta=fract(area)-(.23+.54*vec2(k,seed));
  float scatter=dot(delta,delta);
  float points=exp(-scatter*mix(35.,13.,far))*(.28+2.1*k);
  float urban=smoothstep(.13,.56,e);
  float peak=flux/(.418+1.85*flux);
  float glow=(.152+.104*far+.081*urban)*peak+.076*e;
  float direct=(.622*points+.088*k*k+.162*seed*seed)*peak;
  // Emission from actual streets and facades is more concentrated
  // than the scattered light over surrounding fields and open water.
  float road=1.-smoothstep(14.,35.9,min(abs(waypoint.x),abs(waypoint.y)));
  float core=1.-smoothstep(185.,418.,max(abs(r.x),abs(r.y)));
  float scatterRange=smoothstep(2040.,7925.,d);
  float sources=max(road*.65,max(core*urban,smoothstep(.39,.643,e)));
  direct*=mix(sources,.694+.306*sources,scatterRange);
  direct*=mix(.25+.75*scatterRange,1.,smoothstep(.0,1.,h));
  glow*=mix(.57+.43*sources,1.,scatterRange);
  float strength=mix(1.,1.68,far)*fade;
  vec2 district=floor((p-r)/vec2(X,Z)+.5);
  float hue=hash(vec2(mod(district.x,64.),district.y));
  vec3 ambience=mix(vec3(1.,.421,.153),vec3(.794,.697,.56),hue);
  vec3 tint=mix(vec3(1.,.641,.242),vec3(.659,.841,1.),smoothstep(.532,.919,seed+.109*hue));
  vec3 light=ambience*glow+tint*direct;
  if(urban>.001&&h>1.&&max(abs(r.x),abs(r.y))<464.&&siteAt((district+.5)/64.+.5).r>.5){
    vec2 road=abs(r);
    float edge=min(road.x,road.y);
    float radius=max(road.x,road.y);
    float width=clamp(d*.00063,3.59,15.);
    float avenue=exp(-.71*edge*edge/(width*width+8.5));
    vec2 side=abs(mod(r,vec2(64.,56.))-vec2(32.,28.));
    float street=min(side.x,side.y);
    float lanes=exp(-street*street/(width*width*.47+7.));
    float blocks=exp(-dot(side,side)/(width*width+29.));
    // Milder illuminance between the arterial crossings. A tall
    // district should have a characteristic colour at night without
    // becoming one large uniformly white rectangle in the distance.
    float variation=.533+.694*noise(p*.0067)+.291*noise(p*.0023);
    float centre=urban*(1.-smoothstep(239.,448.,radius))*variation;
    float power=(.598*avenue+.191*lanes+.376*blocks)*(.628+.513*k);
    float temp=hue*.694+.532*(noise(p*.00291)-.211);
    vec3 sodium=mix(vec3(1.,.558,.182),vec3(.777,.854,1.),smoothstep(.337,.926,temp));
    light+=sodium*centre*power*mix(1.,.629,far);
  }
  // Aid to navigation. The bridges are lined with much smaller
  // marker lamps than the floodlit viaducts and city streets.
  light*=mix(.608,1.,smoothstep(-.34,2.47,h));
  return strength*light;
}
vec3 nightRoutes(vec2 p,vec2 districtChart,vec2 r,float h,float d){
  if(day>.91||d<121.)return vec3(0.);
  vec3 settled=windowLight(p,districtChart,r,h,d);
  if(d>27400.)return settled;
  float edge=min(abs(r.x),abs(r.y));
  float width=clamp(d*.000937,1.03,19.);
  if(edge>=min(36.,width*2.71+15.))return settled;
  float along=abs(r.x)<abs(r.y)?p.y:p.x;
  float across=abs(r.x)<abs(r.y)?r.x:r.y;
  float level=(1.-smoothstep(.04,.91,day))*(1.-smoothstep(10210.,27400.,d));
  float face=max(abs(r.x),abs(r.y));
  vec3 result=vec3(0.);
  float bridge=1.-smoothstep(1.91,5.,h);
  if(bridge>.001&&face>8.){
    vec2 delta=vec2(abs(edge-4.89),mod(along+32.,64.)-32.);
    float energy=exp(-dot(delta,delta)/(.716*width*width));
    float halo=exp(-dot(delta,delta)/((width+4.)*(width+4.)));
    float intensity=(energy*.742+.183*halo)*min(1.,3.62/(width+.058));
    result+=vec3(1.,.691,.37)*intensity*bridge*smoothstep(121.,354.,d);
  }
  if(d>401.&&edge<width*1.81+7.){
    float side=sign(across);
    float c=abs(r.x)<abs(r.y)?side:-side;
    float cycle=along+c*clock*15.67;
    float seed=hash(floor(vec2(cycle/188.,(abs(r.x)<abs(r.y)?p.x-r.x-laneShift(p.y):p.y-r.y)*.047+c+.13)));
    if(seed<.332){
      vec2 delta=vec2(edge-2.17,mod(cycle,188.)-36.-seed*326.);
      float point=exp(-dot(delta,delta)/(.812*width*width));
      float aura=exp(-dot(delta,delta)/((width+4.)*(width+4.)));
      float strength=(.61*point+.104*aura)*min(1.,4.1/width)*smoothstep(401.,876.,d);
      vec3 tint=mix(vec3(1.,.243,.071),vec3(1.,.902,.681),smoothstep(-7.,7.,c*(abs(r.x)<abs(r.y)?vPos.z:vPos.x)));
      result+=tint*strength;
    }
  }
  return level*result*(1.-smoothstep(26.,36.,edge))+settled;
}
`
