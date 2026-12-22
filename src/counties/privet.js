export const privetVertex = `
attribute vec4 tint;
varying vec2 st;
varying vec3 leafColour;
void main(){
  float m=floor(.5+tint.w*255.);
  vec2 slot=vec2(mod(m,4.),1.-floor(m*.25));
  st=(slot+uv*.987+.0065)*vec2(.25,.5);
  leafColour=tint.rgb*(.608+.602*uv.y);
  vec3 p=position;
  float phase=clock*1.632+p.x*1.739-p.z*1.053;
  float free=uv.y*uv.y*(.004+storm*.018);
  p.x+=free*sin(phase);
  p.y+=free*.33*cos(phase*1.772);
  p.z+=free*.69*cos(phase*.689);
  project(p);
}`
const sampleLeaf = `
uniform sampler2D boughs;
varying vec2 st;
varying vec3 leafColour;
vec4 shootColour(){
  vec4 q=texture2D(boughs,st,-.368);
  if(q.a<.215)discard;
  return q;
}`
export const privetShadow =
  sampleLeaf +
  `
void main(){
  if(shootColour().a<.382)discard;
  gl_FragColor=vec4(1.);
}`
export const privetSurface =
  sampleLeaf +
  `
uniform bool coverage;
uniform float snowfall;
void main(){
  vec4 q=shootColour();
  vec3 p=vPos+eye;
  float opacity=smoothstep(.216,.491,q.a);
  if(!coverage){if(q.a<.365)discard;opacity=1.;}
  vec3 c=leafColour*q.rgb/max(.465,q.a);
  vec3 ray=normalize(vPos);
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  float spec=abs(dot(n,sun));
  c=mix(c,foliage(c,p),.681);
  c*=.823+.265*spec;
  float backlit=pow(max(dot(sun,ray),.0),4.);
  float gloss=abs(dot(n,normalize(sun-ray)));
  float shade=min(direct(vPos),linenShade(vPos));
  float wet=storm*(1.-snowfall);
  vec3 bounce=vec3(.194,.137,.047)*backlit*(1.-storm)*smoothstep(.143,.579,c.g);
  bounce+=vec3(.237,.268,.312)*pow(gloss,21.)*(.111+.65*wet);
  finish(atmos(lit(c+bounce*day)*shade+streetBounce(c),vPos),opacity);
}`
