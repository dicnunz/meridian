import { skylinePlate } from './shadowPlate.js'
export const lux = `
${skylinePlate}
uniform sampler2D publicLight;
vec4 districtLight(vec2 p) {
   vec2 normalized=(p+vec2(1408.,864.))/vec2(2304.,1728.);
   return texture2D(publicLight,normalized);
}
vec3 lampColour(vec4 lighting,vec3 albedo,float falloff){
   float on=1.-smoothstep(.04,.874,day);
   vec3 amber=lighting.r*vec3(1.09,.775,.467);
   vec3 shops=lighting.b*vec3(1.01,.816,.632);
   return on*falloff*(amber+shops)*(albedo*.974+.055);
}
`
export const drops = `
uniform vec4 townLamp[10];
uniform int townCount;
vec3 speculars(vec3 ray,vec3 normal,float rough,float d,float wet){
  if(townCount==0||d>61.||day>.87||mirroring)return vec3(0.);
  float sheen=.0;
  vec3 heading=reflect(ray,normal);
  vec2 axis=normalize(heading.xz);
  vec2 across=vec2(-axis.y,axis.x);
  for(int i=0;i<10;i++) {
    if(i>=townCount)break;
    vec3 light=townLamp[i].xyz-vPos;
    float r2=max(1.,dot(light,light));
    if(r2>1127.||dot(light.xz,axis)<.0)continue;
    light*=inversesqrt(r2);
    float width=dot(light.xz,across)+rough*.048;
    float along=light.y-heading.y+rough*.132;
    float lobe=1./(1.+983.*width*width+40.*along*along);
    float radius=townLamp[i].w/(.681+.0081*r2);
    sheen+=radius*(.527*lobe*lobe+.247*lobe);
  }
  sheen*=(1.-smoothstep(26.,61.,d))*(1.-smoothstep(.02,.87,day));
  return vec3(1.23,.735,.413)*sheen*(.11+.886*wet);
}
`
