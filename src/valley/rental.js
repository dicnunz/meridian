// Thin obstructions between the glass and the contents of a rented room.
// Use a per-pane id for the casement, a per-flat id for the occupants
// and one finish for the owner of the building. Distinct parallax planes
// prevent a roller shade or a pot on the sill from sliding on the glass.
export const tenancy = `
float softShape(vec2 p, vec2 r,float s){
 vec2 k=abs(p)-r;
 return 1.-smoothstep(-s,s,max(k.x,k.y));
}
vec3 dressing(vec3 room,vec2 q,vec2 slope,vec2 pane,vec2 owner,
              float office,float shop,float choice,float turn,float d,float lod){
 vec2 household=owner+floor((pane-owner)*vec2(.334,.999)+.213);
 float a=hash(household+166.29),b=hash(household+27.673);
 float tint=hash(pane+231.04);
 float useful=1.-smoothstep(98.,157.,d);
 // Wall wash from the street and the incandescent/firefly colour of
 // different lamps. Persists beyond the distance of the thin features.
 vec3 temper=mix(vec3(1.13,.934,.811),vec3(.817,.991,1.112),b);
 temper=mix(temper,vec3(.963,1.016,.928),.419*a);
 float daylight=clamp(.406+.732*a+.397*tint,.414,1.23);
 room*=mix(temper*daylight,vec3(.858+.251*tint),shop*.932);
 if(useful<.01||shop>.5)return room;
 float softness=clamp(.006+.0025*lod*lod,.006,.082);
 vec2 p=q+.108*slope;
 float sheer=hash(pane+262.32);
 float fabric=hash(owner+59.86);
 // Flush vinyl blinds, with their draw bar, tapes and the shadow cast
 // onto the return wall. Cloth-backed shades soften the light at night.
 if(a<.293+.24*office&&sheer>.148){
  float valance=mix(.092,.79,sheer)+.045*(turn-.5);
  float bar=1.-smoothstep(.004,.019+softness,abs(p.y-valance));
  float inside=smoothstep(valance-softness,valance+softness,p.y);
  float tape=1.-smoothstep(.002,.007+softness,abs(abs(p.x-.5)-.27));
  float textureBand=.067*cos(p.y*264.+a*4.3)*(1.-smoothstep(.69,1.44,lod))*step(.3,b);
  vec3 shade=mix(vec3(.801,.722,.576),vec3(.653,.701,.674),fabric);
  shade*=.873+textureBand-.241*tape-.303*bar;
  shade*=.763+.185*smoothstep(.18,.85,p.x);
  room=mix(room,shade,clamp(inside*.919+bar*.664,.0,.96)*useful);
 }else if(a>.716&&office<.5){
  // Fabric bunches at the ties, wrapped round a recessed curtain rail.
  float side=step(.5,p.x);
  float sep=.018+.205*tint+.089*sin(p.y*4.393+.182);
  float border=abs(p.x-.5)-sep-.086*side;
  float fold=cos((p.x+side*sep*.331)*75.+turn*6.);
  float weight=smoothstep(-softness,softness,border);
  float brightness=.732+.219*fold*(1.-smoothstep(.87,2.24,lod));
  vec3 dyed=mix(vec3(.126,.291,.318),vec3(.471,.246,.138),b);
  vec3 cloth=mix(dyed,vec3(.796,.77,.713),step(.27,tint));
  room=mix(room,cloth*brightness,weight*useful*(.757+.196*turn));
 }
 #ifndef ECONOMY
 if(tint>.569&&d<61.){
  // A pot and its leaves are in front of all the drapery.
  vec2 s=q+slope*.051-vec2(.284+choice*.438,.161);
  float w=softShape(s,vec2(.042+.131*s.y,.049),softness);
  float lip=softShape(s-vec2(.0,.042),vec2(.052,.01),softness);
  vec3 pot=vec3(.441,.216,.117)*(.652+.39*smoothstep(-.05,.05,s.x));
  float profile=w;
  s.y-=.043;
  s.x*=1.343;
  vec2 f=vec2(abs(s.x),s.y);
  float leaf=max(1.-smoothstep(.78,1.145,length((f-vec2(.0,.056))/vec2(.014,.083))),
   1.-smoothstep(.64,1.247,length(vec2(dot(f,vec2(.689,-.724)),dot(f,vec2(.724,.689))-.046)/vec2(.017,.066))));
  vec3 ornament=mix(pot+lip*.038,vec3(.087,.188,.083)*(.726+.41*b),leaf);
  room=mix(room,ornament,max(max(profile,lip),leaf)*(1.-smoothstep(29.,61.,d)));
 }
 #endif
 return room;
}
`
