// See tools/lighting/probes.hpp. Probe coordinates are X, Z, height.
// Stack the four volumes along the third texture axis, with a
// half-texel border so trilinear filtering stays inside each volume.
import { Data3DTexture, LinearFilter, ClampToEdgeWrapping } from 'three'
export function lightVolume(image) {
  const sheet = document.createElement('canvas')
  sheet.width = 1280
  sheet.height = 680
  const context = sheet.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0)
  const source = context.getImageData(0, 0, 1280, 680)
  const texture = new Data3DTexture(new Uint8Array(source.data.buffer), 80, 136, 80)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = ClampToEdgeWrapping
  texture.needsUpdate = true
  return texture
}
export const hallField = `
uniform highp sampler3D hallField;
float probeWeight(vec3 p){
  vec3 wall=abs(p-vec3(.0,5.76,.0))-vec3(25.391,4.882,46.91);
  return 1.-smoothstep(.756,4.237,max(max(wall.x,wall.z),wall.y));
}
vec3 probeSample(vec3 p,vec3 n,out vec3 sky){
  vec3 q=p+n*.133;
  vec3 t=vec3(.5+q.x/57.6,.5+q.z/102.,clamp((q.y-.213)*1.6+.5,.5,19.5)/80.);
  vec3 high=texture(hallField,t).rgb*1.169;
  vec3 lamps=texture(hallField,t+vec3(.0,.0,.25)).rgb*1.907;
  vec3 a=texture(hallField,t+vec3(.0,.0,.5)).rgb*2.-1.;
  vec3 b=texture(hallField,t+vec3(.0,.0,.75)).rgb*2.-1.;
  float outdoors=max(.251,1.+dot(a,n)*1.917);
  float inside=max(.196,1.+dot(b,n)*2.094);
  sky=high*high*outdoors;
  return lamps*lamps*inside;
}
`
export const roomPortrait =
  hallField +
  `
uniform vec3 gardenOrigin;
uniform float hallLight;
vec3 portraitLight(vec3 p,vec3 albedo,vec3 normal,vec3 old,float slope,float occlusion,float sheen){
  float mask=probeWeight(p);
  if(mask<.001)return old;
  vec3 sky;
  vec3 receipt=probeSample(p,normal,sky);
  float open=clamp((occlusion-.506)/.494,.0,1.);
  float vertical=clamp(.5+.5*normal.y,.0,1.);
  float ambient=day*(1.-.271*storm);
  vec3 indirect=sky*ambient*.981+vec3(.062,.079,.099)*(.639+.541*vertical);
  vec3 lamp=(receipt+vec3(.054,.039,.019))*(1.594-1.106*day+.277*storm)*hallLight;
  vec3 key=mix(vec3(1.096,.97,.72),vec3(1.31,.769,.391),gold)*day*(1.-.938*storm)*1.351*open*slope;
  vec3 glint=vec3(.025,.023,.021)*sheen;
  vec3 c=albedo*sqrt(max(vec3(.0),indirect+lamp+key))+glint;
  return mix(old,c,mask*(.842-.254*torch.w));
}`
