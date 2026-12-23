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
 float energy=smoothstep(.262,.813,.619*zone.g+.381*mid.b);
 float seed=(zone.b-.5)*.196+(mid.g-.503)*.246;
 float base=clamp(.138-.087*(zone.r-.5)+seed+.084*weather,.018,.363);
 if(weather>.001){
   float relief=parcel(q*.000286+vec3(.142,.613,.091)).b;
   base+=weather*smoothstep(.001,.257,weather)*(.277*(.64-zone.g)+.212*(.514-mid.b)+.177*(.579-relief));
   base=clamp(base,.007,.394);
 }
 float top=min(.998,.521+.478*energy+.161*weather);
 float coverage=.428*zone.r+.452*mid.r+.120*mid.g+.106*(zone.b-.5);
 float amount=coverage-.573+.166*weather;
 float convection=smoothstep(.207,.811,mid.r+.166*(zone.g-.414));
 if(amount<-.192||h<base-.098||h>top+.071)return .0;
 // A plume leans further with height. Broad cells from the moisture
 // field disturb its upper surface, avoiding a straight noise column.
 vec3 plume=q*.000356+vec3(.13,.35,.001*clock);
 plume+=vec3(.041,.026,.049)*h*h+.051*(mid.bgr-.5);
 vec4 curl=textureLod(cloudNoise,plume,.0);
 float humid=.522*curl.r+.318*curl.g+.16*curl.b;
 float floorBump=.109*(curl.g-.5)+.039*(curl.a-.649);
 float height=h+floorBump;
 float shoulder=smoothstep(base-.034,base+.073,height)*(1.-smoothstep(.277,top,height));
 float past=smoothstep(.138,.477,height);
 float crest=.64*humid+.36*curl.g;
 float lift=mix(.72*curl.r+.28*curl.b,crest,past);
 amount+=.218*(lift-.5)+.153*(curl.a-.61);
 amount-=.461*(1.-shoulder);
 // Shallow cumulus has a dark coherent underside. Convection opens
 // the sides of a more developed tower to light.
 amount+=.041*shoulder*(convection*2.14-.591);
 if(amount<-.129)return .0;
 if(!coarse){
   vec3 folded=(curl.bgr-.5)*vec3(.059,.061,.074);
   vec4 small=textureLod(cloudNoise,q*.00118+folded+vec3(.311,.0,.812),.0);
   float body=mix(.615*(1.-small.g)+.385*small.r,small.g,past);
   amount+=.068*(body-.5)+.077*(small.a-.685);
   if(strata>.791&&amount<.119){
     vec4 veil=textureLod(cloudNoise,q*.0031+.089*(small.bgr-.5),.0);
     amount+=.04*(veil.b-.539)+.031*(veil.a-.661);
   }
 }
 float bank=clamp(amount*5.41+.213,.0,1.);
 return shoulder*bank*bank*(2.08-bank);
}
// A narrow unscattered lobe and a broad multiple-scattering lobe. The
// light path lengths grow exponentially to include the next cloud bank
// without paying for a full second march for every view sample.
vec2 sunPath(vec3 p,vec3 l,float w){
 vec3 a=p+l*67.,b=p+l*226.,c=p+l*613.;
 float nearVapour=shape(a,heightOf(a),w,true);
 float rim=shape(b,heightOf(b),w,true),cap=shape(c,heightOf(c),w,true);
 float tau=1.232*nearVapour+1.883*rim+2.619*cap;
 return vec2(exp(-1.418*tau),exp(-.311*tau));
}
`
export const diffusion = `
 // Work in incident radiance, then return the perceptual signal used by
 // the glass, surface and aerial perspective shaders. A shaded underside
 // gets a blue sky term and a weak bounce from the fields below.
 vec3 incident=mix(vec3(1.06,1.026,.961),vec3(1.315,.659,.332),gold*gold);
 vec3 skyReturn=vec3(.321,.479,.722)*(.669+.353*sun.y);
 vec3 groundReturn=vec3(.068,.066,.064)*(.72+.28*sun.y);
 vec3 rainTint=mix(vec3(1.),vec3(.79,.858,.975),weather*.619);
 float forwardScatter=.14+.68*scatter;
 float low=1.-smoothstep(.1,.54,sun.y);
 float strike=1.018-.431*weather+.08*low;
 for(int i=0;i<56;i++){
   if(i>=count||cloud.a>.9895)break;
   // Warp u into u + k(u²-u). Integrate the exact finite width (also
   // for the final partial slab), using one phase for the entire ray.
   float sampleWidth=min(1.,steps-float(i));
   float x=float(i)/steps,y=min(1.,(float(i)+1.)/steps);
   float span=sampleWidth*(1.+concentration*(x+y-1.));
   float dist=start+(float(i)*(1.-concentration*(1.-x))+span*jitter)*dt;
   vec3 q=o+dir*dist;
   float h=heightOf(q);
   float rho=shape(q,h,weather,false);
   if(rho<.0017)continue;
   float depth=rho*dt*(.00679*span);
   float a=(1.-exp(-depth))*(1.-smoothstep(23400.,extent,dist));
   vec2 transport=sunPath(q,light,weather);
   float depthFade=smoothstep(2730.,12500.,dist);
   float transmittance=.789*transport.x+.211*transport.y;
   float elevation=smoothstep(.013,.731,h);
   float powder=1.-exp(-4.313*rho);
   float clear=1.-smoothstep(.013,.934,rho);
   float rim=transport.x*clear*(.62+.641*powder);
   // The body of a cloud sees light from the whole upper hemisphere.
   // Keep a cool skylight in warm late light. Let the soft return of
   // the nearby bank fall away before the line of bright forward rays.
   float fill=(.083+.456*elevation)*(1.-.413*rho);
   fill+=.102*transport.y*(.386+.614*elevation);
   float first=transport.x*(.672+.462*powder);
   float second=transport.y*(.206+.029*clear);
   float direct=(first+second)*(1.+.102*powder*(1.-depthFade));
   vec3 indirect=skyReturn*fill+groundReturn*(1.-.768*elevation);
   vec3 linearLight=indirect+incident*(strike*direct+forwardScatter*rim);
   vec3 color=sqrt(max(vec3(.0),linearLight));
   color*=1.-weather*.243;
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
