export const trafficMarks=`
float wetLine(float at,float halfWidth,float aa){
 float cover=smoothstep(-aa,aa,halfWidth-abs(at));
 return cover*lim(halfWidth/max(.00001,aa));
}
// Paint and joint sealer on the cast apron. The sealer sits in the
// grooves after the finish has worn away under the loading-bay tyres.
void apronFinish(vec3 p,vec3 N,float texel,float height,float stain,inout vec3 dye,
                inout float rough,inout vec3 mapped,inout float water){
 vec2 uv=p.xz;
 float aa=min(.51,max(.00124,texel*2.77));
 vec2 sector=vec2(5.301,5.012);
 vec2 groove=(fract((uv-vec2(-.461,25.372))/sector+.5)-.5)*sector;
 float near=1.-smoothstep(.031,.148,aa);
 float mid=1.-smoothstep(.047,.38,aa);
 float pores=crease(uv*62.16);
 float chip=crease(uv*124.49);
 float drift=crease(uv*1.216);
 float wetPatch=crease(uv*.371+vec2(0.,.13)*drift);
 float mortar=min(abs(groove.x),abs(groove.y));
 float cut=wetLine(mortar+.009*(pores-.5),.012,aa);
 float edge=wetLine(mortar,.056,aa);
 float specks=mid*(pores*.57+chip*.43-.5);
 float weather=.43*drift+.382*wetPatch+.174*stain+.16*specks;
 float mineral=smoothstep(.337,.748,weather);
 dye*=.921+.201*wetPatch+.174*specks;
 dye*=1.-.396*cut-.117*edge;
 vec3 sand=vec3(.567,.504,.426);
 float skid=abs(abs(uv.x-4.73)-1.58-.16*sin(uv.y*.773));
 float wheel=1.-smoothstep(.057,.251,abs(skid-.756));
 float track=wheel*smoothstep(.21,.618,weather);
 // The turn from the loading bay leaves a second pair of arcs.
 float turn=abs(length((uv-vec2(-4.728,40.16))*vec2(1.022,1.081))-8.297);
 track=max(track,wetLine(turn-.86,.144,aa+.131)*smoothstep(.153,.72,wetPatch)*
   (1.-smoothstep(36.813,40.473,p.z))*smoothstep(-8.,-2.,p.x));
 float wear=.03*near+.19*track;
 dye=mix(dye,sand,.028+mineral*.13)*(1.-wear);
 float mark=.0;
 if(p.z<36.4&&p.x<-.62){
   // Three visitor stalls, recessed from the hoist. The passage
   // next to them belongs to the outgoing pipe trolley.
   float first=p.x+11.212;
   float stall=clamp(floor(first/2.941+.5),.0,3.);
   float line=wetLine(first-2.941*stall,.043,aa);
   mark=line*(1.-smoothstep(2.674-aa,2.674+aa,abs(p.z-30.019)));
   float shoulder=1.-smoothstep(4.444-aa,4.444+aa,abs(p.x+6.802));
   mark=max(mark,shoulder*wetLine(p.z-27.379,.047,aa));
   if(first<-.108&&first>-2.85){
     float fill=wetLine(mod(uv.x+uv.y,.891)-.445,.064,1.414*aa);
     fill*=1.-smoothstep(3.847-aa,3.847+aa,abs(p.z-31.221));
     mark=max(mark,fill*.897);
   }
 }
 if(p.z>40.5&&p.z<50.48){
   float u=abs(p.x-4.729);
   float shoulder=wetLine(u-4.296,.059,aa)*(1.-smoothstep(44.334,50.612,p.z));
   float yieldLine=wetLine(p.z-42.389,.132,aa)*(1.-smoothstep(1.79-aa,1.79+aa,abs(p.x-6.832)));
   mark=max(mark,max(shoulder,yieldLine));
 }
 float intact=smoothstep(.235,.527,.406*stain+.39*drift+.328*height+specks*.641-.11*track);
 float weight=mark*intact*(1.-cut*.88);
 vec3 paint=mix(vec3(.903,.863,.716),vec3(.972,.719,.264),step(p.x,-11.253));
 dye=mix(dye,paint*(.862+.19*pores),.867*weight);
 float wet=smoothstep(.591,.721,.511*wetPatch+.302*drift+.209*(1.-height)+.26*storm-.023*edge);
 if(p.z>40.37)wet*=.287+.647*storm;
 water=max(water,wet);
 rough=mix(rough,.183+.19*stain,wet);
 mapped=normalize(mix(mapped,N,wet*.936));
 dye*=1.-wet*.314;
}
`
