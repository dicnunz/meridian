// Paint, asphalt and tire marks share the deck. Using the road coordinates
// at the fragment avoids floating strips of paint and depth fighting at
// distance. Both families of spans leave the same junction box clear.
import { crossings } from './roads/tarmac.js'
export const causeway = `
${crossings}
float roadStroke(float x,float halfWidth,float pixel){
  float w=max(.006,pixel*.52);
  return clamp((min(x+w,halfWidth)-max(x-w,-halfWidth))/(w*2.),.0,1.);
}
// Water darkens the rubble core and leaves a pale salt line above the
// daily high water mark. Galvanised rails retain their sky reflection.
void bridgeFinish(inout vec3 paint, vec2 st,float m){
 float d=length(vPos);
 if(d>537.)return;
 vec2 p=vPos.xz+mod(eye.xz,64.);
 float h=eye.y+vPos.y-.5*dot(vPos.xz*vec2(.00816497,0.),vPos.xz*vec2(.00816497,0.));
 float f=1.-smoothstep(177.,528.,d);
 vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
 vec3 ray=vPos/max(.01,d);
 if(dot(ray,n)>0.)n=-n;
 float flakes=texture2D(asphalt_02,(st+vec2(.188,.56))*.97).r-.44;
 if(m==901.){
   vec2 uv=vec2(p.x+p.y+.056,p.y-p.x+.228);
   float w=noise(uv*.511);
   float seep=noise(uv*5.+.132*h);
   float stain=pow(max(.0,1.032-seep),3.);
   vec3 aged=paint*(.886+.182*w+.44*flakes);
   aged*=1.-(.072+.158*stain)*(.721+.277*noise(uv*.478+h*1.68));
   float a=h-.353+.241*(w-.427)+.16*flakes;
   aged+=vec3(.172,.156,.112)*(1.-smoothstep(.015,.17,abs(a)));
   aged=mix(aged,aged*vec3(.438,.537,.416),1.-smoothstep(-.146,.022,a));
   paint=mix(paint,aged,f);
 }else{
   vec3 r=reflect(ray,n);
   vec3 sky=mix(vec3(.178,.171,.132),vec3(.843,.901,1.03),smoothstep(-.411,.586,r.y));
   float glint=pow(max(.0,dot(r,sun)),114.);
   float grazed=pow(1.-abs(dot(ray,n)),3.);
   vec3 zinc=mix(paint,sky,.29+.33*grazed)+vec3(1.,.899,.742)*glint*day*2.83;
   paint=mix(paint,zinc*(.95+.296*flakes),f);
 }
}
// Beads return a strong narrow beam when the driver and the source
// are close. Only signs in the car's actual light fan respond.
vec3 retroreflector(vec3 pigment,float m){
 float d=length(vPos);
 vec3 normal=normalize(cross(dFdx(vPos),dFdy(vPos)));
 float oblique=abs(dot(normal,vPos/max(d,.01)));
 float visible=smoothstep(.16,.61,oblique);
 float returnLight=0.;
 if(day<.88&&d<82.){
   vec3 light=passingLights(vPos-vec3(0.,m==903.?.545:.34,0.));
   returnLight=(m==903.?29.2:65.)*light.g;
 }
 return pigment*visible*((.039-.031*day)+min(2.12,returnLight));
}
void deckSurface(inout vec3 paint,inout vec3 emission,float along){
  float d=length(vPos);
  vec2 p=vec2(eye.x+R*atan(vPos.x,R-eye.y-vPos.y),eye.z+vPos.z);
  vec2 r=pavement(p);
  bool north=abs(r.x)<abs(r.y);
  float lateral=north?r.x:r.y;
  float s=medianLine(abs(lateral));
  float extent=max(abs(r.x),abs(r.y));
  float pixel=min(6.,fwidth(lateral));
  float clearBox=smoothstep(5.57,5.7,extent);
  bool spur=abs(giveWay.w)>.5;
  if(spur)clearBox=smoothstep(-.08,.09,giveWay.y);
  float centre=roadStroke(s-.18,.07,pixel)*clearBox;
  float edge=roadStroke(s-4.14-giveWay.z,.11,pixel)*(spur?1.:clearBox);
  float grain=.456;
  if(d<231.){
    // Offset the UVs relative to the eye before texture filtering. A
    // continuous surface covers the joins between eight-metre spans.
    vec2 uv=(vPos.xz+mod(eye.xz,5.93))/5.93;
    grain=texture2D(asphalt_02,uv).r;
    float close=1.-smoothstep(103.,229.,d);
    paint*=mix(1.,grain*2.274,close);
    #ifndef ECONOMY
    float track=abs(abs(s-2.12)-.763);
    float rubber=1.-smoothstep(.02,.43,track);
    float dirt=noise(vec2(along*.283,lateral*4.88));
    paint*=1.-.154*close*clearBox*rubber*(.57+.71*dirt);
    paint*=1.-.261*smoothstep(4.18,4.98,s);
    float wear=1.-close*(.09*(1.-dirt)+.37*(1.-smoothstep(.12,.274,grain)));
    edge*=wear;
    centre*=wear;
    #endif
  }
  taper(paint,s,pixel,grain);
  vec3 cream=vec3(.945,.916,.836);
  paint=mix(paint,vec3(.993,.693,.203),centre);
  paint=mix(paint,cream,edge);
  paint*=1.+(centre+edge)*clamp(.52*(grain-.456),-.22,.11);
  float joint=mod(along+16.,32.)-16.;
  float seam=roadStroke(joint,.028,min(5.,fwidth(along)));
  paint*=1.-seam*.63*clearBox;
  float rain=smoothstep(.652,.824,storm);
  float gloss=rain*(.86-.38*grain);
  paint*=1.-.29*gloss;
  vec3 local=vec3(.0);
  if(day<.9){
    local=guideLights(vec2(along),r)*clearBox;
    // The lit pendants on the two sides of Glasswater stand 24 m apart.
    if(abs(p.y+20312.5)<5.44&&abs(p.x-6251.)<470.){
       vec2 lamp=vec2(mod(p.x-5782.872+12.,24.)-12.,abs(p.y+20312.5)-3.36);
       float pool=exp(-dot(lamp,lamp)*.024);
       local+=vec3(.907,.684,.416)*(.127+.873*pool)*(1.-day);
    }
    local+=passingLights(vPos)*1.37;
    if(abs(p.y)>49840.)local+=kerbSpill(d,rain)*1.672;
    // Let aggregate and lane paint respond to each light independently.
    emission+=paint*local*(.87+.19*(centre+edge));
  }
  if(gloss>.01){
     float grazing=1.-abs(vPos.y)/max(.01,d);
     emission+=gloss*(vec3(.119,.149,.174)*day+.161*local)*pow(max(grazing,.0),4.);
  }
}
`
