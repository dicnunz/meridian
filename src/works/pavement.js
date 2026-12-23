import {ringSource} from '../valley/cloudburst.js'
import {shelter} from './rainCover.js'
import {shoreline,porte,length as L} from './bounds.js'
import {front,span,lipZ,columnZ} from './portico.js'
import {receiving} from './dockplan.js'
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
 #ifndef POLISHED
 float wet=smoothstep(.591,.721,.511*wetPatch+.302*drift+.209*(1.-height)+.26*filmDamp-.023*edge);
 if(p.z>40.37)wet*=.287+.647*storm;
 water=max(water,wet);
 rough=mix(rough,.183+.19*stain,wet);
 mapped=normalize(mix(mapped,N,wet*.936));
 dye*=1.-wet*.314;
 #endif
}
#ifdef POLISHED
#ifndef TEST_PLANT
${shelter}
${ringSource}
#endif
float washCover(vec2 p,vec2 center,vec2 radius,float warp){
 vec2 d=abs(p-center)-radius;
 return 1.-smoothstep(-.361,.271,max(d.x,d.y)+warp);
}
void wetQuay(vec3 p,vec3 N,vec2 dx,vec2 dy,float height,float stain,
             float d,inout vec3 dye,inout float rough,inout vec3 mapped,inout float water,inout float ao){
 vec2 uv=p.xz;
 float aa=clamp(max(length(dx),length(dy))*3.9,.00045,.12);
 float reach=1.-smoothstep(.006,.061,aa);
 float granules=crease(uv*117.29);
 float grit=crease(uv*69.671+2.477);
 float marks=crease(uv*10.71+.352*stain);
 float dust=reach*(.562*granules+.438*grit-.5);
 float curve=crease(uv*vec2(.737,.42)+marks*.159);
 float polish=crease(uv*vec2(1.31,2.943)+.743*curve);
 float warp=.029*(stain-.6)+.196*(polish-.5)+.091*dust;
 float canopy=washCover(uv,vec2(${front},${(lipZ-L)*.5}),vec2(${span+.282},${(-L-lipZ)*.5}),warp);
 float civic=washCover(uv,vec2(${porte.x},${L+1.71}),vec2(${porte.width*.5},1.681),warp);
 float hoist=washCover(uv,vec2(${receiving.x},${receiving.z}),vec2(${receiving.half},${receiving.run}),warp);
 float dry=max(hoist,max(canopy,civic));
 float outfall=length(vec2(abs(p.x)-8.6,p.z+26.109));
 float posts=length(vec2(abs(p.x-${front})-${span+.229},p.z-(${columnZ+.394})));
 float drive=length(uv-vec2(9.051,25.974));
 float grate=min(outfall,min(posts,drive));
 float near=1.-smoothstep(.166,.924,grate+warp);
 float sediment=smoothstep(.278,.691,.434*curve+.387*polish+.167*stain+.224*dust);
 float mineral=1.-smoothstep(.294,.941,grate+.121*sediment+warp);
 float tide=smoothstep(29.731,31.923,-p.z+warp);
 float seam=.0;
 if(p.z<25.206){
   vec2 stepSize=p.z<-25.?vec2(2.706,3.154):vec2(3.266,3.691);
   vec2 g=(fract((uv-vec2(.961,-25.23))/stepSize+.5)-.5)*stepSize;
   float gap=min(abs(g.x),abs(g.y));
   seam=wetLine(gap+.0043*dust,.0068,aa);
   float shoulder=wetLine(gap,.041+.02*(marks-.5),aa);
   dye*=vec3(.83,.896,.934)*(.839+.301*polish+.317*dust);
   dye*=1.-.447*seam-.153*shoulder;
   ao*=1.-.23*seam;
 }
 float run=max(tide,lim(.641*mineral+.743*near));
 float bed=lim(.527*sediment+.217*marks+.198*stain+.384*run);
 float rust=lim(near*(.427+.592*sediment));
 dye*=mix(vec3(.839,.858,.831),vec3(.57,.411,.268),rust);
 dye*=.932+.181*stain+.152*dust;
 float trail=smoothstep(.322,.792,bed+.168*dust);
 float damp=lim(filmDamp*(1.-.861*dry+.179*trail)+.264*run);
 float pool=.519*curve+.178*polish+.149*stain+.236*(.653-height)+.067*dust+.116*seam;
 float basin=pool+.14*run+.314*damp-.263*dry;
 float fill=smoothstep(.576,.729,basin);
 float soaked=lim(.618*damp+.284*trail+.294*run);
 dye*=1.-.277*soaked-.172*fill;
 water=lim(.288*soaked+.857*fill);
 rough=mix(rough,.383+.161*stain,soaked);
 rough=mix(rough,.086+.093*marks,fill);
 vec3 fresh=normalize(N+vec3(.011*dust,0.,.004*(grit-.61)));
 mapped=normalize(mix(mapped,fresh,lim(.366*soaked+.863*fill)));
 #ifndef TEST_PLANT
 if(filmDamp>.003&&d<27.&&dry<.993){
    vec3 pos=p+vec3(${shoreline.x}.,${shoreline.y},${shoreline.z}.);
    if(!belowPlant(pos)){
       vec3 hit=raindropRing(pos.xz,d);
       mapped=normalize(mapped+vec3(hit.x,.0,hit.y)*(.024+.117*fill));
       dye+=hit.z*vec3(.469,.519,.594);
    }
 }
 #endif
}
#endif
`
