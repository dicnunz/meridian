// The backs and returns are part of a box. Intersect any occupied
// furnishings in reverse order. Premultiplied alpha keeps the thin
// silhouettes intact when one shelf becomes just a couple of pixels.
export const rooms = `
uniform sampler2D flats;
vec4 roomCard(float address,float channelIndex,vec2 uv,float lod) {
   vec2 tile=vec2(mod(address,2.)*8.+channelIndex,19.-floor(.5*address));
   return textureLod(flats,(tile+.03125+clamp(uv,.0,1.)*.9375)/vec2(16.,20.),lod);
}
#ifndef ECONOMY
float insideLimb(vec2 q,vec2 a,vec2 b) {
   vec2 v=b-a;
   return length(q-a-v*clamp(dot(q-a,v)/max(dot(v,v),.00001),.0,1.));
}
float visitor(vec2 q,float code,float rate) {
   // The occluder crosses behind the lit counter. Hide the reversal in
   // the side wall. Phase and walking cadence belong to the window.
   float moment=clock*(.039+.024*rate)+code*153.51;
   float phase=fract(moment);
   float side=1.-2.*step(.5,phase);
   float x=3.042*min(phase,1.-phase)-.261;
   q.x=(q.x-x)*3.62*side;
   if(abs(q.x)>.52||q.y>.635)return .0;
   q.y*=3.262;
   float a=moment*51.11,stepx=sin(a);
   float up=.024*cos(a*2.);
   float hip=.897+up;
   vec2 chin=vec2(.079,hip+.537);
   float head=length((q-vec2(.097,hip+.691))*vec2(1.017,.728))-.114;
   float nape=insideLimb(q,vec2(.052,hip+.391),chin)-.073;
   float chest=insideLimb(q,vec2(.049,hip+.376),vec2(.0,hip+.003))-.157;
   float profile=min(head,min(nape,chest));
   for(int j=0;j<2;j++){
     float s=float(1-2*j),l=s*stepx;
     vec2 thigh=vec2(.099+l*.144,.517+up);
     vec2 foot=vec2(.011+l*.289,.091+.157*max(.0,s*cos(a)));
     vec2 elbow=vec2(-.093-l*.162,hip+.106);
     vec2 hand=elbow+vec2(.117-.091*l,-.246-.034*l);
     profile=min(profile,insideLimb(q,vec2(0.,hip),thigh)-.109);
     profile=min(profile,insideLimb(q,thigh,foot)-.076);
     profile=min(profile,insideLimb(q,foot,foot+vec2(.14,-.026))-.061);
     profile=min(profile,insideLimb(q,vec2(.0,hip+.399),elbow)-.063);
     profile=min(profile,insideLimb(q,elbow,hand)-.052);
   }
   return 1.-smoothstep(-.025,.037,profile);
}
#endif
vec3 cutaway(vec2 q,vec2 slope,float address,float turn,float tilt,float r,float choice,float d,float facing,float business,float bustle,float shopGate) {
   vec2 v=slope*4.083;
   float scale=1.+business*(.284*turn-.061);
   q=(q-.5)*scale+.5;
   v*=scale;
   if(tilt>.491){ q.x=1.-q.x;v.x=-v.x; }
   q=clamp(q,vec2(.0),vec2(1.));
   v=mix(vec2(-1.),vec2(1.),step(.0,v))*max(abs(v),vec2(.0001));
   vec2 t=(step(.0,v)-q)/v;
   float f=min(1.,min(t.x,t.y));
   vec2 hit=q+f*v;
   vec2 side=hit;
   float channelIndex=.0;
   if(f<1.){
      if(t.x<t.y){side=vec2(f,hit.y);channelIndex=1.+step(.5,hit.x);}
      else{side=vec2(hit.x,f);channelIndex=3.+step(.5,hit.y);}
   }
   float lod=clamp(log2(max(1.,.0617*d/max(.23,facing))),.0,3.69);
   vec3 surface=roomCard(address,channelIndex,side,lod).rgb;
   if(f>.8501102){
      vec4 back=roomCard(address,5.,q+v*.8501102,lod);
      surface=surface*(1.-back.a)+back.rgb;
   }
   #ifndef ECONOMY
   if(d<92.&&f>.687&&bustle>.614&&r>.718){
      float life=visitor(q+v*.687,tilt,choice);
      vec3 figure=mix(vec3(.094,.065,.061),vec3(.066,.101,.113),turn);
      surface=mix(surface,figure,.883*life*(1.-smoothstep(54.,92.,d)));
   }
   #endif
   if(f>.530002){
      vec4 mid=roomCard(address,6.,q+v*.530002,lod);
      surface=surface*(1.-mid.a)+mid.rgb;
   }
   if(f>.200098&&shopGate<.5&&(business<.5||turn>.268)){
      vec4 nearCard=roomCard(address,7.,q+v*.200098,lod);
      surface=surface*(1.-nearCard.a)+nearCard.rgb;
   }
   if(business<.5){
      // A blind hangs slightly behind the glass. The lowest slat and
      // the two control tapes follow the same projection as the rest.
      vec2 h=q+v*.039;
      if(address>=16.&&address<24.&&r>.284){
         float hem=.812-.556*tilt;
         float exposed=smoothstep(hem-.008,hem+.008,h.y);
         float repeatSlats=fract(h.y*47.+turn);
         float slat=.752+.248*cos(repeatSlats*6.283)*(1.-smoothstep(26.,79.,d));
         float strings=.266*(1.-smoothstep(.004,.009,abs(abs(h.x-.5)-.263)));
         float rail=1.-smoothstep(.009,.016,abs(h.y-hem-.011));
         vec3 blind=vec3(.733,.697,.634)*(slat-strings-.441*rail);
         surface=mix(surface,blind,.688*exposed);
      }else if(address<16.&&choice>.091&&tilt>.391){
         float top=.578-.344*r;
         float lift=top-.094*sin((h.y+.075)*4.721);
         float edge=abs(h.x-.5)-lift;
         float fold=smoothstep(-.009,.009,edge);
         float sheer=abs(sin((h.x+lift*.184)*48.31+tilt));
         vec3 cloth=mix(vec3(.349,.184,.123),vec3(.847,.786,.679),r);
         vec3 pleat=cloth*mix(.811,.567+.433*sheer,1.-smoothstep(42.,83.,d));
         surface=mix(surface,pleat,fold*.826);
      }
   }
   return surface;
}
`
