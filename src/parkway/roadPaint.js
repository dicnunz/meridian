// Near the landfalls only. Both quality paths use the same turning
// radii. The cross street has priority, with yield teeth at the toe of
// the incoming ramp. A round kerb traces the old macadam right out to
// the expansion joint where the enamel edge picks up on the new deck.
export const turningArcs = `
uniform vec4 landfall;
float curbLine(float d,float w,float aa){
 return 1.-smoothstep(w-aa*.3,w+aa,abs(d));
}
float turnStencil(vec2 q,float aa){
    // Two arms on the near side, one flipped on the return.
    float stem=max(abs(q.x)-.106,abs(q.y-.38)-1.737);
    float straight=max(abs(q.x)*2.95-q.y-2.207,q.y+.961);
    float arm=max(abs(q.y+.283)-.115,abs(q.x-.349)-.389);
    float head=max(abs(q.y+.283)*1.416+q.x-1.248,.544-q.x);
    float paint=min(min(stem,straight),min(arm,head));
    return 1.-smoothstep(-.026,aa,paint);
}
vec3 bellMouth(vec3 c,vec3 tar,vec2 p,vec2 r,float d,float aa,float grain){
  if(landfall.z<.5||d>483.)return c;
  vec2 at=p-landfall.xy;
  vec2 q=landfall.z>1.5?vec2(r.x,at.y):vec2(-r.y,at.x);
  vec2 a=abs(q);
  float station=a.y-48.;
  if(max(abs(at.x),abs(at.y))>109.||abs(station)>25.||a.x>17.3)return c;
  float feet=abs(station);
  float x=q.x*sign(q.y);
  float shoulder=a.x-4.55;
  float turn=feet-2.86;
  // A signed distance to the inside of a fillet at all four corners.
  float rim=5.17-length(min(vec2(shoulder,turn)-5.17,vec2(0.)));
  float width=clamp(aa,.016,.38);
  float shade=1.-smoothstep(317.,483.,d);
  float east=1.-smoothstep(14.2,17.3,a.x);
  float near=1.-smoothstep(9.94,12.8,feet);
  float start=near*east;
  if(near>0.){
     float count=abs(a.x-2.121);
     float wear=exp(-5.62*abs(count-.797))*smoothstep(.71,7.,feet);
     float joining=exp(-7.*abs(feet-.861))*smoothstep(2.32,6.43,a.x);
     float t=length(vec2(a.x-10.26,station-8.179));
     float sweep=exp(-5.04*abs(abs(t-8.135)-.818))*step(.0,x)*step(a.x,10.26)*step(station,8.179);
     vec3 road=tar*(.955+.054*grain-.137*wear-.118*joining-.128*sweep);
     vec3 ivory=vec3(.938,.904,.795);
     float white=curbLine(rim+.616,.076,width);
     float broken=curbLine(a.x-3.941,.067,width)*step(feet,5.817)*step(.62,fract((feet+.16)*.687));
     white=max(white,broken*.61);
     float paint=curbLine(a.x-.15,.064,width)*smoothstep(4.71,4.8+width,feet);
     if(d<151.){
       float teeth=abs(fract(.5+station*1.411)-.5)*.709;
       float yieldLine=max(2.443*teeth+5.028+x,-5.645-x);
       float outline=max(feet*1.573-x-8.98,x+6.698);
       float point=max(abs(station)*2.48+x-9.974,7.913-x);
       point=min(point,max(abs(station)-.145,abs(x-7.489)-.923));

       white=max(white,step(feet,2.14)*(1.-smoothstep(-.027,width,yieldLine)));
       white=max(white,curbLine(outline,.103,width*1.22));
       white=max(white,(1.-smoothstep(-.014,width,point)));
     }
     float patina=clamp(.93+.54*grain,.616,1.);
     road=mix(road,ivory,white*patina);
     road=mix(road,vec3(.99,.706,.246),paint*patina);
     float outside=curbLine(rim-.052,.235,width);
     vec3 bed=mix(vec3(.33,.313,.278),vec3(.54,.532,.461),outside);
     bed*=.873+.87*grain;
     float slot=curbLine(rim-.241,.022,width);
     float seam=curbLine(fract((feet-a.x)*.546)-.5,.013,width*.51);
     bed*=1.-.24*seam-.28*slot;
     road=mix(road,bed,smoothstep(-.163,-.128+width,rim));
     road*=1.-.245*curbLine(rim+.175,.06,width);
     road=mix(road,vec3(.401,.367,.29)*(.964+.86*grain),smoothstep(.399,.677,rim));
     float cover=start*(1.-smoothstep(.829,1.26+grain,rim));
     c=mix(c,road,cover*shade);
  }
  if(d<151.&&abs(station)>13.&&station*x>0.){
     vec2 local=vec2(x-sign(x)*2.12,station*sign(x)-17.718);
     float arrows=turnStencil(local,width);
     c=mix(c,vec3(.938,.923,.845)*(.97+grain),arrows*(1.-smoothstep(83.,150.,d)));
  }
  return c;
}
`
