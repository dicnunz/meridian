// Cast bronze cases around opal glass. Short hour hand and long minute
// hand share local solar time with the station, including manual rewinds.
export const dial = `
uniform float civicHour;
float brassHand(vec2 v,float hour,float len,float width,float aa){
   vec2 dir=vec2(sin(hour),cos(hour));
   float t=dot(v,dir),w=abs(dot(v,vec2(dir.y,-dir.x)));
   float shape=max(w-width*(1.26-.72*t),max(t-len,-t-.119));
   return 1.-smoothstep(-aa,aa,shape);
}
void longHand(vec2 st,inout vec3 c,inout vec3 shine) {
   vec2 v=st*2.-1.;
   float r=length(v);
   float aa=max(.001,length(fwidth(v))*.49);
   float inside=1.-smoothstep(.922-aa,.922+aa,r);
   float dialAngle=atan(v.x,v.y+1.e-6);
   float hr=abs(fract(1.90985932*dialAngle+.5)-.5);
   float minute=abs(fract(9.54929658*dialAngle+.5)-.5);
   float hourMark=max(hr*.46-.034,abs(r-.782)-.093);
   float tick=max(minute*.091-.0077,abs(r-.858)-.022);
   float etch=(1.-smoothstep(-aa,aa,tick))*(1.-smoothstep(.009,.032,aa));
   float stamp=(1.-smoothstep(-aa,aa,hourMark))*(1.-smoothstep(.032,.118,aa));
   float minuteHand=brassHand(v,6.2831853*fract(civicHour),.748,.024,aa);
   float hours=brassHand(v,.52359878*civicHour,.502,.039,aa);
   float casting=max(stamp,max(minuteHand,hours));
   float stud=1.-smoothstep(.069-aa,.069+aa,r);
   float band=1.-smoothstep(.016-aa,.016+aa,abs(r-.958));
   float pinstripe=1.-smoothstep(.003-aa,.004+aa,min(abs(r-.654),abs(r-.891)));
   float wedge=abs(fract(1.27323954*dialAngle+.5)-.5);
   float compass=(1.-smoothstep(.0,.021+aa,r-.429+.952*wedge))*(1.-smoothstep(.011,.055,aa));
   vec3 polished=vec3(.87,.648,.279);
   vec3 brass=mix(vec3(.215,.137,.06),polished,band);
   vec3 ivory=vec3(1.,.932,.78)*(1.-.16*r*r);
   vec3 opal=mix(ivory,vec3(.559,.343,.153),max(etch,.53*pinstripe));
   opal*=1.-.186*compass;
   opal=mix(opal,vec3(.064,.079,.104),casting);
   c=mix(brass,opal,inside);
   c=mix(c,polished,stud);
   shine+=mix(.69,.14,day)*vec3(1.,.794,.515)*inside*(1.-max(casting,stud))*(1.-.57*etch);
}
`
