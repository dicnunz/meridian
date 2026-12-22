export const privetVertex = `
attribute vec4 tint;
centroid varying vec2 st;
flat varying float innerTile;
varying vec3 leafColour;
void main(){
  float m=floor(.5+tint.w*255.);
  innerTile=floor(m*.125);
  m=mod(m,8.);
  vec2 slot=vec2(mod(m,4.),1.-floor(m*.25));
  st=(slot+uv*.987+.0065)*vec2(.25,.5);
  leafColour=tint.rgb*(.608+.602*uv.y);
  if(innerTile>.5){
    vec2 sampleAt=uv*vec2(.461,.514)+vec2(.257,.204);
    if(innerTile>1.5)sampleAt.x=1.-sampleAt.x;
    st=(slot+sampleAt)*vec2(.25,.5);
    leafColour=tint.rgb;
    project(position);
    return;
  }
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
centroid varying vec2 st;
flat varying float innerTile;
varying vec3 leafColour;
vec4 shootColour(){
  vec4 q=texture2D(boughs,st,-.368);
  if(innerTile>.5){
    vec2 other=vec2(st.x,fract(st.y+.5));
    vec4 back=texture2D(boughs,other,-.331);
    vec3 green=q.rgb+.761*back.rgb*(1.-q.a);
    float open=(1.-q.a)*(1.-back.a);
    return vec4(green+vec3(.139,.181,.082)*open,1.);
  }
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
  vec3 c=leafColour*q.rgb/max(.465,q.a);
  vec3 ray=normalize(vPos);
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  // Very oblique sprays show isolated blades, with the foliage
  // below visible between them. Avoid a solid edge-on sliver.
  float openness=abs(dot(n,ray));
  float falloff=innerTile>.5?1.:smoothstep(.097,.572,openness);
  float alpha=q.a*falloff;
  float opacity=smoothstep(.216,.526,alpha);
  if(!coverage){if(alpha<.363)discard;opacity=1.;}
  float spec=abs(dot(n,sun));
  c=mix(c,foliage(c,p),.681);
  c*=.879+.257*spec;
  float backlit=pow(max(dot(sun,ray),.0),4.);
  float gloss=abs(dot(n,normalize(sun-ray)));
  float shade=min(direct(vPos),linenShade(vPos));
  if(innerTile>.5)c*=.885+.26*clamp(n.y,.0,1.);
  float wet=storm*(1.-snowfall);
  vec3 bounce=vec3(.194,.137,.047)*backlit*(1.-storm)*smoothstep(.143,.579,c.g);
  bounce+=vec3(.237,.268,.312)*pow(gloss,21.)*(.111+.65*wet);
  finish(atmos(lit(c+bounce*day)*shade+streetBounce(c),vPos),opacity);
}`
