// The frame stays on the wall, while each desk and light is sampled
// where the viewing ray crosses a plane at its own depth in the room.
export const office = `
// Frame members and sills are anchored to the outer skin. The light
// through the transom remains fixed as objects behind the glass move.
vec3 sash(vec3 c,vec2 q,vec2 padding,vec2 seed,float far,float m,inout vec3 lamp){
  vec2 cell=fract(q);
  vec2 metric=vec2(m==6.?2.85:m==17.?2.23:3.78,3.55);
  vec2 g=(.5-abs(cell-.5)-padding)*metric;
  float edge=min(g.x,g.y);
  float aa=clamp(.00061*far,.0021,.141);
  float close=1.-smoothstep(71.,169.,far);
  float inside=smoothstep(-.006-aa,.006+aa,edge);
  float bevel=1.-smoothstep(.038-aa,.067+aa,abs(edge));
  float full=hash(seed+32.7);
  float line=1.-smoothstep(.027-aa,.036+aa,abs(cell.y-.733)*3.55);
  float z=abs(cell.x-.5);
  float divider=1.-smoothstep(.019-aa,.037+aa,(m==39.?abs(z-.187):z)*metric.x);
  float style=m==17.?.331:m==39.?.913:.681;
  float lead=1.-step(style,hash(seed+9.18));
  float bar=max(lead*line,(m==6.?step(.38,full):1.)*divider)*inside;
  float frame=max(bar,bevel);
  float shadow=.328*exp(-23.*abs(edge))+.118*exp(-5.*abs(g.y));
  vec3 metal=m==39.?vec3(.267,.223,.174):m==6.?vec3(.133,.151,.141):vec3(.121,.146,.162);
  float cap=1.-smoothstep(.01-aa*.71,.017+aa*.81,abs(edge-.036));
  float along=(cell.x>.5?.21:.071)+.12*step(.5,cell.y);
  metal+=along*(cap+.22*frame);
  float streak=noise(vec2(q.x*41.1,q.y*1.976));
  float stains=max(.0,.68-streak)*(.46+storm);
  float side=abs(g.x);
  float drip=(1.-smoothstep(.0,.341,side))*exp(-4.3*abs(g.y))*(1.-inside);
  float soil=.091*noise(q*87.)+.047*noise(q*316.);
  float band=1.-smoothstep(.041-aa,.062+aa,abs(g.y+.092));
  float ledge=band*step(cell.y,.5)*step(-.181,g.x);
  vec3 finish=c*(.964+soil-shadow-1.024*drip*stains);
  finish=mix(finish,metal,min(1.,frame));
  finish=mix(finish,vec3(.483,.481,.456)*(.937+.136*streak),ledge);
  if(rainAir.x>.001&&far<41.){
    vec2 rain=vec2(q.x*115.,q.y*17.+clock*.817);
    float running=pow(noise(rain),7.);
    finish+=vec3(.137,.153,.162)*running*inside*rainAir.x;
  }
  lamp*=mix(1.,(1.-.986*frame)*(1.-shadow-.098*stains)*(.846+.201*full),close);
  return mix(c,finish,close);
}
float rectangleUV(vec2 p,vec2 a,vec2 b,float aa){
   vec2 k=abs(p-a)-b;
   return 1.-smoothstep(-aa,aa,max(k.x,k.y));
}
vec3 fitOffice(vec3 wall,vec2 seed,vec2 windowUV,vec3 slope,float far,inout float lumens){
  float visible=1.-smoothstep(141.,335.,far);
  float aa=.003+.00028*far;
  vec2 v=slope.xy/max(.0001,slope.z);
  vec2 uv=windowUV+.384*v;
  float h=hash(seed+7.032);
  float signX=step(.5,h)*2.-1.;
  uv.x=.5+signX*(uv.x-.5);
  // Dark table edges and a work light. Clip everything at the box sides.
  float desk=rectangleUV(uv,vec2(.653,.267),vec2(.31,.028),aa);
  float leg=rectangleUV(uv,vec2(.399,.133),vec2(.018,.149),aa);
  float lamp=rectangleUV(uv,vec2(.46,.398),vec2(.075,.053),aa)*step(.61,h);
  float arm=rectangleUV(uv,vec2(.46,.333),vec2(.011,.05),aa);
  float screen=rectangleUV(uv,vec2(.728,.396),vec2(.112,.091),aa);
  float plinth=rectangleUV(uv,vec2(.728,.298),vec2(.026,.053),aa);
  float workspace=step(.317,hash(seed+8.9));
  float objects=max(max(leg,desk),max(max(arm,screen),plinth))*workspace;
  vec2 front=windowUV+v*.039;
  float drape=step(.516,h)*smoothstep(.467-.132*h-aa,.48-.132*h+aa,abs(front.x-.5));
  float folds=.732+.201*sin(front.x*169.);
  float panel=rectangleUV(windowUV,vec2(.5,.42),vec2(.004,.482),aa)*step(.71,h);
  float transom=rectangleUV(windowUV,vec2(.5,.748),vec2(.47,.012),aa)*step(.43,hash(seed+4.09));
  float frame=max(panel,transom);
  vec3 c=mix(wall,vec3(.091,.087,.083),objects);
  c=mix(c,vec3(.93,.774,.471),lamp*workspace);
  c=mix(c,vec3(.549,.453,.367)*folds,drape);
  c=mix(c,vec3(.213,.239,.232),frame);
  float energy=mix(.968,.104,objects);
  energy+=lamp*.77*workspace;
  energy=mix(energy,folds*.398,drape);
  lumens*=mix(1.,energy*(1.-.859*frame),visible);
  return mix(wall,c,visible);
}
`
