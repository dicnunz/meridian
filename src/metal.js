// The exterior is shaded in kilometres. A single fixed stellar direction
// lights the revolving pressure vessel and the stationary solar collectors.
export const orbitalCommon = `
uniform float clock;
uniform bool casting,fast;
uniform vec3 observer,bore;
uniform vec2 spin;
const float PI=3.14159265359;
const float tau=6.28318530718;
const vec3 star=vec3(-.326185,.720532,.611911);
vec3 shadowFrame(vec3 world){
  vec3 right=normalize(cross(star,vec3(0.,0.,1.)));
  vec3 up=normalize(cross(star,right));
  return vec3(dot(right,world)/38.,dot(up,world)/89.,-dot(star,world)/128.);
}
varying vec3 place,local;
varying vec2 st;
varying vec4 tint;
varying float distanceW;
`
export const metalVertex =
  orbitalCommon +
  `
  attribute vec4 coating;
  attribute vec2 bearing;
  vec3 swivel(vec3 p,vec2 a){
    return vec3(mat2(a.x,a.y,-a.y,a.x)*p.xy,p.z);
  }
  void main(){
    st=uv;
    tint=coating;
    local=swivel(position,bearing);
    place=swivel(local,spin);
    if(casting){
      gl_Position=vec4(shadowFrame(place),1.);
      distanceW=1.;
      return;
    }
    vec3 v=(place-observer)*316.;
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    distanceW=1.+gl_Position.w;
    gl_Position.z=.0;
  }
`
const metalDetails = `
  float rnd(vec2 p){
    vec3 v=fract(vec3(p.xyx)*.1031);
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float textureNoise(vec2 p){
    vec2 cell=floor(p),a=fract(p);a=a*a*(3.-2.*a);
    return mix(mix(rnd(cell),rnd(cell+vec2(1.,0.)),a.x),
      mix(rnd(cell+vec2(0.,1.)),rnd(cell+1.),a.x),a.y);
  }
  float band(float d,float w){
    float aa=max(.00015,.521*fwidth(d));
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
  float lattice(vec2 p,float width){
    vec2 f=abs(fract(p)-.5);
    return max(band(f.x,width),band(f.y,width))*(1.-smoothstep(.29,.78,max(fwidth(p.x),fwidth(p.y))));
  }
  float rectangle(vec2 p,vec2 halfWidth){
    vec2 r=abs(p)-halfWidth;
    float aa=max(.00001,.583*max(fwidth(r.x),fwidth(r.y)));
    return 1.-smoothstep(-aa,aa,max(r.x,r.y));
  }
  vec2 cylindrical(vec3 p){
    return vec2(atan(p.y,p.x)/tau+.5,p.z);
  }
  float shadeAmount(vec3 normal){
    if(fast)return 1.;
    vec3 q=shadowFrame(place)*.5+.5;
    vec3 dx=dFdx(q),dy=dFdy(q);
    vec3 face=cross(dx,dy);
    vec2 slope=clamp(-face.xy/(abs(face.z)<1.e-12?1.e-12:face.z),-2.,2.);
    vec2 unit=1./vec2(textureSize(occluder,0));
    vec2 bias=.5-fract(q.xy/unit);
    float cover=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 off=(bias+vec2(i,j))*unit;
      float z=texture2D(occluder,q.xy+off).r;
      float corrected=q.z+dot(slope,off);
      float w=i==0&&j==0?.28:.09;
      cover+=w*step(corrected-.000048,z);
    }
    return cover;
  }
  void lighting(vec3 n,vec3 body,vec3 glow,float polish,float occlusion){
    vec3 view=normalize(observer-place);
    vec3 l=normalize(star);
    vec3 spec=normalize(l+view);
    vec3 bounce=normalize(vec3(-.263,.286,-1.));
    vec3 radiant=pow(max(body,vec3(.0)),vec3(2.2));
    float k=max(.0,dot(n,l));
    float u=clamp(dot(n,view),.0,1.);
    float h=max(.0,dot(n,spec));
    float shine=pow(h,mix(26.,273.,polish));
    float fresnel=pow(1.-u,4.);
    float hard=shadeAmount(n)*smoothstep(-.03,.07,dot(n,l));
    float indirect=.011+.046*max(.0,dot(n,bounce));
    vec3 day=vec3(1.13,1.108,1.)*k*hard;
    vec3 sky=vec3(.68,.797,1.28)*indirect;
    vec3 c=radiant*(day*1.63+sky*1.443)*occlusion;
    c+=vec3(.973,.914,.862)*shine*hard*(.17+.944*polish+.411*fresnel);
    c+=vec3(.56,.716,.975)*fresnel*(.011+.131*polish)*occlusion;
    c+=pow(max(vec3(0.),glow),vec3(2.1));
    c=1.-exp(-c*1.384);
    c=pow(max(c,vec3(.0)),vec3(.4545));
    gl_FragColor=vec4(c,1.);
    gl_FragDepth=log2(max(.00001,distanceW))*.0581575;
  }
  void plating(vec2 uv,float k,inout vec3 c,inout vec3 glow,inout float polish,inout float occ){
    vec2 module=uv*vec2(1.038,1.447);
    vec2 detail=uv*vec2(8.3,11.574);
    vec2 fine=uv*vec2(36.,19.2);
    float shieldId=rnd(floor(module));
    float panel=mix(rnd(floor(detail)),.5,smoothstep(.39,1.07,max(fwidth(detail.x),fwidth(detail.y))));
    float haze=textureNoise(module*.51);
    vec2 q=fract(module)-.5;
    float distance=length(place-observer);
    float cover=1.-smoothstep(74.,181.,distance);
    c*=.827+.16*shieldId+.108*panel+.072*haze;
    c*=1.-lattice(module+.5,.011)*.614;
    float recess=rectangle(q,vec2(.412,.351))*step(.81,shieldId);
    c*=1.-recess*(.63-.32*panel);
    c*=1.-.49*lattice(detail+.5,.028)-cover*.22*lattice(fine+.5,.024);
    vec2 shadow=abs(fract(fine)-.5);
    float pins=rectangle(shadow-vec2(.38,.41),vec2(.029,.026));
    c+=.06*cover*(pins+textureNoise(uv*29.)-.61);
    c*=1.-.26*rectangle(q-vec2(.0,.432),vec2(.273,.013))*step(.37,shieldId);
    float row=rectangle(q-vec2(.028,-.377),vec2(.413,.031));
    c*=1.-.64*row;
    float lamps=mix(step(.28,rnd(floor(uv*vec2(41.,1.447)))),.349,smoothstep(.13,1.02,41.*fwidth(uv.x)));
    glow+=vec3(.783,.611,.349)*row*step(.57,shieldId)*lamps;
    polish=.219+.342*panel+.011*haze;
    occ*=.93+.068*haze-.13*recess;
  }
  void modules(vec2 uv,inout vec3 c,inout vec3 glow,inout float polish,inout float occ){
    vec2 detail=uv*vec2(3.766,5.289);
    vec2 pipe=fract(detail)-.5;
    float gap=max(fwidth(detail.x),fwidth(detail.y));
    float random=mix(rnd(floor(detail)),.48,smoothstep(.38,1.,gap));
    float line=lattice(detail+.5,.047);
    float pipeEnd=rectangle(pipe,vec2(.287,.281));
    float tube=band(pipe.x,.269)*step(.47,random);
    c*=.791+.388*random+.179*pipeEnd;
    c*=1.-.544*line;
    c=mix(c,tint.rgb*(.37+.91*sqrt(max(0.,1.-pipe.x*pipe.x*14.3))),tube*.65);
    float site=rectangle(pipe-vec2(.0,.217),vec2(.341,.068))*step(.86,random);
    glow+=site*mix(vec3(.57,.812,.924),vec3(.951,.508,.19),step(.945,random))*(1.-smoothstep(.141,.716,gap));
    float weld=lattice(uv*vec2(32.,89.),.04);
    c*=1.-.29*weld;
    polish=.47+.338*random;
    occ*=1.-.33*line;
  }
`

const hullSurface = `
  void shield(vec3 p,inout vec3 c,inout vec3 glow,inout float rough,inout float occ){
    vec2 u=cylindrical(p);
    float a=u.x;
    vec2 coord=vec2(a*95.92,p.z);
    vec2 bay=vec2(a*16.,(p.z+50.)*.12);
    vec2 q=fract(bay)-.5;
    vec2 id=floor(bay);
    float pattern=rnd(id+429.);
    float stripe=band(abs(q.y)-.428,.012);
    float amber=band(abs(q.y)-.394,.012);
    float panel=rectangle(q,vec2(.291,.423));
    float belt=rectangle(q,vec2(.364,.396));
    float duct=rectangle(q-vec2(.031,.0),vec2(.189,.31));
    c=mix(vec3(.371,.426,.46),c,.41*belt+.59*panel);
    c*=1.-.513*lattice(bay+.5,.057);
    c=mix(c,vec3(.819,.497,.231),amber*step(.41,pattern));
    c=mix(c,vec3(.159,.216,.261),stripe);
    float trench=band(abs(q.x)-.347,.026);
    c*=1.-.619*trench;
    float fan=band(abs(q.x)-.342,.0123)*step(.433,fract(p.z*18.));
    glow+=vec3(.764,.622,.298)*fan*step(.618,pattern);
    vec2 uv2=coord*vec2(1.24,.91);
    plating(uv2,1.,c,glow,rough,occ);
    occ*=.468+.532*smoothstep(.013,.214,.5-abs(q.x));
    // A pressure door, thermal louvres and the colour code for the nearest hub.
    if(pattern<.278){
      c=mix(c,vec3(.164,.231,.291)*(.721+.519*fract(p.z*8.31)),duct);
      c+=vec3(.317,.391,.448)*duct*lattice(coord*vec2(3.,14.),.05);
    }
    if(pattern>.768){
      float hatch=rectangle(q,vec2(.202,.164));
      float rim=rectangle(q,vec2(.221,.18))-hatch;
      c=mix(c,vec3(.783,.371,.156),rim);
      c=mix(c,vec3(.414,.424,.419)*(.773+.273*fract(63.42*q.x)),hatch);
    }
    if(abs(p.z)>39.1&&abs(p.z)<41.1){
       float line=band(abs(p.z)-40.277,.622);
       c=mix(c,c*vec3(1.18,.518,.258),line);
    }
    if(abs(p.z-12.51)<4.47){
      vec2 face=vec2(.5-(p.z-12.51)/6.28,.5+q.x*3.862);
      if(all(greaterThan(face,vec2(0.,0.)))&&all(lessThan(face,vec2(1.)))&&mod(id.x,4.)==0.){
        vec4 ink=texture2D(badge,face);
        c=mix(c,ink.rgb,ink.a*.953);
      }
    }
  }

  // Refraction through the two glazed end walls. Trace until hitting the
  // cylindrical farmland or the far aperture. Use exactly the surface map
  // used for long views from the ground and the orbital observation walk.
  vec3 aperture(vec3 p,vec3 ray,out vec3 glow){
    vec3 v=vec3(mat2(spin.x,-spin.y,spin.y,spin.x)*ray.xy,ray.z);
    float r=length(p.xy);
    float a=atan(p.y,p.x);
    float A=dot(v.xy,v.xy),B=dot(p.xy,v.xy);
    float h=B*B-A*(dot(p.xy,p.xy)-225.);
    float t=(-B+sqrt(max(.0,h)))/max(.000001,A);
    vec3 hit=p+max(.0,t)*v;
    vec2 coord=vec2(.75+atan(hit.y,hit.x)/tau,.5-hit.z/100.);
    vec3 terrain=texture2D(biomes,coord).rgb;
    vec3 cloud=texture2D(vapour,coord*3.23+clock*.00019).rgb;
    float cover=smoothstep(.508,.827,.661*cloud.x+.339*cloud.y);
    vec3 air=mix(terrain,vec3(.876,.892,.799),cover*.71);
    air=mix(air,vec3(.69,.779,.858),1.-exp(-.0363*t));
    float axisGlow=exp(-.226*r);
    vec3 panel=vec3(.179,.431,.567)*(.811+.379*textureNoise(vec2(a,1.)*13.));
    vec3 c=mix(panel,air,.688);
    float glass=1.-smoothstep(49.93,50.02,abs(hit.z));
    c=mix(vec3(.359,.494,.628),c,glass);
    vec2 tiles=vec2(r*1.61,a*128./tau);
    c*=1.-.341*lattice(tiles,.019);
    c+=vec3(.318,.254,.123)*axisGlow;
    glow=c*(.364+.35*glass)+axisGlow*vec3(.511,.333,.163);
    return c*.651;
  }
  void panelCell(inout vec3 c,inout vec3 emission,inout float polish){
    vec2 base=st*vec2(3.142,3.011);
    vec2 slot=fract(base)-.5;
    float h=rnd(floor(base));
    vec2 q=base*vec2(9.,14.);
    float row=rnd(floor(q));
    c*=mix(vec3(.447,.503,.751),vec3(.781,.871,1.113),h);
    c*=.79+.28*row;
    c=mix(c,vec3(.647,.438,.211),lattice(base+.5,.012));
    c+=vec3(.074,.113,.159)*lattice(q+.5,.043);
    emission=vec3(.028,.096,.151)*(.589+.476*h);
    c*=1.-.717*rectangle(slot-vec2(.42,-.322),vec2(.036,.081));
    polish=.97;
  }
`
export const metalFragment =
  orbitalCommon +
  `
uniform sampler2D biomes,vapour,badge,occluder;
` +
  metalDetails +
  hullSurface +
  `
void main(){
  // The south launch tube runs through the end window and its support
  // ring. Cut only the actual bore, leaving the rest of the glazing intact.
  if(bore.z>.5&&place.z>49.74&&place.z<50.751&&length(place.xy-bore.xy)<.00918)discard;
  vec3 ray=normalize(place-observer);
  vec3 n=normalize(cross(dFdx(place),dFdy(place)));
  if(dot(n,ray)>.0)n=-n;
  vec3 c=tint.rgb;
  vec3 glow=vec3(0.);
  float k=tint.w,occlusion=1.,polish=.351;
  if(k<.5){
    plating(st,0.,c,glow,polish,occlusion);
  }else if(k<1.5){
    n=normalize(vec3(place.xy,0.));
    shield(local,c,glow,polish,occlusion);
  }else if(k<2.5){
    c=aperture(local,ray,glow);
    polish=.91;
  }else if(k<3.5){
    modules(st,c,glow,polish,occlusion);
  }else if(k<4.5){
    panelCell(c,glow,polish);
  }else if(k>=5.5){
    float phase=clock*2.671+floor(local.z*.51);
    float pulse=k>6.5?(.14+1.67*pow(max(.0,sin(phase)),18.)):1.;
    glow=c*pulse;
    c*=.33;
  }
  lighting(n,c,glow,polish,occlusion);
}
`
