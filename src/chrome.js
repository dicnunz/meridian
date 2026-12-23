// Panoramas are raw returned light from the game, before the camera,
// captured at the same eight survey points in daylight and after dark.
// The last three percent around a pole fades towards the current sky.
// Keep the old sampler budget and read both times only around twilight.
export const clearCoat = `
uniform sampler2D gloss;
uniform vec4 horizon,nearHorizon;
vec3 lightProbe(vec3 ray,float blur){
  vec2 polar=vec2(.5+atan(ray.x,-ray.z)*.159154943,
                   clamp(.5+.318309886*asin(clamp(ray.y,-1.,1.)),.021,.979));
  vec2 uv=(polar*vec2(.961538462)+.019230769)*.25;
  // The upper two rows are daytime. Guard bands are resampled
  // along with the tiles on smaller devices.
  float level=min(max(.0,blur-.785),log2(float(textureSize(gloss,0).x)*.00625));
  float night=1.-smoothstep(.051,.949,day);
  vec3 image=vec3(.0);
  for(int i=0;i<8;i++){
    float weight=i<4?horizon[i]:nearHorizon[i-4];
    if(weight<.001)continue;
    vec2 at=uv+vec2(float(i%4),float(3-i/4))*.25;
    vec3 light=vec3(.0);
    if(night<.999){
      vec3 noon=textureLod(gloss,at,level).rgb;
      light=noon*noon*(1.-night);
    }
    if(night>.001){
      vec3 late=textureLod(gloss,at-vec2(.0,.5),level).rgb;
      light+=late*late*night;
    }
    image+=weight*light;
  }
  image*=2.56;
  // Remove the old solar glint as the sky changes. Coloured glass,
  // awnings and windows in the captured faces retain their own hue.
  float litSky=smoothstep(.176,.609,image.b)*(1.-smoothstep(.038,.21,image.r-image.b));
  vec3 sky=air(ray);
  float glow=pow(max(.0,dot(sun,ray)),19.)*day*(1.-storm);
  float above=smoothstep(-.153,.485,ray.y);
  float reveal=above*(.071+.713*storm+.316*gold)*litSky;
  reveal=max(reveal,smoothstep(.739,.951,ray.y)*(.33+.517*storm));
  vec3 result=image*mix(vec3(1.),vec3(1.16,.913,.693),gold*day);
  result*=mix(vec3(1.),vec3(.566,.633,.736),storm*day);
  result+=glow*vec3(.224,.205,.153);
  return mix(result,sky,clamp(reveal,.0,.943));
}
`
