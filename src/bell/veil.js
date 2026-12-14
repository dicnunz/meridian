// The light hall and the solid city silhouette share a deterministic
// screen mask. At any given sample at most one of them can be seen.
// The glass, iron, stone and street views all use the same thresholds.
const cityLimits = [
  [159, 242],
  [112, 197],
]
export const transition = (fast) => cityLimits[+!!fast]
export const handover = `
float conservatory(vec3 offset){
  float d=length(offset);
  float a=fast?smoothstep(112.,197.,d):smoothstep(159.,242.,d);
  float sampleValue=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  return sampleValue-a;
}
`
