// Meridian uses two nested cylindrical shells, so a line of sight can pass
// through the weather twice. Keep density and gradients in the same rotating
// frame for the observer, the light rays and the projected cloud shadows.
export const moisture = `
float heightOf(vec3 q){return (R-length(q.xy)-floorHeight)/thickness;}
vec3 parcel(vec3 q){return textureLod(cloudNoise,q,.0).rgb;}
float shape(vec3 q,float h,float weather,bool coarse){
 if(h<=0.||h>=1.)return 0.;
 vec3 zone=parcel(q*vec3(.000035,.000035,.000039));
 vec3 mid=parcel(q*.000126+.348);
 // Banks collect in broad valleys of humidity. Their common condensation
 // level is nearly flat while the top is free to grow into sunlit towers.
 float base=clamp(.094+.079*(zone.r-.5)+.044*(mid.b-.5)+.027*weather,.017,.178);
 if(weather>.001){
   float relief=parcel(q*.000286+vec3(.142,.613,.091)).b;
   base+=weather*smoothstep(.001,.257,weather)*(.277*(.64-zone.g)+.212*(.514-mid.b)+.177*(.579-relief));
   base=clamp(base,.007,.394);
 }
 float energy=smoothstep(.273,.807,.61*zone.g+.39*mid.b);
 float top=min(.998,.554+.448*energy+.166*weather);
 float shoulder=smoothstep(base,base+.083,h)*(1.-smoothstep(.286,top,h));
 float coverage=.428*zone.r+.452*mid.r+.120*mid.g+.106*(zone.b-.5);
 float amount=coverage-.578+.161*weather-.412*(1.-shoulder);
 if(amount<-.197)return .0;
 vec3 drift=vec3(.13,.35,.001*clock);
 vec3 curl=parcel(q*.000423+drift);
 // Recesses below and cauliflower lobes above. The larger cells warp the
 // next octave so each cap has its own crest and wisps at the edges.
 float rise=smoothstep(.14,.48,h);
 float large=mix(.65*curl.r+.35*curl.b,.32*curl.r+.68*curl.g,rise);
 amount+=.227*(large-.5);
 if(amount<-.111)return .0;
 if(!coarse){
   vec3 folded=(curl.bgr-.5)*vec3(.059,.061,.074);
   vec3 small=parcel(q*.00137+folded+vec3(.311,.0,.812));
   amount+=.112*(mix(1.-small.g,small.g,rise)-.5)+.067*(small.r-.516);
   if(strata>.812&&amount<.104){
     vec3 wisps=parcel(q*.0034+.095*(small.bgr-.5));
     amount+=.044*(wisps.b-.48)+.038*(wisps.g-.54);
   }
 }
 float bank=clamp(amount*5.12+.211,.0,1.);
 return shoulder*bank*bank*(2.04-bank);
}
// A narrow unscattered lobe and a broad multiple-scattering lobe. The
// light path lengths grow exponentially to include the next cloud bank
// without paying for a full second march for every view sample.
float sunPath(vec3 p,vec3 l,float w){
 vec3 a=p+l*76.,b=p+l*243.,c=p+l*643.;
 float tau=shape(a,heightOf(a),w,true)*1.219;
 tau+=shape(b,heightOf(b),w,true)*1.942;
 tau+=shape(c,heightOf(c),w,true)*2.384;
 return .771*exp(-tau)+.229*exp(-.214*tau);
}
`
export const diffusion = `
 // Work in incident radiance, then return the perceptual signal used by
 // the glass, surface and aerial perspective shaders. A shaded underside
 // gets a blue sky term and a weak bounce from the fields below.
 vec3 incident=mix(vec3(1.06,1.026,.961),vec3(1.315,.659,.332),gold*gold);
 vec3 skyReturn=vec3(.385,.501,.684)*(.65+.42*sun.y);
 vec3 groundReturn=vec3(.088,.079,.066)*(.72+.28*sun.y);
 vec3 rainTint=mix(vec3(1.),vec3(.79,.858,.975),weather*.619);
 float forwardScatter=.14+.68*scatter;
 float low=1.-smoothstep(.1,.54,sun.y);
 float strike=1.018-.431*weather+.08*low;
 for(int i=0;i<56;i++){
   if(i>=count||cloud.a>.9895)break;
   float sub=fract(jitter+float(i)*.61803399);
   float dist=start+(float(i)+.306+.388*sub)*dt;
   vec3 q=o+dir*dist;
   float h=heightOf(q);
   float rho=shape(q,h,weather,false);
   if(rho<.0017)continue;
   float depth=rho*dt*.00609;
   float a=(1.-exp(-depth))*(1.-smoothstep(23400.,extent,dist));
   float transmittance=sunPath(q,light,weather);
   float elevation=smoothstep(.01,.801,h);
   float powder=1.-exp(-4.1*rho);
   float rim=transmittance*(1.-.916*rho)*(.503+.627*powder);
   float fill=(.098+.59*elevation)*(1.-.34*rho);
   float direct=(.726+.36*powder)*transmittance+.079*sqrt(transmittance);
   float haze=smoothstep(3500.,12500.,dist);
   direct*=1.+.188*powder*(1.-haze);
   vec3 indirect=skyReturn*fill+groundReturn*(1.-.68*elevation);
   vec3 linearLight=indirect+incident*(strike*direct+forwardScatter*rim);
   vec3 color=sqrt(max(vec3(.0),linearLight));
   color*=1.-weather*.31;
   color*=rainTint;
   color=mix(vec3(.048,.071,.142)*(.76+.39*elevation+.287*transmittance),color,day);
`
// Wind shears falling precipitation away from the line directly below
// the parent cloud. March the cool, coarse veil, leaving wet lenses and
// individual near drops to the foreground weather pass.
export const curtains = `
vec4 rainBanks(vec3 o,vec3 d,float end,float phase,float jitter,float cover) {
 if(cover<.281||end<113.||strata<.791||eye.y>1650.)return vec4(0.);
 float path=min(4970.,end),sum=0.,scattering=0.;
 vec2 side=normalize(vec2(-o.y,o.x));
 vec2 down=o.xy/length(o.xy);
 // The upper wind runs along the lake. Fine fast eddies break up the
 // otherwise uniform base of the rain cell on its leeward side.
 for(int i=0;i<11;i++){
  float s=(float(i)+fract(jitter+.618034*float(i)))*.09090909;
  vec3 p=o+d*(path*s);
  float h=R-length(p.xy);
  if(h>1250.&&dot(p.xy,d.xy)<0.)break;
  float fall=1030.-h;
  vec3 upper=p-vec3(fall*(down+side*.327),.189*fall);
  vec3 eddy=parcel(upper*.000116+.348);
  float low=1.-smoothstep(630.,1130.,h);
  vec3 gust=upper*.000417+vec3(eddy.gb*.048,clock*.00021);
  vec3 streak=parcel(gust);
  vec3 cloud=parcel(upper*vec3(.000035,.000035,.000039));
  float source=.452*cloud.r+.417*eddy.r+.131*eddy.g;
  float rho=smoothstep(.376,.707,source+.364*(streak.r-.5));
  float tail=smoothstep(80.,406.,path*s)*low;
  float plume=tail*(.123+rho*rho)*(.713+.571*streak.b);
  sum+=plume;
  scattering+=plume*(.64+.61*cloud.g+.211*streak.g);
 }
 float width=smoothstep(.288,.99,cover);
 float alpha=1.-exp(-.000051*sum*path*width);
 vec3 lit=mix(vec3(.036,.056,.094),vec3(.383,.458,.539),day);
 lit*=scattering/max(.01,sum);
 lit+=vec3(.283,.261,.247)*pow(phase,8.)*day;
 return vec4(lit*alpha,alpha);
}
`
