// Light enters through a rippled air / water boundary. Work in metres
// relative to the mask so a single set of equations covers every basin.
export const lakeCommon = `
uniform vec3 eye,sun,offset,keyRay,aim;
uniform float day,gold,storm,clock,lamp;
uniform bool casting,fast;
varying vec3 point;
varying vec3 N;
varying vec2 st;
varying vec4 mark;
vec3 depthFrame(vec3 v){
  vec2 intercept=v.xz-v.y*(keyRay.xz/keyRay.y);
  return vec3(intercept/24.,-v.y/80.);
}
`

export const lakeVertex =
  lakeCommon +
  `
void send(vec3 q,vec3 n){
  point=q;
  N=n;
  if(casting){
    gl_Position=vec4(depthFrame(q),1.);
  }else{
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
  }
}
`
export const lakeWater =
  lakeCommon +
  `
uniform sampler2D ripples;
const float eta=1.333;
float shadeStrength(){
  return (.091+1.062*day)*(1.-.425*storm);
}
float beam(vec3 dir){
  float cone=dot(dir,aim);
  return lamp*(.47*smoothstep(.757,.988,cone)+.53*smoothstep(.915,.982,cone));
}
vec2 through(vec3 p){
  return p.xz-p.y*keyRay.xz/keyRay.y;
}
float focus(vec2 p,float k){
  vec2 warp=texture2D(ripples,p*.058+vec2(.016,-.011)*clock).rg-.5;
  float a=texture2D(ripples,p*.157+vec2(.034,-.009)*clock+warp*.079).b;
  float b=texture2D(ripples,mat2(-.07,.181,-.181,-.07)*p+vec2(.021,.014)*clock+warp*.12).b;
  return mix(a*b*2.17+.31*a+.24*b,a,k);
}
vec3 clarity(float d){
  vec3 spectral=vec3(.095,.051,.042);
  return exp(-d*spectral)*(1.-smoothstep(28.,54.,d));
}
vec3 abyss(vec3 r,float d){
  float brightness=shadeStrength();
  float up=.5+.5*r.y;
  float angle=max(.0,dot(r,keyRay));
  float depth=eye.y+r.y*min(13.,.369*d);
  vec3 distant=mix(vec3(.041,.167,.223),vec3(.037,.448,.528),up);
  distant+=vec3(.092,.241,.244)*(up*up*up+.551*pow(angle,13.));
  distant*=brightness*exp(min(0.,depth+.36)*vec3(.026,.032,.026));
  distant+=vec3(.004,.015,.024);
  // Integrated scattering in the lamp cone.
  distant+=vec3(.054,.122,.146)*beam(r)*(1.-exp(-d*.369));
  return distant;
}
vec3 scatter(vec3 c,vec3 r,float d){
  vec3 farWater=abyss(r,d);
  vec3 transmittance=clarity(d);
  vec3 tinted=c*transmittance+farWater*(1.-transmittance);
  float light=dot(keyRay,r);
  float air=day*(1.-storm)*exp(.046*eye.y);
  if(air>.014&&!fast){
    // Integrate shafts back through the same refracted pattern that
    // illuminates the bottom. The sample kernel widens with distance.
    vec2 e=through(eye);
    vec2 along=through(r);
    float mark=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    float range=min(21.,d);
    vec2 lane=e*.117+vec2(.034,-.009)*clock;
    float glow=.0;
    for(int i=0;i<9;i++){
      float t=(float(i)+mark*.124+.438)/9.;
      float dist=t*t*range;
      float k=textureLod(ripples,lane+.117*along*dist,1.74+2.16*t).b;
      glow+=k*(1.57-.819*t);
    }
    tinted+=vec3(.117,.207,.212)*((glow-2.576)*.173+.042)*range*.093*air*(1.+2.44*pow(max(0.,light),5.));
  }
  return tinted;
}
void emitWater(vec3 c){
  gl_FragColor=vec4(c,1.);
  gl_FragDepth=log2(1.+1./gl_FragCoord.w)*.0581575;
}
`
export const lakeSurface =
  lakeWater +
  `
uniform sampler2D shade;
float visibleLight(vec3 p){
  if(fast)return 1.;
  vec3 q=depthFrame(p)*.5+.5;
  float fade=smoothstep(.37,.492,max(abs(q.x-.5),abs(q.y-.5)));
  if(fade>=1.)return 1.;
  vec3 plane=cross(dFdx(q),dFdy(q));
  vec2 slope=abs(plane.z)>1.e-13?clamp(-plane.xy/plane.z,vec2(-1.1),vec2(1.1)):vec2(0.);
  vec2 w=vec2(textureSize(shade,0));
  vec2 delta=.5-fract(q.xy*w);
  float average=.0;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 at=(delta+vec2(i,j))/w;
    float z=texture2D(shade,q.xy+at).r;
    average+=step(q.z+dot(slope,at)-.000158,z);
  }
  return mix(average*.1111111,1.,fade);
}
void submerged(vec3 body,vec3 normal,float shine,float translucence,vec3 glow){
  vec3 world=point+eye;
  if(world.y>.0)discard;
  float height=min(0.,world.y);
  float d=max(.008,length(point));
  vec3 r=point/d,n=normalize(normal);
  float sky=shadeStrength();
  float diffuse=dot(keyRay,n);
  float direct=max(.0,diffuse)+translucence*max(.0,-diffuse);
  float shadow=mix(1.,visibleLight(point),1.-storm*.56);
  float pattern=focus(through(world),.389);
  float ripple=.593+pattern*1.923;
  float key=shadow*mix(1.,ripple,day*(1.-storm)*exp(height*.042));
  vec3 spectrum=mix(vec3(1.),vec3(.69,.958,1.),smoothstep(.0,16.,-height));
  vec3 exposure=exp(height*vec3(.049,.027,.022))*sky*spectrum;
  vec3 ambient=(.41+.087*n.y)*vec3(.75,.993,1.02);
  vec3 c=body*exposure*(ambient+key*direct*.894*vec3(1.12,1.036,.862));
  float halfangle=dot(n,normalize(keyRay-r));
  float flash=pow(clamp(halfangle,0.,1.),62.)*shine;
  c+=vec3(.964,1.,.896)*flash*key*exposure;
  float spotlight=beam(r)/(1.+.017*d*d);
  c+=spotlight*vec3(1.,.966,.85)*(body*(.25+1.02*max(.0,dot(n,-r)))+shine*.146);
  c+=body*vec3(.015,.038,.042)+glow;
  emitWater(scatter(c,r,d));
}
`

// Snell's window includes the opposite shore of the cylinder, projected
// using the same curved coordinates as the land survey above water.
export const openVertex =
  lakeCommon +
  `
void main(){
  gl_Position=vec4(position.xy,.99999,1.);
  point=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
}
`
export const openWater =
  lakeWater +
  `
uniform sampler2D biomes;
float ceiling(vec2 p){
  float b=p.y+25180.;
  float shift=57.*sin(b*.0027)+16.*sin(b*.009)+7.*sin(b*.017);
  vec2 pitch=vec2(1472.62156,1562.5);
  vec2 u=abs(mod(p-vec2(shift,.0)+pitch*.5,pitch)-pitch*.5);
  float bridge=1.-smoothstep(5.7,6.42,min(u.x,u.y));
  vec2 a=abs(p-vec2(100.,-25826.));
  vec2 d=abs(p-vec2(-21366.,29722.));
  float deck=max(step(max(a.x/2.52,a.y/29.),1.),step(max(d.y/2.52,d.x/29.),1.));
  return max(bridge,deck);
}
vec3 interior(vec3 ray){
  float along=max(.016,dot(ray.xy,ray.xy));
  float distance=30000.*max(.0,ray.y)/along;
  float axial=eye.z+ray.z*distance;
  vec2 loc=vec2(eye.x+15000.*atan(ray.x*distance,15000.-ray.y*distance),axial);
  vec3 land=textureLod(biomes,.5+vec2(loc.x/94247.78,-loc.y/100000.),1.58).rgb;
  vec3 air=mix(vec3(.819,.896,.95),vec3(.334,.671,.879),smoothstep(.04,.61,ray.y));
  float structure=(1.-smoothstep(49500.,50000.,abs(axial)))*smoothstep(.03,.15,ray.y);
  air=mix(air,land*vec3(1.04,1.27,1.09),structure*(1.-storm)*exp(-.000031*distance)*.88);
  float spine=1.-smoothstep(.026,.034,abs(ray.x)/sqrt(along));
  air+=spine*vec3(.584,.537,.418)*structure;
  air=mix(air,vec3(.57,.661,.737),storm*.75);
  air=mix(vec3(.032,.088,.13)+air*.07,air,day);
  float h=max(.0,dot(ray,sun));
  vec3 glow=vec3(1.13,1.01,.788)+gold*vec3(.27,-.05,-.276);
  return air+glow*(.413*pow(h,8.)+.82*pow(h,71.)+3.86*pow(h,905.))*day*(1.-storm);
}
void main(){
  vec3 r=normalize(point);
  float d= r.y>.0001 ? min(-eye.y/r.y,83.) : 83.;
  vec3 base=vec3(0.);
  if(d<55.){
    vec2 p=eye.xz+d*r.xz;
    float t=clock;
    vec2 slope=texture2D(ripples,p*.062+vec2(.016,-.019)*t).rg-.5;
    slope+=.61*(texture2D(ripples,mat2(.083,.142,.142,-.083)*p+t*vec2(-.013,.023)).rg-.5);
    slope+=.214*(texture2D(ripples,p*.54+t*vec2(.126,.117)).rg-.5);
    vec3 n=normalize(vec3(slope.x*(.34+.38*storm),-1.,slope.y*(.25+.23*storm)));
    vec3 through=refract(r,n,eta);
    vec3 bounce=reflect(r,n);
    float h=max(.0,dot(r,keyRay));
    vec3 reflected=mix(vec3(.049,.153,.144),vec3(.061,.369,.423),.47+.42*bounce.y+slope.y)*shadeStrength();
    reflected+=vec3(.079,.112,.106)*pow(h,12.)*day;
    float refractance=step(.5,dot(through,through));
    vec3 ray=refractance>.5?through:keyRay;
    float fresnel=.021+.979*pow(1.-max(.0,ray.y),4.5);
    float cover=ceiling(p+ray.xz*1.441/max(.181,ray.y));
    vec3 sky=mix(interior(ray),vec3(.034,.084,.097),cover);
    base=mix(reflected,sky*(vec3(.855,.971,1.)-storm*.048),refractance*(1.-fresnel));
  }
  gl_FragColor=vec4(scatter(base,r,d),1.);
  // The surface sits behind clipped geometry. Leave an unbroken far
  // plane so the contact-shadow pass sees no seam across open water.
  gl_FragDepth=1.;
}
`
