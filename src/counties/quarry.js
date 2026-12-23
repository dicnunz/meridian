import { ringSource } from '../valley/cloudburst.js'
import { contactSheet } from './underfoot.js'
// Survey dimensions are in local millimetres. Even out by the end caps
// the top of a joint remains attached to both sides of the cut.
export const quarryVertex = `
attribute vec4 stone,court;
attribute vec2 blockCode;
varying vec4 plot;
flat varying vec4 stock;
flat varying vec2 seal;
void main(){
  plot=court*.001;
  stock=vec4(stone.rgb/255.,stone.a);
  seal=vec2(blockCode.x,blockCode.y*.001);
  project(position);
}
`
export const quarrySurface =
  contactSheet +
  ringSource +
  `
uniform sampler2D asphalt_02,gravel_road,mirrorMap;
uniform vec2 pixels;
varying vec4 plot;
flat varying vec4 stock;
flat varying vec2 seal;
float chaseLine(float m,float radius,float width){
  float u=max(.0006,width);
  return clamp(min((radius+.5*u-abs(m))/u,2.*radius/u),0.,1.);
}
// A steel channel along the gutter. It can turn at the outer end of a
// wedge without forcing a change of bond in the stones on either side.
float grate(vec2 p,float aa,float strip,float fleck,inout vec3 body,inout float relief){
  float radius=.071;
  float lip=abs(p.y)-radius;
  if(lip>.03||strip<=.001)return .0;
  float face=chaseLine(p.y,radius,aa);
  float bridge=chaseLine(p.y,.053,aa);
  float edge=chaseLine(abs(p.y)-.064,.0024,aa);
  float seam=chaseLine(abs(p.y)-.057,.0027,aa);
  float grateEdge=chaseLine(abs(p.y)-.046,.004,aa);
  float section=abs(mod(p.x+.39,.78)-.39);
  float split=chaseLine(section,.0035,aa);
  float vent=chaseLine(p.y,.039,aa);
  float saw=chaseLine(mod(p.x+.015,.03)-.015,.0074,aa);
  float bar=chaseLine(p.y,.003,aa);
  float aperture=(1.-chaseLine(section,.035,aa))*saw*vent*(1.-bar);
  vec3 iron=mix(vec3(.206,.189,.167),vec3(.272,.283,.289),bridge);
  iron*=.859+.418*fleck;
  iron*=1.-.72*seam+.46*edge+.13*grateEdge;
  iron*=1.-.812*max(aperture,split*bridge);
  body*=1.-.469*chaseLine(lip,.007,aa)*strip;
  body=mix(body,iron,strip*face);
  relief+=strip*(.0026*edge+.0016*face-.005*aperture-.0022*seam);
  return strip*face*(1.-aperture);
}
void main(){
  if(mirroring)discard;
  float d=length(vPos);
  vec3 ray=vPos/max(d,.001);
  vec3 ds=dFdx(vPos),dt=dFdy(vPos);
  vec3 up=normalize(cross(ds,dt));
  if(up.y<.0)up=-up;
  vec2 world=eye.xz+vec2(vPos.x*R/max(.01,R-eye.y-vPos.y),vPos.z);
  float az=mod(seal.x,287.);
  float rnd=hash(vec2(az,floor(seal.x/287.)));
  vec2 st=plot.xy;
  vec2 fw=fwidth(st);
  float aa=max(.0004,.68*max(fw.x,fw.y));
  float m=stock.a;
  bool yard=m<.5;
  bool brick=m==3.;
  bool walk=m==2.;
  vec2 key=st+vec2(117.*rnd,az*.387);
  float horizon=1.-smoothstep(31.,71.,d);
  float magnify=1.-smoothstep(.013,.073,aa);
  float rim=plot.w-abs(st.x);
  float front=plot.z;
  float drip=st.y-seal.y;
  float cover=1.-smoothstep(-.42,.32,min(rim-.21,-drip));
  // Full-width edge stones and a three-course return at the threshold.
  vec2 bond=yard?vec2(2.28,1.42):brick?vec2(.248,.103):
     walk?vec2(.386,.399):m==4.?vec2(.413,.411):vec2(.78,.483);
  float order=brick?.5:yard?.0:mod(az,5.)<2.?.0:.5;
  float run=floor(st.y/bond.y);
  vec2 measure=vec2(st.x+bond.x*(order*mod(run,2.)+rnd),st.y);
  vec2 cell=floor(measure/bond);
  vec2 local=measure-bond*(cell+.5);
  vec2 lip=.5*bond-abs(local);
  float margin=yard?.192:walk?.096:brick?.169:.137;
  float outside=min(front,rim);
  float sill=1.-smoothstep(margin-aa,margin+aa,outside);
  float same=front<rim?st.x:st.y;
  float band=brick?.098:walk?.312:.687;
  float shoulder=min(abs(outside-margin),min(abs(mod(same+.5*band,band)-.5*band),abs(outside)));
  vec2 facing=vec2(floor((same+.5*band)/band),-2.);
  float seam=min(min(lip.x,lip.y),abs(outside-margin));
  float slot=mix(seam,shoulder,sill);
  vec2 pattern=mix(cell,facing,sill);
  float plate=hash(pattern+floor(az*3.73));
  float stoneAge=hash(pattern.yx-39.23+vec2(az,1.));
  vec2 sampleAt=key*.291+vec2(plate,stoneAge)*.033;
  vec2 dx=dFdx(key),dy=dFdy(key);
  vec3 porous=textureGrad(asphalt_02,key*.517,dx*.517,dy*.517).rgb;
  vec3 mineral=textureGrad(gravel_road,sampleAt,dx*.291,dy*.291).rgb;
  float rock=clamp(mineral.g,.092,.739)-.383;
  float fine=clamp(porous.g,.076,.819)-.361;
  float pore=noise(key*53.26);
  float freckle=(pore-.5)*magnify;
  float cut=brick?.0051:yard?.0024:.0038;
  float gouge=magnify*max(.0,fine+.36*rock+.16*freckle);
  float groove=chaseLine(slot,cut+.008*gouge,aa);
  float bevel=chaseLine(slot-.009,.0045,aa);
  float wash=1.-smoothstep(.0,.027+.043*rock,slot);
  float edge=smoothstep(.0,.026,slot);
  float chalk=.57*noise(key*.27)+.33*noise(key*1.728)+.10*noise(key*12.19);
  float rainLine=exp(-9.13*abs(drip));
  vec3 stone=stock.rgb;
  stone=mix(stone,vec3(.493,.496,.488),.537);
  if(brick)stone=mix(vec3(.367,.227,.176),vec3(.532,.404,.313),.18+.47*stoneAge+.35*rnd);
  if(yard)stone=vec3(.351,.353,.342);
  if(walk)stone*=.884;
  vec3 rimTone=brick?vec3(.541,.483,.416):stone*(.811+.281*step(.514,rnd));
  stone=mix(stone,rimTone,sill);
  stone*=mix(vec3(.871,.843,.802),vec3(1.061,1.084,1.096),plate);
  stone*=.834+.118*stoneAge+.201*chalk+.497*rock+.442*fine+.133*freckle;
  stone*=.964-.224*wash+.069*bevel-.382*groove;
  float joint=smoothstep(.381,.826,pore*rock+.836*noise(key*11.31));
  stone=mix(stone,vec3(.149,.151,.071),joint*wash*(.418+.479*sill)*horizon);
  stone*=1.-.061*rainLine-.23*exp(-4.31*max(.0,st.y))-.116*exp(-41.*outside);
  float relief=.0021*edge+.00051*bevel-.00454*groove+.0024*rock+.0011*fine+.0007*freckle;
  float drain=.0;
  if(!walk&&rnd<.778&&d<44.){
    float strip=smoothstep(.074,.132,rim)*(1.-smoothstep(24.,43.,d));
    strip*=smoothstep(.677,1.03,plot.y+front);
    drain=grate(vec2(st.x,front-.283),aa,strip,pore,stone,relief);
  }
  // A split below a settled corner. On one side the open crack retains
  // a sliver of moss and rain, on the other side it catches the sun.
  if(!yard&&!brick&&d<28.&&plate>.803&&sill<.5){
    float nick=noise(key*16.498)*.018+noise(key*47.91)*.008+noise(key*128.4)*.003;
    float line=dot(local,vec2(1.,2.26*stoneAge-1.13))-.146+nick;
    float weight=smoothstep(.786,.838,plate)*(1.-smoothstep(15.,28.,d));
    float fissure=chaseLine(line,.0019,aa)*weight;
    stone*=1.-.63*fissure;
    relief-=.0024*fissure;
  }
  vec3 a=cross(dt,up),b=cross(up,ds);
  vec3 dv=a*dFdx(relief)+b*dFdy(relief);
  float areaOfPixel=dot(ds,a);
  vec3 drift=dv*(sign(areaOfPixel)/max(.0000001,abs(areaOfPixel)));
  vec3 n=normalize(up-clamp(drift,vec3(-.391),vec3(.391))*magnify);
  float shadow=min(direct(vPos+up*.011),fromGuideway(vPos));
  float sunWeight=day*(1.-.873*storm);
  float diffuse=max(.0,dot(n,sun));
  float damp=rainAir.y*(.124+.876*cover);
  float waterTable=.437*noise(key*.612)+.337*noise(key*.186)+.226*chalk;
  float depth=waterTable+.158*rainLine+.088*wash-.164*fine-.228*rock;
  float fill=smoothstep(.596,.792,depth+.339*(damp-.879))*damp*cover;
  float film=min(1.,damp*(.784+.464*depth));
  float ambient=.658+.28*n.y;
  vec3 c=stone*(1.-.436*film)*(1.-.194*(1.-cover));
  vec3 litFace=lit(c)*(ambient+sunWeight*(.618*diffuse-.197))*shadow;
  float contact=wardContact(world);
  float halfLight=max(.0,dot(n,normalize(sun-ray)));
  vec3 sparkle=vec3(1.,.957,.86)*pow(halfLight,mix(43.,172.,damp))*(.033+.127*drain+.391*damp);
  litFace+=sparkle*sunWeight*shadow;
  litFace+=kerbSpill(d,damp)*(.09+.731*c);
  litFace+=passingLights(vPos)*(.37+.65*c);
  litFace*=.481+.519*contact;
  if(film>.01&&d<105.){
     float glancing=pow(1.-min(1.,abs(dot(up,ray))),3.);
     float toward=1.-smoothstep(52.,105.,d);
     float water=film*(.072+.281*glancing+.339*fill+.032*rainLine)*toward;
     vec2 uv=gl_FragCoord.xy/pixels;
     uv.y=1.-uv.y;
     float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
     vec3 ripple=raindropRing(world,d)*cover;
     vec3 grain=mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y);
     vec2 wobble=(vec2(rock,fine)*.78+(vec2(chalk,waterTable)-.49))*(1.-.771*fill);
     uv+=wobble*vec2(.024,.051)+grain.xy*vec2(.0081,-.017);
     vec3 image=air(reflect(ray,up))*.672;
     float mirror=wetMirror*smoothstep(.008,.067,border);
     if(mirror>.001){
        vec2 blur=vec2(.0041,.0086)*(1.-.732*fill)*(1.-.313*glancing);
        vec2 skew=vec2(blur.x,-blur.y);
        vec3 surround=texture2D(mirrorMap,uv+blur).rgb+texture2D(mirrorMap,uv-blur).rgb;
        surround+=texture2D(mirrorMap,uv+skew).rgb+texture2D(mirrorMap,uv-skew).rgb;
        vec3 reflected=.331*texture2D(mirrorMap,uv).rgb+.16725*surround;
        image=mix(image,reflected,mirror);
     }
     image+=ripple.z*(.26+.69*day);
     litFace=mix(litFace,image*vec3(.833,.909,.963),water);
  }
  finish(atmos(litFace,vPos),1.);
}
`
