// The surface shaders use a perceptual, approximately square-root response.
// Keep their over-range values through the scene resolve. At the lens,
// work with energy for diffuse exchange, light diffusion and print response.
export const gatherLight = `
varying vec2 st;
uniform sampler2D colour,depthMap,solarDepth;
uniform vec2 texel,tanHalf;
uniform vec3 eye,sun;
uniform mat3 viewToWorld;
uniform mat4 sunProjection;
uniform mat3 fastFrame;
uniform vec4 fastOrigin;
uniform vec2 motionPhase;
uniform float day,storm,gold,occlusion,shafts,habitat,indirect,dust;
uniform bool reduced;
layout(location=1) out vec4 diffuseAndMist;
float linearZ(vec2 xy){
  return max(.013,decodeZ(texture2D(depthMap,xy).r));
}
vec3 point(vec2 xy){
  xy=(floor(xy/texel+.25)+.5)*texel;
  vec2 delta=compactDepth?motionPhase:vec2(.0);
  return vec3((2.*(xy-delta)-1.)*tanHalf,-1.)*linearZ(xy);
}
vec3 derivative(vec3 p,vec2 delta){
  vec3 up=point(st+delta)-p,down=p-point(st-delta);
  return abs(up.z)<abs(down.z)?up:down;
}
// Integrate visible distances in the same light volume that is used
// for ordinary shadows. The ray ends at the actual first surface.
float sunPath(vec3 p,float jitter){
 if(habitat<.5 || shafts<=.0 || day<.025 || eye.y>899.)return .0;
 float span=length(p);
 vec3 ray=viewToWorld*p/max(.01,span);
 float facing=max(.0,dot(ray,sun));
 float phase=.32+.46*facing+.82*pow(facing,7.)+1.3*pow(facing,37.);
 float low=1.-smoothstep(.057,.58,ray.y);
 float depth=min(span,mix(64.,21.,dust));
 float strength=mix(.00027+.00056*gold+.0006*storm,.0236,dust);
 strength*=day*(1.-.81*storm)*phase*shafts;
 strength*=mix(.68,1.,low);
 if(strength*depth<.00293)return .0;
 // In motion, reconstruct travel inside the cached fixed-geometry
 // light image. The cache moves less often than the observer.
 vec3 origin=compactDepth?fastOrigin.xyz:sunProjection[3].xyz*.5+.5;
 vec3 delta=compactDepth?fastFrame*ray:(mat3(sunProjection)*ray)*.5;
 if(compactDepth&&fastOrigin.w<.5)return .0;
 float travel=0.;
 int samples=compactDepth?7:reduced?9:18;
 float stepLength=depth/float(samples);
 vec3 q=origin+delta*(jitter*stepLength);
 for(int i=0;i<18;i++){
   if(i>=samples)break;
   float shadow=texture2D(solarDepth,q.xy).r;
   float visible=step(q.z-.000057,shadow);
   if(compactDepth){
     vec2 reach=abs(q.xy-.5);
     visible*=1.-smoothstep(.411,.479,max(reach.x,reach.y));
   }
   travel+=visible;
   q+=delta*stepLength;
 }
 float tau=strength*travel*stepLength;
 return min(.95,1.-exp(-tau));
}
// Bent hemisphere approximation. The depth discontinuity on the back
// of an object cannot occlude the front of it. Retain a short-range
// colour integral at the visible contacts for diffuse interreflection.
vec4 gather(vec3 p,float jitter){
  float d=-p.z;
  if(d>430. || occlusion<=0.)return vec4(.0,.0,.0,1.);
  vec3 basis=cross(derivative(p,vec2(texel.x,0.)),derivative(p,vec2(0.,texel.y)));
  vec3 n=basis*inversesqrt(max(1.e-17,dot(basis,basis)));
  float radius=clamp(d*.083,.52,5.8);
  float pixels=clamp(radius/(texel.y*2.*tanHalf.y*d),5.,49.);
  float angle=6.283185*jitter;
  vec2 dir=vec2(cos(angle),sin(angle));
  float total=0.;
  vec3 irradiance=vec3(0.);
  int samples=compactDepth?7:reduced?11:17;
  for(int i=0;i<17;i++){
    if(i>=samples)break;
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    float fi=(float(i)+.35)/float(samples);
    vec2 offset=dir*(1.49+pixels*fi*fi);
    vec2 dest=st+offset*texel;
    vec3 v=point(dest)-p;
    float r2=dot(v,v);
    float cosine=dot(n,v)*inversesqrt(r2+.00001);
    float range=1.-smoothstep(.06,1.,r2/(radius*radius*2.05));
    float amount=max(0.,cosine-.072)*range;
    total+=amount;
    if(amount>.032){
      vec3 other=clamp(textureLod(colour,dest,0.).rgb,0.,1.41);
      irradiance+=amount*other*other;
    }
  }
  float fade=1.-smoothstep(93.,428.,d);
  float lift=min(.64,total*((compactDepth?2.82:3.27)/float(samples)));
  vec3 reflected=sqrt(irradiance*(2./float(samples))*fade);
  return vec4(reflected*indirect,1.-lift*fade*occlusion);
}
vec3 bright(vec2 p){
  vec3 c=max(texture2D(colour,p).rgb,vec3(.0));
  float strength=max(c.r,max(c.g,c.b));
  float excess=smoothstep(mix(.44,.706,day),mix(.973,1.06,day),strength);
  return 1.-exp(-c*c*excess*mix(.65,.49,day));
}
void main(){
  vec3 p=point(st);
  float jitter=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
  vec4 gathered=gather(p,jitter);
  float path=sunPath(p,fract(jitter+.289));
  vec2 d=texel*.736;
  vec3 b=bright(st+d)+bright(st-d)+bright(st+vec2(-d.x,d.y))+bright(st+vec2(d.x,-d.y));
  gl_FragColor=vec4(b*.25,gathered.a);
  diffuseAndMist=vec4(gathered.rgb,sqrt(path));
}
`

const printStock = `
uniform sampler2D exchange;
uniform float printWeight,chromaticity,clarity;
uniform bool reduced;
// A smooth toe and shoulder in squared RGB. An overexposed lamp
// gradually loses saturation instead of clipping to a hard white disc.
vec3 positive(vec3 c){
  vec3 x=min(c*c,vec3(6.15));
  return sqrt((x*(3.761*x+.435))/(x*(3.792*x+.255)+1.));
}
vec3 stock(vec3 c,vec2 uv){
  c=max(c,vec3(.0));
  vec3 mid=positive(c);
  float density=dot(mid,vec3(.236,.673,.091));
  float shadow=1.-smoothstep(.12,.51,density);
  float highlight=smoothstep(.48,1.,density);
  vec3 tone=vec3(.0081,.0125,.0183)*shadow*mix(.61,1.,day);
  tone+=mid*vec3(.019,.002,-.024)*highlight;
  tone+=shadow*min(mid,vec3(.183))*vec3(.206,.196,.183)*(1.-day);
  tone+=mid*shadow*vec3(-.051,-.014,.029);
  // Preserve the hue of painted surfaces and soften intense reds.
  float sat=max(mid.r,max(mid.g,mid.b))-min(mid.r,min(mid.g,mid.b));
  float chroma=chromaticity-.11*smoothstep(.3,.78,sat);
  vec3 emulsion=mix(vec3(density),mid,chroma)+tone;
  vec2 q=uv*(1.-uv);
  float edge=1.-smoothstep(.0,.058,q.x*q.y);
  return mix(c,emulsion,printWeight*mix(.76,.985,day))*(1.-.078*edge);
}
`
export const printResponse =
  printStock +
  `
// Multi-scale, approximately energy-preserving lens diffusion. Sampling
// a mip pyramid keeps the angular size consistent between viewports.
vec3 halo(vec2 uv){
  float base=max(0.,log2(1./(texel.y*705.)));
  vec3 lightSum=textureLod(light,uv,base+.41).rgb*.244;
  lightSum+=textureLod(light,uv,base+1.37).rgb*.229;
  lightSum+=textureLod(light,uv,base+2.32).rgb*.193;
  lightSum+=textureLod(light,uv,base+3.31).rgb*.159;
  lightSum+=textureLod(light,uv,base+4.63).rgb*.111;
  lightSum+=textureLod(light,uv,base+5.67).rgb*.064;
  return lightSum;
}
vec3 microContrast(vec3 centre){
  vec3 x=texture2D(colour,st+vec2(texel.x,0.)).rgb+texture2D(colour,st-vec2(texel.x,0.)).rgb;
  vec3 y=texture2D(colour,st+vec2(0.,texel.y)).rgb+texture2D(colour,st-vec2(0.,texel.y)).rgb;
  vec3 residual=centre-(x+y)*.25;
  float energy=abs(dot(residual,vec3(.24,.65,.11)));
  float weight=1.-smoothstep(.044,.159,energy);
  return centre+residual*weight*clarity*mix(.62,1.,filterEdge);
}
`

// Three bilinear luma rings and a short bilateral gather. The exposure
// and pigment response stay identical while the camera moves.
export const travelResponse =
  printStock +
  `
uniform sampler2D light;
uniform float bloom;
uniform bool movingLens;
vec4 contactSample(vec2 p,vec2 d){
 return .25*(texture2D(exchange,p+d)+texture2D(exchange,p-d)+
              texture2D(exchange,p+d*vec2(1.,-1.))+texture2D(exchange,p+d*vec2(-1.,1.)));
}
vec3 shortHalo(vec2 p) {
  float base=max(.0,log2(1./(texel.y*705.)));
  return textureLod(light,p,base+.38).rgb*.45+
         textureLod(light,p,base+2.43).rgb*.342+
         textureLod(light,p,base+4.47).rgb*.208;
}
`
export const travelResolve = `
  vec4 centre=texture2D(exchange,src);
  vec4 transfer=mix(centre,contactSample(src,texel*1.79),.59);
  float contact=textureLod(light,src,.691).a;
  vec3 b=shortHalo(src);
`

export const indirectResolve = `
  vec2 d=texel*1.85;
  vec4 centre=texture2D(light,st);
  vec4 transfer=texture2D(exchange,st)*.36;
  float contact=.36*centre.a;
  for(int k=0;k<4;k++){
    vec2 q=st+vec2((k&1)==0?-d.x:d.x,(k&2)==0?-d.y:d.y);
    transfer+=texture2D(exchange,q)*.16;
    contact+=texture2D(light,q).a*.16;
  }
  vec3 b=halo(st);
`

export const opticalResolve = `
  c=max(c,vec3(0.));
  vec3 diffuse=transfer.rgb*transfer.rgb;
  vec3 incoming=clamp(c,vec3(.03),vec3(.60));
  c*=mix(vec3(.917,.951,1.),vec3(1.),contact)*contact;
  c=sqrt(c*c+incoming*diffuse*.156);
  float path=transfer.a*transfer.a;
  vec3 scatter=vec3(1.114,1.036,.917)-vec3(.0,.132,.233)*gold;
  // Scattered light is additive in radiance. The same optical depth
  // attenuates the surface behind the beam.
  c=sqrt(mix(c*c,scatter*scatter,path));
  vec3 bloomTint=mix(vec3(1.,.954,.839),vec3(1.,.995,.972),day);
  c=sqrt(c*c+b*bloomTint*mix(.367,.325,day)*bloom);
  c=lowLight(c);
  c+=c*max(vec3(.0),1.-c)*vec3(.09,.087,.063)*(1.-day);
`
