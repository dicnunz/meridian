import { common, tent } from './bearings.js'
// All generated surfaces use metre UVs, including decorative mouldings.
// Keep motion in object space, around a true bearing, before the world
// wraps around the station's axis. A single instance stream per design.
const move = `
attribute vec4 anchor;
attribute vec4 crank;
attribute vec3 livery;
uniform vec4 fairTime;
const vec3 grounds=vec3(${common.x},0.,${common.z}.);
vec3 turnPart(vec3 q){
   vec2 p=crank.xy;
   if(anchor.w<.5)return vec3(mat2(p.x,p.y,-p.y,p.x)*q.xy,q.z);
   if(anchor.w>1.5){
      float c=cos(crank.z),s=sin(crank.z);
      q.yz=mat2(c,s,-s,c)*q.yz;
   }
   return vec3(dot(q.xz,p),q.y,dot(q.xz,vec2(-p.y,p.x)));
}
vec3 midway(vec3 p){return turnPart(p*crank.w)+anchor.xyz+grounds;}
`
const vary = `
varying vec3 objectPoint;
varying vec2 faceUv;
varying vec3 curved;
flat varying vec4 faceForm;
flat varying vec4 colour;
flat varying float section;
`
export const vertex =
  move +
  vary +
  `
attribute vec4 facet;
attribute vec4 tint;
attribute vec3 roundNormal;
void main(){
   faceForm=vec4(facet.xy/1024.,facet.z/4096.,facet.w);
   faceUv=uv;
   vec3 c=tint.rgb;
   float material=tint.a;
   if(material<-.5){
      if(material> -1.5){c*=livery;material=.0;}
      else if(material> -2.5){
         material=10.;
         faceUv+=vec2(mod(crank.z,12.)*128.,-floor(crank.z/12.)*64.)/2048.;
      }else if(material> -3.5){c*=livery;material=5.;}
      else if(material> -4.5){c*=livery;material=13.;}
      else if(material> -5.5){c*=livery;material=14.;}
      else{
         material=11.;
         if(tint.a> -6.5)
            faceUv+=vec2(mod(crank.z,4.)*256.,-mod(floor(crank.z/4.),2.)*160.)/2048.;
         else if(tint.a> -7.5)
            faceUv+=vec2(mod(crank.z,4.)*512.,-floor(crank.z/4.)*160.)/2048.;
         else if(tint.a> -8.5)
            faceUv+=vec2(mod(crank.z,8.)*256.,-floor(crank.z/8.)*320.)/2048.;
         else
            faceUv+=vec2(mod(crank.z,4.)*512.,-floor(crank.z/4.)*80.)/2048.;
      }
   }
   colour=vec4(c,material);
   section=crank.z;
   objectPoint=position;
   curved=turnPart(roundNormal);
   project(midway(position));
}
`
export const fragment =
  vary +
  `
uniform sampler2D fairType;
uniform sampler2D asphalt_02;
void main(){
   float k=colour.w;
   vec3 rgb=colour.rgb;
   float d=length(vPos);
   if(casting){finish(vec3(.0),1.);return;}
   vec3 ray=vPos/max(.0001,d);
   vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
   float angle=vPos.x/(R-eye.y);
   if(dot(curved,curved)>.03)n=normalize(curved+angle*vec3(-curved.y,curved.x,.0));
   if(dot(n,ray)>.0)n=-n;
   vec3 r=reflect(ray,n);
   float face=clamp(-dot(ray,n),.0,1.);
   float sunward=dot(n,sun);
   float bright=max(.0,sunward);
   float scuff=1.-smoothstep(15.,69.,d);
   float ao=.972;
   float silk=.134;
   float metal=.0;
   float spec=.127;
   float edge=0.;
   float trim=0.;
   float light=0.;
   vec2 uv=faceUv;
   float wave=0.;
   if(k==10.||k==11.){
      rgb*=texture2D(fairType,uv).rgb;
      silk=.29;
      uv*=1.26;
      if(k==11.)light=.886;
   }else{
      if(faceForm.w>1.5)rgb*=mix(1.,1./max(.391,faceForm.z),.674);
      if(faceForm.w>1.5&&faceForm.w<3.5&&scuff>.0){
         vec2 delta=min(faceUv,faceForm.xy-faceUv);
         vec2 span=max(fwidth(faceUv),vec2(.0001));
         float dist=min(delta.x,delta.y);
         float roll=min(.0034,.102*min(faceForm.x,faceForm.y));
         float bevel=1.-smoothstep(.0,roll+.317*min(span.x,span.y),dist);
         edge=bevel*scuff*(1.-smoothstep(.004,.024,max(span.x,span.y)));
      }
      if(k==1.||k==15.){
          // Polished brass is much warmer on a grazing highlight.
          metal=.93;spec=1.74;silk=.05;
          if(k==15.)light=.47;
      }else if(k==2.){
          metal=.641;spec=.953;silk=.073;
      }else if(k==3.||k==13.){
          spec=.051;silk=.57;
          if(k==13.)light=.095;
      }else if(k==4.){
          vec2 q=faceUv;
          q.y+=.011*sin(4.61*q.x+q.y*9.3)+.017*noise(q*5.);
          vec2 grain=q*vec2(1.43,48.);
          float line=noise(grain)*.296+noise(grain*2.71)*.154;
          rgb*=mix(.96,.702+line,scuff);
          spec=.121;silk=.345;
      }else if(k==5.){
          light=.164;spec=.179;silk=.184;
      }else if(k==6.){
          spec=.218;silk=.215;
          rgb*=.855+.18*noise(uv*5.37);
      }else if(k==7.){
          rgb*=.773+.28*noise(uv*3.671);
          silk=.726;spec=.027;
      }else if(k==8.||k==14.){
          float thread=sin(uv.x*851.)*sin(uv.y*696.);
          float cover=1.-smoothstep(.0008,.004,length(fwidth(uv)));
          rgb*=.924+.126*noise(uv*1.49)+.172*cover*thread;
          silk=.763;spec=.063;
          if(k==14.)light=.493;
      }else if(k==16.||k==17.){
           float loom=.12*noise(uv*12.1)+.04*noise(uv*2.61);
           rgb*=.924+loom;
           if(k==16.){
              vec2 marks=objectPoint.xz*1.881;
              vec2 centre=abs(fract(marks)-.5);
              float gleam=1.-smoothstep(.02,.114,min(centre.x,centre.y)+.28*max(centre.x,centre.y));
              float star=step(.693,hash(floor(marks)))*gleam;
              rgb+=star*vec3(.977,.708,.282);
              light=.319+star;
           }else light=.368;
           spec=.077;silk=.68;
      }else if(k==9.){light=1.241;spec=.31;silk=.113;}
      else if(k==12.){light=.694;silk=.103;}
   }
   if(scuff>.0){
      vec2 q=objectPoint.xy+vec2(.384,.968)*objectPoint.z;
      float tooth=texture2D(asphalt_02,q*1.386).r;
      float wash=noise(q*vec2(3.721,.645));
      float spot=noise(q*vec2(31.43,3.271));
      float exposure=(wash-.49)*.153+.118*(spot-.5)+.144*(tooth-.487);
      rgb*=1.+scuff*exposure;
      // Warm oxidised micro-pits on the steelwork and rivet heads.
      float patina=smoothstep(.769,.861,wash*spot+tooth*.084);
      rgb=mix(rgb,vec3(.47,.213,.105),scuff*patina*(metal*.296+.111));
      silk+=scuff*(.062*wash+.046*(spot-.452));
      ao-=.107*scuff*patina;
      rgb*=1.+.326*edge;
   }
   float shade=direct(vPos);
   float top=smoothstep(-.781,1.,n.y);
   float glaze=pow(1.-face,3.);
   float specPower=mix(457.,13.,clamp(silk*1.34,.0,1.));
   float spot=pow(max(.0,dot(r,sun)),specPower);
   float lightSky=smoothstep(-.137,.331,r.y);
   vec3 sky=mix(vec3(.641,.743,.842),vec3(.379,.493,.653),smoothstep(.35,.91,r.y));
   vec3 grass=vec3(.294,.256,.141);
   vec3 env=mix(grass,sky,lightSky);
   float goldenHour=gold*day;
   vec3 glint=env*mix(vec3(.882),rgb+.387,metal)*(.153+.28*glaze+.357*metal);
   glint*=max(.09,day)*(.52+.48*shade);
   vec3 albedo=lit(rgb*(.716+.148*top+.337*bright));
   albedo*=mix(.638,1.041,shade)*ao;
   // Contrasting warm/cool spill over the underside of the machinery.
   float dark=1.-smoothstep(.042,.861,day);
   float h=vPos.y+eye.y;
   float peak=smoothstep(115.,121.,h);
   float spread=1.-smoothstep(126.,183.,h);
   vec3 yellow=vec3(.992,.651,.371);
   vec3 cyan=vec3(.233,.714,.962);
   float glazeLamp=.51+.26*sin(1.73*clock+section*.912+objectPoint.y*1.162);
   vec3 bounce=mix(yellow,cyan,peak*(.16+.67*glazeLamp));
   float wash=.547*spread+.318*peak;
   albedo+=rgb*(wash+.172*top)*bounce*dark;
   glint+=env*bounce*dark*(.246+.6*metal)*(.71+.28*glazeLamp);
   albedo*=1.-.16*storm;
   vec3 result=albedo+glint*min(.793,spec+.072+.213*glaze+storm*.128);
   result+=((1.-storm)*day*shade)*((spec+.471*edge)*spot+.077*edge)*(1.+.397*goldenHour);
   if(light>.0)result+=rgb*light*mix(vec3(.614,.524,.397),vec3(1.),.532*peak)*(dark+.089);
   result+=passingLights(vPos)*rgb;
   vec3 stage=vPos+eye-vec3(${common.x + tent.x},${tent.y},${common.z + tent.z});
   float roll=length(stage.xz);
   if(roll<12.536&&k!=17.){
      float floorLight=1.-smoothstep(.0,3.64,stage.y);
      float fringe=smoothstep(5.44,9.631,roll);
      float spot=1.-smoothstep(2.1,5.46,abs(stage.x));
      vec3 indigo=vec3(.363,.387,.839);
      vec3 foot=vec3(.849,.521,.366);
      vec3 ring=mix(indigo,foot,.447+.397*sin(5.57*stage.y+roll+stage.z*.619));
      float cloth=k==16.?.396:.162;
      float fall=.34+.511*max(.0,n.y)+.24*abs(n.x);
      vec3 glow=rgb*(ring*fall+spot*vec3(.524,.343,.216))*(1.-.393*fringe);
      result=result*(.274+cloth*day)+glow+.117*floorLight*rgb;
   }
   finish(atmos(result,vPos),1.);
}
`
// As the angular diameter of a bulb drops below a display pixel, keep
// the integral of its radiance rather than flashing it on and off.
const varyBulbs = `
varying vec2 radial;
flat varying vec3 tint;
flat varying vec2 core;
`
export const filaments =
  move +
  varyBulbs +
  `
uniform vec2 pixels;
attribute vec4 circuit;
attribute vec3 volts;
attribute vec2 face;
void main(){
   vec3 p=bend(midway(position));
   float d=length(p);
   vPos=p;
   vec4 h=projectionMatrix*viewMatrix*vec4(p,1.);
   float scale=.5*pixels.y*projectionMatrix[1].y/max(.5,h.w);
   float radius=circuit.x*scale;
   float width=clamp(radius*1.29+.543,.74,3.876)+.592*radius;
   float power=clamp((radius*radius+.032)/(width*width),.013,1.);
   float group=circuit.y;
   float phase=circuit.w;
   float time=fairTime.x;
   float chase=1.;
   vec3 pigment=volts;
   if(group>.5){
      float t=time*.232;
      float rail=mod(crank.z,3.)*2.094;
      float line=t*6.28+rail;
      float phi=crank.z*1.0472+2.88*t;
      float sign1=sin(phi-6.283*phase);
      float sign2=cos(line+3.142*phase);
      float swirl=sin(t*1.121+.478);
      float peak=mix(sign1,sign2,smoothstep(.07,.4,swirl));
      if(group<1.5)chase=.377+.965*smoothstep(-.41,.71,peak);
      else if(group<2.5){
          float pulse=sin(12.5664*phase+2.911*time);
          chase=.597+.578*smoothstep(-.184,.824,pulse);
      }else{
          float pulse=sin(6.2832*phase+line);
          chase=.21+1.23*smoothstep(-.72,.582,pulse);
      }
   }
   float night=1.-smoothstep(.163,.913,day);
   float window=1.-smoothstep(731.,1698.,d);
   tint=pigment*(power*(1.183+2.97*night)*chase*window*(.619+.381*circuit.z));
   radial=face;
   float extent=clamp(width*5.643,3.21,146.);
   core=vec2(extent/width,radius/width);
   gl_Position=h;
   gl_Position.xy+=2.*h.w*face*extent/pixels;
   depth=1.+h.w;
   placeDepth();
}
`
export const lamp =
  varyBulbs +
  `
void main(){
   vec2 q=radial*core.x;
   float a=dot(q,q);
   if(a>32.)discard;
   float disk=1.-smoothstep(core.y*.66,core.y*1.12+.169,sqrt(a));
   float hot=exp2(-1.764*a);
   float veil=.0971/(.941+.482*a);
   float streak=.0521*exp2(-1.587*abs(q.x)-16.301*abs(q.y));
   float taper=1.-smoothstep(.217,.98,dot(radial,radial));
   vec3 tex=tint*(max(disk,hot)+taper*(veil+streak));
   finish(tex,1.);
}
`
