import {waterSurface} from '../swell.js'
import {bendStems} from '../footfall.js'

export const shoot=bendStems+waterSurface+`
attribute vec4 stem;
attribute vec3 dye;
attribute vec2 surfaceCode;
varying vec4 optical;
varying vec3 leafNormal;
varying vec4 leaf;
varying vec2 local;
void main(){
 mat2 turn=mat2(stem.x,stem.y,-stem.y,stem.x);
 float level=stem.z,age=dye.x,part=surfaceCode.x;
 bool floating=stem.w<0.;
 vec3 rel=bend(rooted);
 float d=length(rel);
 float growth=1.-smoothstep(.681,1.,d/dye.z);
 vec3 q=position;
 vec3 n=normal;
 q.xz=turn*q.xz;
 n.xz=turn*n.xz;
 float flex=sin(dot(rooted.xz,vec2(.77,.43))+clock*1.126);
 if(floating){
   bool disk=part>5.5&&part<6.5;
   if(disk){
     float width=.854+.291*age;
     float edge=dot(uv,uv);
     q.xz*=vec2(width,1.06-.074*age);
     q.y=.436*q.y+.045*edge*sin(11.913*uv.x+7.186*uv.y+9.36*age);
     // The leaf touches the water at its central depression. The rim
     // curls a little and may dip under a passing wave.
     q.y-=max(.0,rooted.y-.0048-.0029*age)/level;
     n.xz+=edge*.184*cos(vec2(12.21,9.341)*uv+13.8*age);
   }else{
     float open=mix(.317,1.,day)*(.694+.492*age);
     float bend=.76*sin(position.x*6.21)+.43*cos(position.z*4.14);
     q.y+=length(q.xz)*(.972-open+.164*bend);
     q.xz*=open+.078*bend;
     q.xz+=stem.xy*(.161-.246*age)*position.y;
   }
   q*=level;
   vec3 wave=lakeAt(rooted.xz+q.xz,stem.w);
   q.y+=wave.z;
   n.xz-=wave.xy*n.y;
   q.y-=(1.-growth)*(level+.013);
   q.xz*=growth;
 }else{
   float t=position.y;
   float twist=cos(dot(position.xz,vec2(22.118,24.87))+.671*t+stem.x*2.731);
   if(part<.5||abs(part-4.)<.5){
     float len=dot(position.xz,position.xz);
     q.xz*=1.+.113*age+.136*sin(3.47*stem.x+t);
     q.y-=len*(.257+age*.692-.191*twist);
   }
   float feed=sin(.474*clock+dot(rooted.xz,vec2(.513,-.237)))+.43*flex;
   float flutter=sin(5.764*t+3.71*clock+dot(rooted.xz,vec2(.491,.26)));
   vec2 breeze=vec2(.794+.281*feed,.193+.261*flex);
   breeze*=.121+.201*storm+.091*feed;
   vec2 wind=breeze+stem.xy*(.083*stem.w+.029*flutter);
   float sway=t*t*stem.w;
   q.xz+=wind*sway+vec2(.061,-.074)*twist*dot(position.xz,position.xz);
   q.y-=min(.614,dot(wind,wind)*.417*sway)*t;
   n.y-=dot(n.xz,wind)*t*1.622;
   q.y*=growth;
   q.xz*=mix(.78,1.,growth);
   q*=level;
   q.y-=.079*(1.-growth);
 }
 vec3 center=rooted+vec3(q.x,0.,q.z);
 center.y+=q.y;
 if(!floating && d<6.)brushAside(center,.966);
 leafNormal=normalize(n);
 float occ=floating?.859+.172*max(.0,position.y):.336+.688*smoothstep(.0,.67,position.y);
 float dry=clamp(age-.132+.147*flex,.0,1.);
 vec3 colour;
 if(part<.5){
   colour=mix(vec3(.278,.417,.135),vec3(.667,.532,.276),dry);
 }else if(part<1.5){
   colour=mix(vec3(.414,.449,.119),vec3(.583,.512,.333),dry);
 }else if(part<2.5){
   colour=mix(vec3(.259,.124,.059),vec3(.467,.302,.178),dry);
 }else if(part<3.5){
   colour=vec3(.742,.619,.36);
 }else if(part<4.5){
   colour=mix(vec3(.151,.414,.14),vec3(.622,.591,.149),dry);
 }else if(part<5.5){
   colour=mix(vec3(.896,.568,.188),vec3(.999,.981,.943),smoothstep(.01,.643,uv.y));
 }else if(part<6.5){
   colour=mix(vec3(.109,.293,.131),vec3(.292,.376,.113),dry);
 }else colour=vec3(.995,.63,.18);
 if(part<1.5||abs(part-4.)<.5||abs(part-6.)<.5)colour=foliage(colour,rooted);
 optical=vec4(colour*occ*dye.y*surfaceCode.y,part);
 leaf=vec4(d,center.y,age,stem.x*11.846+stem.y*9.246);
 local=uv;
 project(center);
}
`
export const wetlandLight=`
varying vec4 optical;
varying vec3 leafNormal;
varying vec4 leaf;
varying vec2 local;
void main(){
 vec3 albedo=optical.rgb;
 float kind=optical.a;
 vec3 ray=normalize(-vPos);
 vec3 n=normalize(leafNormal);
 n=dot(ray,n)>.0?n:-n;
 float exposure=dot(n,sun);
 float fleck=0.;
 float wet=1.-smoothstep(.011,.208,leaf.y);
 if(leaf.x<26.7){
   float texel=min(1.,length(fwidth(local)));
   if(kind<1.5||abs(kind-4.)<.51){
     float vein=1.-smoothstep(.019,.081+texel,abs(local.x));
     float rib=.5+.5*sin(49.71*local.x+sin(local.y*6.74));
     float dry=noise(local*vec2(4.61,16.3)+.718*noise(local*2.911)+leaf.w);
     float margin=smoothstep(.827,.973,abs(local.x));
     float split=smoothstep(.561,.898,dry+.362*margin);
     albedo*=1.+(.306*vein+.104*(rib-.5)+.263*(dry-.5))*(1.-smoothstep(.018,.26,texel));
     albedo=mix(albedo,albedo*vec3(1.351,.969,.709),split*smoothstep(.31,.696,leaf.z));
   }else if(abs(kind-2.)<.51){
     float nap=noise(local*vec2(13.,263.61));
     albedo*=.881+.248*nap;
     albedo+=vec3(.306,.247,.174)*smoothstep(.587,.939,nap+leaf.z*.224)*smoothstep(.52,.997,leaf.z);
   }else if(abs(kind-5.)<.51){
     float fibre=noise(vec2(local.x*15.131,local.y*1.446)+leaf.w);
     albedo*=.876+.104*fibre+.131*local.y;
     albedo+=vec3(.097,.036,.014)*pow(abs(local.x),3.);
   }else if(abs(kind-6.)<.51){
     float r=length(local);
     float phi=atan(local.y,local.x);
     float mainVein=abs(sin(phi*9.+.816*r*r));
     float rib=smoothstep(.044,.171+texel*2.,r*mainVein);
     float thread=sin(31.*r+mainVein*1.986);
     float lines=clamp(.296*(1.-rib)+.064*thread,.0,.391);
     float fade=1.-smoothstep(.025,.194,texel);
     float freckle=noise(local*18.368+leaf.w);
     albedo*=1.+fade*(lines+.173*(freckle-.5)+.026*thread);
     float rim=smoothstep(.821,.976,r+.194*(freckle-.5));
     albedo=mix(albedo,albedo*vec3(1.63,1.391,1.181),rim*fade);
     vec2 seed=floor(local*9.051+leaf.w);
     float chance=hash(seed);
     vec2 jitter=vec2(hash(seed+12.291),hash(seed+2.288))-.5;
     vec2 drop=fract(local*9.051+leaf.w)-.5+jitter*.63;
     float width=.036+.114*hash(seed+.248);
     if(chance>.792&&dot(drop,drop)<width*width){
        vec3 normalDrop=normalize(n+vec3(drop.x,0.,drop.y)/width);
        albedo+=.131*(1.-smoothstep(.05,.922,length(drop)/width));
        fleck=fade*.65*pow(max(.0,dot(normalDrop,normalize(ray+sun))),76.);
        albedo*=1.-.152*fade;
     }
     float damage=noise(local*17.116+leaf.w*1.264)+.273*noise(local*76.+leaf.w*.83);
     albedo=mix(albedo,albedo*vec3(1.32,.716,.443),smoothstep(.943,1.136,damage)*fade*leaf.z);
   }
 }
 float glow=pow(max(.0,-dot(ray,sun)),3.45);
 float transmit=kind>1.5&&kind<3.5?.247:.991;
 float over=smoothstep(.013,.244,-exposure);
 float white=pow(max(.0,dot(n,normalize(ray+sun))),mix(27.,96.,wet));
 float visibility=direct(vPos);
 float radiant=(.823+.31*max(.0,exposure)+transmit*over*(.303+glow*.743));
 vec3 c=lit(albedo*mix(1.,radiant,day*(1.-.872*storm)));
 c+=vec3(1.,.93,.841)*(fleck+white*(.114+.347*wet))*day*(1.-storm);
 finish(atmos(c*visibility,vPos),1.);
}
`
