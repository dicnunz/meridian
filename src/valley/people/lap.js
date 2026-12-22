// Only a bent pair of knees makes a lap. Raising one leg to step
// over a kerb must leave the weight of the hem on the pelvis.
export function seatedFold(joints) {
  const k = Math.max(joints[3].elements[5], joints[6].elements[5])
  const s = Math.min(1, Math.max(0, (0.581 - k) / 0.294))
  return s * s * (3 - 2 * s)
}
// Rotate the loose cloth from the vertical onto the upper thighs.
// This correction lives after the two-bone skin, in the frame of
// the pelvis, so both halves of the hem settle at the same height.
export const lap = `
float sitFold(inout vec3 p,vec3 origin,float bend){
 vec3 v=p-origin;
 float x=abs(v.x), y=v.y;
 float front=smoothstep(-.021,.074,v.z);
 float side=smoothstep(.129,.194,x);
 float centre=smoothstep(.0,.091,x);
 float cap=.105+.012*centre-.064*side;
 float d=cap-y;
 float lift=.5*(d+sqrt(d*d+.00043))*front;
 p.y+=.854*lift*bend;
 p.z+=.309*lift*bend;
 p.x+=.0072*sign(v.x)*smoothstep(.107,.173,x)*(1.-smoothstep(.045,.16,y))*bend;
 p.z-=.003*(1.-smoothstep(-.083,-.02,v.z))*(1.-smoothstep(-.003,.117,y))*bend;
 return bend*front*smoothstep(-.052,.029,d);
}
bool looseHem(float j,float tag,float y){
 return tag>=15.&&tag<15.09&&(j<=1.||j==3.||j==6.)&&y>-.183&&y<.242;
}
`
