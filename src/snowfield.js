import { summit, observatory } from './receiver.js'
// Ground wear in the snow, shared by both terrain pipelines.
export const snowField = `
float summitTrack(vec2 p,vec2 a,vec2 b){
  vec2 axis=b-a;
  vec2 rel=p-a;
  return length(rel-axis*clamp(dot(rel,axis)/dot(axis,axis),0.,1.));
}
vec3 snowTracks(vec3 base,vec2 p,float grain,float d){
  vec2 q=p-vec2(${summit.x},9375.);
  if(q.x<6.||q.x>391.||q.y>-.1||q.y< -495.||d>920.)return base;
  float road=summitTrack(q,vec2(11.,-44.),vec2(47.,-44.));
  road=min(road,summitTrack(q,vec2(47.,-44.),vec2(61.,-53.)));
  road=min(road,summitTrack(q,vec2(47.,-44.),vec2(96.,-64.)));
  road=min(road,summitTrack(q,vec2(96.,-64.),vec2(345.,-433.)));
  vec2 march=vec2(83.,-123.);
  vec2 v=q-vec2(111.,-85.);
  float j=clamp(round(dot(v,march)/dot(march,march)),0.,3.);
  v-=j*march;
  road=min(road,summitTrack(v,vec2(-15.,21.),vec2(0.,18.)));
  float apron=abs(length(v)-18.47);
  road=min(road,apron);
  float n=.74*noise(q*1.46)+.26*noise(q*.616);
  float drift=road+.75*(n-.45)+grain*.73;
  float mask=1.-smoothstep(2.23,3.18,drift);
  float crush=1.-smoothstep(.116,.487,abs(road-1.173)+.14*(n-.5));
  float ripples=.816+.43*grain+.217*n;
  vec3 compact=vec3(.426,.431,.427)*ripples;
  compact=mix(compact,vec3(.711,.751,.771)*ripples,smoothstep(.36,.7,n+drift*.038));
  compact*=1.-.386*crush;
  float bank=1.-smoothstep(.018,.689,abs(drift-3.07));
  vec3 c=mix(base,compact,mask);
  c*=1.+.11*bank*sign(drift-3.07);
  c*=.627+.373*smoothstep(15.6,17.88,length(v));
  vec2 flood=v-vec2(0.,13.03);
  c+=vec3(.634,.491,.309)*exp(-dot(flood,flood)*.0361)*(1.-day);
  flood=q-vec2(58.24,-50.737);
  c+=vec3(.693,.421,.196)*exp(-.057*dot(flood,flood))*(1.-day);
  return mix(c,base,smoothstep(675.,920.,d));
}
`
export const lamp = `
 if(abs(place.x-(${observatory.x}))<14.&&abs(place.z-9319.)<14.&&abs(place.y-606.8)<5.){
   vec3 q=place-vec3(${observatory.x},603.788,9319.);
   q.xz=mat2(.53777,-.84309,.84309,.53777)*q.xz;
   if(abs(q.x)<10.31&&abs(q.z)<7.111&&q.y<6.27){
     float edge=min(10.-abs(q.x),7.-abs(q.z));
     float ceiling=.859+.163*cos(q.x*1.291);
     float ao=.62+.38*smoothstep(-.57,1.25,min(edge,q.y+.481));
     float panel=exp(-.64*length(q.yz-vec2(1.53,-1.923)))*max(.0,1.-abs(q.x)*.267);
     shadow=mix(shadow,.748,.46)*ao;
     emission+=vec3(1.,.859,.704)*c*ceiling*(.182+.62*(1.-day))*ao;
     emission+=vec3(.07,.226,.251)*panel*(.37+.623*(1.-day));
   }else if(q.z>6.7){
     float spill=exp(-.047*dot(q.xy-vec2(0.,4.),q.xy-vec2(0.,4.)));
     emission+=vec3(.427,.31,.192)*c*(.39+.61*(1.-day))*spill;
   }
 }
`
