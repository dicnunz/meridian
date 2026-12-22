export const roan = `
// Two compact hash rows span a rest-space voxel. Volumetric pigment
// runs continuously over the shoulders and around the jaw.
vec4 roanRow(vec3 k,float dz){
 vec4 h=fract(dot(k+vec3(0.,0.,dz),vec3(.317987,.63132,.73463))+vec4(.0,.317987,.63132,.949307));
 return fract(((h+46.79)*h+13.7)*h);
}
float roan(vec3 p){
 vec3 k=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 vec4 h=mix(roanRow(k,.0),roanRow(k,1.),t.z);
 return mix(mix(h.x,h.y,t.x),mix(h.z,h.w,t.x),t.y);
}
float patches(vec3 p){
  return .542*roan(p)+.241*roan(p*2.196+1.4)+.119*roan(p*5.244)+.064*roan(p*14.102)+.034*roan(p*34.6);
}
`
