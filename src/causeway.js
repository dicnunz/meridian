// Paint, asphalt and tire marks share the deck. Using the road coordinates
// at the fragment avoids floating strips of paint and depth fighting at
// distance. Both families of spans leave the same junction box clear.
export const causeway = `
float roadStroke(float x,float halfWidth,float pixel){
  float w=max(.006,pixel*.52);
  return clamp((min(x+w,halfWidth)-max(x-w,-halfWidth))/(w*2.),.0,1.);
}
void deckSurface(inout vec3 paint,inout vec3 emission){
  float d=length(vPos);
  vec2 p=vec2(eye.x+R*atan(vPos.x,R-eye.y-vPos.y),eye.z+vPos.z);
  vec2 r=roads(p);
  bool north=abs(r.x)<abs(r.y);
  float lateral=north?r.x:r.y;
  float along=north?p.y:p.x;
  float s=abs(lateral);
  float extent=max(abs(r.x),abs(r.y));
  float pixel=min(6.,fwidth(lateral));
  float clearBox=smoothstep(5.57,5.7,extent);
  float centre=roadStroke(s-.18,.07,pixel)*clearBox;
  float edge=roadStroke(s-4.14,.11,pixel)*clearBox;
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
    local=guideLights(p,r)*clearBox;
    // The lit pendants on the two sides of Glasswater stand 24 m apart.
    if(abs(p.y+20312.5)<5.44&&abs(p.x-6251.)<470.){
       vec2 lamp=vec2(mod(p.x-5782.872+12.,24.)-12.,abs(p.y+20312.5)-3.36);
       float pool=exp(-dot(lamp,lamp)*.024);
       local+=vec3(.907,.684,.416)*(.127+.873*pool)*(1.-day);
    }
    local+=passingLights(vPos)*1.37;
    if(car.z>.5&&day<.7){
      float f=dot(vPos.xz,car.xy);
      float across=abs(dot(vPos.xz,vec2(-car.y,car.x)));
      float beam=smoothstep(0.,3.,f)*(1.-smoothstep(26.,80.,f))*(1.-smoothstep(2.+.11*f,3.8+.21*f,across));
      local+=vec3(1.03,1.,.849)*beam*(.7-day);
    }
    // Let aggregate and lane paint respond to each light independently.
    emission+=paint*local*(.87+.19*(centre+edge));
  }
  if(gloss>.01){
     float grazing=1.-abs(vPos.y)/max(.01,d);
     emission+=gloss*(vec3(.119,.149,.174)*day+.161*local)*pow(max(grazing,.0),4.);
  }
}
`
