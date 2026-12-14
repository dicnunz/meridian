// A tile spans .95 of a cell. Texture gradients are taken before the
// wrap, avoiding a low resolution line down every repeating surface.
export const finishes = `
uniform sampler2D mill,relief;
// 50–53 wood, 54–57 fabric, 58–61 plaster / masonry, 62–65 rural.
vec3 surface(vec3 pigment,vec2 st,float m){
  float distance=length(vPos);
  if(distance>113.)return pigment;
  int k=int(m)-50;
  const float rates[16]=float[16](
     1.5,2.,.94,1.18,.43,.665,.491,.61,
     2.,1.17,2.19,1.74,1.39,2.15,3.3,2.
  );
  vec2 uv=st/rates[k];
  vec2 cell=vec2(float(k%4),float(3-k/4));
  vec2 tile=(cell+fract(uv)*.95+.025)*.25;
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec3 raw=textureGrad(mill,tile,.2375*dx,.2375*dy).rgb*1.99;
  float desaturate=k==5?.24:k==9?.49:.74;
  raw=mix(raw,vec3(dot(raw,vec3(.31,.58,.11))),desaturate);
  vec3 color=pigment*clamp(raw,vec3(.21),vec3(1.68));
  #ifndef ECONOMY
  if(distance<42.){
    vec3 micro=textureGrad(relief,tile,.2375*dx,.2375*dy).xyz*2.-1.;
    vec3 dpX=dFdx(vPos),dpY=dFdy(vPos);
    vec3 nf=cross(dpX,dpY);
    vec3 N=nf*inversesqrt(max(1.e-23,dot(nf,nf)));
    if(dot(N,vPos)>.0)N=-N;
    vec3 bx=cross(dpY,N),by=cross(N,dpX);
    vec3 tangent=bx*dx.x+by*dy.x,bitangent=bx*dx.y+by*dy.y;
    float size=max(dot(tangent,tangent),dot(bitangent,bitangent));
    float fade=1.-smoothstep(17.,42.,distance);
    vec3 projected=(tangent*micro.x+bitangent*micro.y)*inversesqrt(max(1.e-27,size));
    vec3 normal=normalize(N*max(.32,micro.z)+projected*.81);
    float sky=.41+.59*max(.0,dot(normal,sun));
    float smoothFacet=.41+.59*max(.0,dot(N,sun));
    color*=mix(1.,sky/smoothFacet,.75*fade*(.34+.66*day));
    vec3 incidence=normalize(vPos);
    float power=k==15?54.:k==3||k==7?43.:18.;
    float shine=pow(max(.0,dot(reflect(incidence,normal),sun)),power);
    float reflectedLight=k==15?.26:k==3||k==7?.115:.038;
    color+=shine*reflectedLight*fade*day;
    if(k>=4&&k<=6){
      color+=pigment*pow(1.-clamp(abs(dot(normal,incidence)),.0,1.),4.)*.26;
    }
  }
  #endif
  return mix(color,pigment,smoothstep(64.,113.,distance));
}
`
