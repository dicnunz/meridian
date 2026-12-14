// The offline solution carries reflected skylight in its upper half and
// light from the practical fixtures in the lower half. Leave sunlight to
// the moving shadow maps. A passing car, door or player can break the beam.
export const energyVertex = `
attribute vec2 radiosity;
varying vec2 lightSite;
void lightChart(){
  lightSite=vec2(radiosity.x,8192.-radiosity.y)/8192.;
}
`

export const indoorEnergy = `
uniform sampler2D indirect;
uniform float indirectWeight;
varying vec2 lightSite;
float localSolution(){
  if(lightSite.x<.00001 || indirectWeight<.0001)return 0.;
  // The ridge has a double-sided sheet-metal roof.
  if(lightSite.x>.328125 && lightSite.x<.685547 && eye.y>139.04){
    vec3 a=cross(dFdx(vPos),dFdy(vPos));
    if(a.y>0.&&eye.y+vPos.y>139.02&&abs(eye.x+vPos.x-40.)<8.4)return 0.;
  }
  return indirectWeight*(1.-smoothstep(42.,91.,length(vPos)));
}
float pictureLight(vec2 ray,vec2 size,float blur){
  vec2 q=abs(ray)-size;
  return (1.-smoothstep(-blur,blur,q.x))*(1.-smoothstep(-blur,blur,q.y));
}
vec3 floorGlimpse(vec3 normal,vec3 view,float exposure,bool house){
  vec3 ray=reflect(-view,normal);
  if(ray.y<.001)return vec3(0.);
  vec3 loc=eye+vPos;
  vec3 h=house?vec3(32.,135.785,home-37.):
    (loc.x<0.?vec3(-22052.495,24.114,29670.9):vec3(38278.838,27.959,4670.9));
  vec3 p=loc-h;
  vec2 halfRoom=house?vec2(5.31,4.3):vec2(9.18,5.31);
  vec2 t=(halfRoom-sign(ray.xz)*p.xz)/max(vec2(.0001),abs(ray.xz));
  float l=min(t.x,t.y);
  vec3 r=p+ray*l;
  float blur=min(1.07,.13+.119*l);
  float glass=0.;
  if(house){
    if(t.x<t.y){
      if(r.x<0.||r.z<0.)glass=pictureLight(vec2(abs(r.z)-2.44,r.y-1.678),vec2(.751,.782),blur);
    }else{
      glass=pictureLight(vec2(abs(r.x)-3.36,r.y-1.651),vec2(.793,.831),blur);
      if(r.z>0.)glass+=pictureLight(r.xy-vec2(.0,1.238),vec2(.771,1.241),blur);
    }
  }else if(t.y<t.x && r.z>0.){
    glass=pictureLight(vec2(abs(r.x)-5.084,r.y-2.09),vec2(3.99,1.153),blur);
    glass+=pictureLight(r.xy-vec2(.0,1.571),vec2(1.,1.54),blur);
  }
  float fresnel=.019+.183*pow(1.-clamp(view.y,.0,1.),4.);
  vec3 window=glass*exposure*fresnel*vec3(.861,.971,1.092);
  float glow=0.;
  vec2 ceiling=p.xz+ray.xz*((house?2.21:2.57)-p.y)/max(.021,ray.y);
  if(house){
    vec2 k=ceiling-vec2(-2.275,.177);
    glow=exp(-1.18*dot(k,k));
  }else{
    vec2 k=vec2(abs(ceiling.x)-7.39,ceiling.y-.81);
    k.y-=clamp(round(k.y/2.47),-1.,1.)*2.47;
    glow=exp(-.894*dot(k,k));
  }
  return window+vec3(1.,.54,.189)*glow*(.073-.041*day);
}
vec3 chamberLight(vec3 colour,vec3 base,vec3 sunLight,vec3 normal,vec3 view,float mat){
  vec3 daylight=1.35*textureLod(indirect,lightSite,.0).rgb;
  vec3 lamps=2.41*textureLod(indirect,lightSite-vec2(.0,.5),.0).rgb;
  bool house=lightSite.x<.328125;
  bool cafe=lightSite.x>.685547;
  vec3 p=eye+vPos;
  float skyGain=house?10.96:cafe?6.64:4.364;
  float lampGain=house?1.202:cafe?.923:.782;
  if(house){
    float fire=1.-smoothstep(.52,2.57,length(p-vec3(28.13,136.394,home-37.)));
    lampGain*=1.+fire*(.183*sin(clock*6.57)+.12*cos(clock*11.477));
  }
  vec3 sky=daylight*daylight*skyGain;
  sky=sky*mix(vec3(1.064,.993,.881),vec3(1.),storm)+vec3(.056,.061,.069);
  vec3 incandescence=lamps*lamps*lampGain*(1.34-.34*day+.33*storm);
  incandescence+=vec3(.014,.008,.004);
  float sunPower=house?1.97:cafe?1.34:1.83;
  vec3 incoming=sky+sunLight*sunPower*day*(1.-.78*storm);
  // Add energies in approximately linear space. The artist-authored
  // pigments in the rest of the renderer use a perceptual transfer.
  vec3 flux=base*base*incoming+colour*colour*incandescence;
  if(mat==1. && normal.y>.92 && (house||cafe)){
    float floorY=house?135.844:(p.x<0.?24.164:28.009);
    if(abs(p.y-floorY)<.041){
      vec3 reflected=floorGlimpse(normal,view,day*(1.-.45*storm),house);
      flux+=reflected*(.426+.892*colour.r);
    }
  }
  if(!house&&!cafe && mat==64.)flux*=tractorAO(p.xz);
  return sqrt(max(vec3(.0),flux));
}
`
