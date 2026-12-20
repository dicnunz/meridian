// Light on the countryside beneath the four orbital railway rings.
// In survey coordinates a deck is a strip with no X endpoints, even
// where the survey wraps. The star turns with the local tangent frame.
import { rings } from './viaduct.js'
export const projectionWindow = {
  receivers: [-301, 2360],
  overhead: [-145, 2214],
  legs: 612,
  above: 1433,
  cables: 898,
  wireLow: 889,
  wireHigh: 1288,
}
const bounds = projectionWindow
const line = (a) => rings[a].toFixed(3)
const mid = (a) => ((rings[a] + rings[a + 1]) * 0.5).toFixed(3)
export const railLight = `
uniform bool viaductShade;
float ringOffset(float z){
  float north=z<${mid(0)}?${line(0)}:${line(1)};
  float south=z<${mid(2)}?${line(2)}:${line(3)};
  return z-(z<${mid(1)}?north:south);
}
float ringSun(){
  // Diffuse light takes over at grazing incidence.
  return .411*day*(1.-.894*storm)*smoothstep(.121,.342,sun.y);
}
float deckLine(float z,float h,float d){
  float tangent=sun.z/max(.294,sun.y);
  float axis=z+tangent*(1030.-h);
  float penumbra=5.97+.0081*max(.0,1030.-h)*abs(tangent)+min(34.,d*.000714);
  float width=53.+19.*abs(tangent);
  return (1.-smoothstep(width-penumbra,width+penumbra,abs(axis)))*(1.-smoothstep(974.,1013.,h));
}
float fromGuideway(vec3 p){
  if(!viaductShade||day<.11)return 1.;
  float z=ringOffset(p.z+eye.z);
  if(z< ${bounds.overhead[0]}.||z>${bounds.overhead[1]}.)return 1.;
  float h=R-length(vec2(p.x,R-eye.y-p.y));
  return 1.-ringSun()*deckLine(z,h,length(p));
}
`
// Project the splayed legs and footings to the receiver's own height.
// The Z sweep picks at most one support. Only its immediate vicinity
// needs the foundation elevation. Softness increases with occluder height.
export const railSpan = `
float piersAt(vec2 p,float h,float d){
  if(!viaductShade||day<.11)return 1.;
  float z=ringOffset(p.y);
  if(z< ${bounds.receivers[0]}.||z>${bounds.receivers[1]}.)return 1.;
  float amount=ringSun();
  if(amount<.003)return 1.;
  h=max(.0,h);
  float mask=deckLine(z,h,d);
  vec2 fall=sun.xz/max(.294,sun.y);
  float stretch=R/(R-.5*(h+1030.));
  fall.x*=stretch;
  float along=z/-fall.y;
  float pole=round((p.x+along*fall.x-.5*X)/ (2.*X));
  float cx=(2.*pole+.5)*X;
  float u=p.x-cx;
  float edge=abs(u+along*fall.x);
  #ifndef ECONOMY
  // The four six-metre stays converge on the pylons. Project their
  // actual endpoints. Keep a soft half-tone as they become subpixel.
  if(edge<${bounds.cables}.&&d<7612.&&h+along>${bounds.wireLow}.&&h+along<${bounds.wireHigh}.&&mask<.991){
    vec2 start=fall*(1149.-h),end=fall*(1012.-h);
    vec2 delta=vec2(u,z);
    float aa=5.61+.0017*d;
    float fade=.64*(1.-smoothstep(2262.,7608.,d));
    for(int j=-1;j<=1;j+=2){
      vec2 foot=end+vec2(.5*X*float(j),.0);
      float a=shadePost(delta-vec2(.0,43.),start,foot,2.98,aa);
      float b=shadePost(delta+vec2(.0,43.),start,foot,2.98,aa);
      mask=max(mask,fade*max(a,b));
    }
  }
  #endif
  if(edge<${bounds.legs}.&&h+along<${bounds.above}.&&mask<.996){
    vec2 here=vec2(u,z);
    float base=max(.0,elevation(vec2(cx,p.y-z)).x);
    float dy=base-h;
    float px=clamp(.00076*d,.12,22.);
    float v0=max(.0,dy-228.),v1=dy+68.;
    if(v1>.0)mask=max(mask,sunBox(here+fall*v0,vec2(82.,204.5),fall*(v1-v0),px+.8));
    if(v1+20.>.0)mask=max(mask,sunBox(here+fall*max(v1,.0),vec2(65.5,190.),fall*20.,px+1.03));
    float total=1030.-base;
    float lower=max(h,base+68.);
    float b=mix(143.,34.,(lower-base+54.)/(total+54.));
    for(int side=-1;side<=1;side+=2) {
      float k=float(side);
      vec2 foot=here+fall*(lower-h)-vec2(.0,b*k);
      vec2 crown=here+fall*(1030.-h)-vec2(.0,34.*k);
      float spread=px+2.+.006*max(.0,along);
      float part=sunBox(foot,vec2(27.5),crown-foot,spread);
      mask=max(mask,part);
      #ifndef ECONOMY
      vec2 strut=here+fall*(1030.-h)-vec2(.0,52.9*k);
      mask=max(mask,sunBox(strut,vec2(24.5,17.5),fall*119.,px+10.));
      #endif
    }
    float waist=dy+.32*total-12.;
    float neck=dy+.73*total-12.5;
    if(waist> -24.)mask=max(mask,sunBox(here+fall*waist,vec2(45.5,121.5),fall*24.,px+4.2));
    if(neck> -25.)mask=max(mask,sunBox(here+fall*neck,vec2(40.5,82.),fall*25.,px+6.8));
    mask=max(mask,sunBox(here+fall*(972.5-h),vec2(59.,81.),fall*43.,px+8.));
  }
  return 1.-amount*mask;
}
float civilShade(vec2 p,float h,float d){
  return min(groundShadow(vPos),piersAt(p,h,d));
}
`
