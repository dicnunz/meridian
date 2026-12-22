// Apply the same differentiable change of proportions to all surfaces
// of one head, down to the wet lid rim, earpiece and hat. The derivatives
// in .y carry the normals along with the widening and change of profile.
// The shoulder and the free ends of moving hair keep their usual anchors.
export const form = `
vec2 contourEase(float a,float b,float x){
  float t=clamp((x-a)/(b-a),.0,1.);
  return vec2(t*t*(3.-2.*t),6.*t*(1.-t)/(b-a));
}
void individual(inout vec3 p,inout vec3 n,vec4 seed){
  vec2 one=vec2(1.,.0);
  vec2 skull=contourEase(-.057,.006,p.y);
  vec2 jaw=skull-contourEase(.035,.119,p.y);
  vec2 width=one+skull*(.039*seed.w+.014*seed.z)+jaw*(.061*seed.y);
  vec2 height=skull*(.028*seed.x)+jaw*(-.055*seed.z);
  vec2 depth=one+skull*(.024*seed.z)+jaw*(.028*seed.w);
  vec2 chin=jaw*(.0027*seed.x-.0017*seed.y);
  vec2 front=contourEase(.029,.087,p.z);
  vec2 mid=one-contourEase(.006,.036,abs(p.x));
  vec2 bridge=contourEase(.066,.091,p.y)-contourEase(.093,.133,p.y);
  vec2 plane=chin+bridge*(.0034*seed.y-.0011*seed.w)*mid.x;
  float zx=front.x*mid.y*sign(p.x)*bridge.x*(.0034*seed.y-.0011*seed.w);
  float zy=front.x*plane.y+depth.y*(p.z+.008);
  float zz=depth.x+front.y*plane.x;
  float xy=p.x*width.y;
  float yy=1.+height.x+(p.y-.057)*height.y;
  p=vec3(p.x*width.x,p.y+(p.y-.057)*height.x,(p.z+.008)*depth.x-.008+front.x*plane.x);
  n.z/=zz;
  n.x=(n.x-zx*n.z)/width.x;
  n.y=(n.y-xy*n.x-zy*n.z)/yy;
}
`
