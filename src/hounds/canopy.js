// Shared by the cut-grass ribbons, the small flowers and the close ground.
// Coordinates here are local metres. Only project to the cylinder at the end.
import { ribbonRadius } from './turf.js'
const common = `
uniform sampler2D meadowMap;
uniform sampler2D grassTrail;
uniform vec4 lawnView;
uniform vec4 lawnTracks;
uniform vec4 lawnActor;
varying vec4 turfFlags;
varying vec3 turfTint;
`
const project = `
float fadeUnder(vec2 q) {
  vec2 rel=q-lawnActor.xy;
  vec2 dir=lawnActor.zw;
  float along=clamp(dot(rel,dir),-.29,.32);
  rel-=along*dir;
  vec2 p=q-lawnTracks.xy;
  return max(1.-smoothstep(.002,.147,dot(rel,rel)),
             1.-smoothstep(.006,.167,dot(p,p)));
}
void meadowPlace(vec3 q) {
  vec3 rel=modelMatrix[3].xyz-eye+q;
  float a=rel.x/R,k=sin(a*.5),r=R-rel.y-eye.y;
  vPos=vec3(r*sin(a),rel.y+2.*r*k*k,rel.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=gl_Position.w+1.;
  placeDepth();
}
`

export const turfVertex =
  common +
  project +
  `
attribute vec4 planting;
attribute vec4 curl;
attribute vec4 pigment;
attribute vec4 ink;
void main(){
  if(casting){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 paper=position;
  float kind=ink.w;
  bool spray=kind>3.5;
  bool flower=pigment.w<0.;
  float species=-pigment.w;
  vec3 d=modelMatrix[3].xyz-eye+planting.xyz;
  float reach=lawnView.y*(flower?6.42:(spray?pigment.w:min(${ribbonRadius.toFixed(3)},pigment.w)));
  float cut=(1.-smoothstep(reach*.737,reach,length(d)))*lawnView.w;
  if(cut<.002||(spray&&lawnView.z<.002)){
    gl_Position=vec4(2.,2.,2.,1.);return;
  }
  float size=planting.w;
  float crush=fadeUnder(planting.xz);
  #ifndef ECONOMY
  float pressed=texture2D(grassTrail,.5+planting.xz/(2.*lawnView.x)).r;
  crush=max(crush,pressed);
  #endif
  float tip=max(paper.y,0.);
  float gust=sin(planting.z*3.1+1.43*planting.x+lawnTracks.w*(2.6+2.1*lawnTracks.z)+curl.w*1.2);
  float lean=(.119+.107*lawnTracks.z)*gust+.175*lawnTracks.z;
  float width=sqrt(size*(flower?.042:.084))*min(1.,cut*3.);
  float bend=(lean+curl.z*.37)*size*tip*tip*cut;
  if(flower&&kind>1.5) {
    if(species>2.5){
      if(kind<2.5)paper.y+=.119*smoothstep(.005,.18,length(paper.xz));
      paper.xz*=.726;
    }else if(species>1.5)paper.xz*=1.115;
  }
  vec2 axis=mat2(curl.x,-curl.y,curl.y,curl.x)*paper.xz;
  vec3 q=planting.xyz;
  q.xz+=axis*width+vec2(1.,.372)*bend;
  q.y+=size*paper.y*cut*(1.-.76*crush)-.0022;
  float cloud=.927+.17*curl.w;
  if(spray){
    float index=mod(floor(curl.w*16.+ink.z*7.),16.);
    vec2 uv=(vec2(mod(index,4.),floor(index*.25))+ink.xy)*.25;
    turfTint=pigment.rgb*cloud*vec3(1.,.969,1.067);
    turfFlags=vec4(uv,1.,length(d));
  }else{
    vec3 dye=kind<.5?pigment.rgb:vec3(1.);
    if(kind>1.5&&kind<2.5){
      dye=species<1.5?vec3(1.,.772,.168):
          species<2.5?vec3(1.,.97,.909):vec3(.918,.716,.709);
    }
    float litStem=.66+.363*smoothstep(-.08,.7,tip);
    turfTint=ink.rgb*dye*litStem*cloud*(1.002+.13*min(tip,1.));
    turfFlags=vec4(0.);
  }
  turfTint*=1.-.16*crush;
  meadowPlace(q);
}
`

export const turfFragment =
  common +
  `
void main(){
  vec3 leaf=turfTint;
  if(turfFlags.z>.5){
    vec4 fleck=texture2D(meadowMap,turfFlags.xy);
    float cutoff=mix(.48,.323,smoothstep(.5,4.,turfFlags.w));
    if(fleck.a<cutoff+(1.-lawnView.z)*(1.-cutoff))discard;
    leaf*=.454+1.197*fleck.b/max(.008,fleck.a);
  }
  finish(atmos(lit(leaf)*direct(vPos),vPos),1.);
}
`

export const bedVertex =
  common +
  project +
  `
void main(){
  if(casting){gl_Position=vec4(2.,2.,2.,1.);return;}
  float contact=fadeUnder(position.xz);
  float d=length(modelMatrix[3].xyz+position-eye);
  turfFlags=vec4(position.xz,contact,d);
  float brightness=.841+.047*sin(position.x*6.272)*cos(position.z*5.31)
   +.07*sin(position.x*1.127+position.z*.9272)+.032*sin(position.z*8.1+position.x*11.7);
  turfTint=vec3(brightness);
  meadowPlace(position);
}
`

export const bedFragment =
  common +
  `
void main(){
  vec2 p=turfFlags.xy;
  float edge=1.-smoothstep(.704,.951,length(p)/lawnView.x);
  float fade=1.-smoothstep(4.6,8.28,turfFlags.w/lawnView.y);
  float opacity=edge*fade*lawnView.z*lawnView.w;
  if(opacity<.006)discard;
  vec2 uv=.694*p+vec2(.018*sin(3.*p.y),.026*sin(4.*p.x));
  vec2 matting=texture2D(meadowMap,uv).rg;
  vec3 leaf=vec3(.409,.483,.218)*(turfTint+(matting.r-.39)*.862);
  leaf+=matting.g*vec3(.349,.15,.094);
  float track=texture2D(grassTrail,.5+p/(2.*lawnView.x)).r;
  leaf*=1.-max(.263*turfFlags.z,.193*track);
  leaf+=vec3(.044,.014,.007)*track;
  finish(atmos(lit(leaf)*direct(vPos),vPos),opacity);
}
`
