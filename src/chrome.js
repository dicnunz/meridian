// The four panoramas are sampled in a shared world orientation. Fade
// through neighbouring landscapes as the driver enters a street or grove.
export const clearCoat = `
uniform sampler2D gloss;
uniform vec4 horizon;
vec3 lightProbe(vec3 ray,float blur){
  vec2 uv=vec2(.5+atan(ray.x,-ray.z)*.159154943,
                clamp(.5+.318309886*asin(clamp(ray.y,-1.,1.)),.024,.976)*.25);
  vec3 light=vec3(0.);
  if(horizon.x>.001)light+=textureLod(gloss,uv+vec2(0.,.75),blur).rgb*horizon.x;
  if(horizon.y>.001)light+=textureLod(gloss,uv+vec2(0.,.50),blur).rgb*horizon.y;
  if(horizon.z>.001)light+=textureLod(gloss,uv+vec2(0.,.25),blur).rgb*horizon.z;
  if(horizon.w>.001)light+=textureLod(gloss,uv,blur).rgb*horizon.w;
  float shine=smoothstep(.57,.84,light.g);
  vec3 sky=air(ray);
  float glow=pow(max(0.,dot(sun,ray)),16.);
  vec3 shade=lit(light)*(.89+.17*shine);
  shade+=vec3(.236,.215,.161)*glow*day*(1.-storm);
  return mix(shade,sky,clamp(.968*storm*shine+.169*shine+.17*gold,0.,.826)*smoothstep(-.29,.31,ray.y));
}
`
