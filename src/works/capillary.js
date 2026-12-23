// Four packed organic surfaces. UVs are in the tangent frame of the
// masonry. Keep the footprint inside the wrap gutters at sharp angles.
import {M} from './material.js'
import {tail} from './bounds.js'
export const porous=`
#if !defined(STORES) && !defined(SIDING)
void biofilm(vec2 s,vec2 x,vec2 y,vec2 tile,out vec4 hue,out vec4 grain){
 vec2 at=(tile*480.+16.+448.*fract(s))/960.;
 float limit=min(.466667,.011/max(.00001,max(length(x),length(y))));
 hue=textureGrad(worksScan,vec3(at,24.),x*limit,y*limit);
 grain=textureGrad(worksScan,vec3(at,25.),x*limit,y*limit);
}
#ifndef POLISHED
Skin bedSoil(mat3 frame,vec3 view,vec2 st,vec2 x,vec2 y){
 vec4 pigment,ridge;
 vec2 c=st;
 #ifndef ECONOMY
 vec2 uv=vec2(dot(view,frame[0]),dot(view,frame[1]))*.012/(.217+abs(dot(view,frame[2])));
 for(int i=0;i<3;i++){
   vec2 at=(16.+448.*fract(c))/960.;
   float d=textureGrad(worksScan,vec3(at,25.),x*.46667,y*.46667).b;
   c=st+uv*(.413-d);
 }
 #endif
 biofilm(c,x,y,vec2(.0),pigment,ridge);
 vec2 b=(ridge.rg-.499)*1.182;
 float wet=lim(.38+.241*storm+.381*(1.-ridge.z));
 float muted=1.-.282*wet;
 vec3 pigment0=pigment.rgb*vec3(1.33,1.32,1.2)*muted;
 vec3 n=normalize(frame*vec3(b,sqrt(max(.17,1.-dot(b,b)))));
 float roughness=.294+.48*pigment.a-.117*wet;
 return Skin(pigment0*pigment0,n,roughness,.0,.151*wet,.519+.481*ridge.a);
}
#endif

#ifndef POLISHED
// On the original cut faces the nearest free edge is recorded in
// survey metres. The gradient points into the face, even on the
// tapered voussoirs. Work with the silhouette left by the actual cut.
void easedStone(vec3 p,vec3 N,vec2 at,bool brick,float crest,float variation,
     float distance,inout vec3 base,inout vec3 normal,inout float rough,inout float cavity){
 float edge=min(min(setbacks.x,setbacks.y),min(setbacks.z,setbacks.w));
 vec3 dP=dFdx(p),dQ=dFdy(p);
 vec2 dS=vec2(dFdx(edge),dFdy(edge));
 if(edge>.035||distance>37.)return;
 float footprint=max(.00016,length(dS));
 float salt=crease(at*vec2(44.11,37.83)+.267*variation);
 float chip=crease(at*vec2(93.12,71.16)+salt);
 float erosion=smoothstep(.583,.817,chip*.443+.33*salt+.526*(.616-crest)+.163*variation);
 float r=(brick?.0036:.0065)*(.49+.663*salt+.583*chip)+.0121*erosion;
 float reach=.54*footprint;
 float ridge=smoothstep(-reach,.0012+reach,r-edge);
 float outer=1.-smoothstep(.0,r+reach,edge);
 float age=1.-smoothstep(.0064,.038,footprint);
 vec3 tangent=dS.x*cross(dQ,N)+dS.y*cross(N,dP);
 vec3 inward=tangent*inversesqrt(max(1.e-21,dot(tangent,tangent)));
 float across=age*ridge*(.141+.652*outer+.368*erosion);
 normal=normalize(normal-inward*across);
 float pale=ridge*(.274+.271*salt+.372*erosion)*age;
 vec3 quarry=(brick?vec3(.631,.337,.173):vec3(.758,.687,.526))*(.657+.479*chip);
 base=mix(base,quarry,pale);
 rough=mix(rough,.762+.12*salt,ridge*age);
 cavity*=1.-.388*ridge*erosion;
}
#endif
// Humidity follows porous joints and the height of the waterline.
// Mineral tide marks sit above the moss. The lower line is soaked.
// Only the wall in reach of a sill gets the corresponding rain trails.
void seepage(vec3 p,int code,vec3 N,vec2 at,float crest,float bruise,
   float viewDistance,vec3 V,inout vec3 base,inout vec3 normal,inout float rough,
   inout float water,inout float cavity){
 bool brick=code==${M.masonry.id}||code==${M.spall.id};
 bool block=code==${M.stone.id}||code==${M.keystone.id}||code==${M.mire.id};
 bool plaster=code==${M.lime.id};
 vec2 dX=dFdx(at),dY=dFdy(at);
 mat3 axes=plantFrame(N,dFdx(p),dFdy(p),dX,dY);
 if(!brick&&!block&&!plaster)return;
 #ifndef POLISHED
 easedStone(p,N,at,brick,crest,bruise,viewDistance,base,normal,rough,cavity);
 #endif
 float band=abs(p.x-${(tail.left+tail.right)*.5})-${(tail.right-tail.left)*.5};
 float trough=1.-smoothstep(.187,.284,abs(band));
 float face=lim(1.-abs(N.y));
 float sill=smoothstep(9.383,10.28,p.x)*(1.-smoothstep(2.001,2.22,p.y));
 float bloom=1.-smoothstep(-.09,.697,p.y);
 float exposed=smoothstep(25.067,26.132,abs(p.z))+smoothstep(11.13,12.44,p.x);
 float tide=1.-smoothstep(.089,.211,p.y);
 float wall=max(sill*face,bloom);
 float wetBay=trough*tide;
 float strength=max(max(wall,wetBay),.322*lim(exposed));
 #ifndef POLISHED
 // Stone absorbs wash from the lime mortar. The long rust trails on
 // the north elevation begin below the two rain heads and anchor stars.
 vec2 m=vec2(abs(N.x)>.698?p.z:p.x,p.y);
 float atmosphere=smoothstep(25.193,25.51,abs(p.z))+smoothstep(10.558,11.125,abs(p.x));
 float exterior=lim(atmosphere);
 float dose=lim(.113+.645*exterior+.234*sill+.341*bloom+.619*wetBay);
 float air=face*dose*(1.-smoothstep(36.,79.,viewDistance));
 float grade=crease(m*vec2(.417,.783)+.43*bruise);
 float soot=smoothstep(.253,.783,.611*grade+.53*(1.-bruise));
 if(block||plaster)base*=.949-.105*exterior;
 if(air>.04){
   float facing=abs(N.z);
   float nx=abs(p.x);
   float gable=smoothstep(25.123,25.455,-p.z)*facing;
   float drain=min(abs(nx-8.6),abs(nx-8.773));
   float leader=(1.-smoothstep(.023,.312,drain))*gable;
   float stud=(1.-smoothstep(.091,.183,abs(abs(nx-6.768)-1.293)))*gable;
   float corrode=stud*(1.-smoothstep(9.88,9.922,p.y))*smoothstep(.583,5.823,p.y);
   float run=lim(leader+corrode);
   float curl=crease(m*vec2(2.37,.529)+.39*grade);
   vec2 rain=vec2(m.x+.039*(curl-.5),m.y);
   float red=crease(rain*vec2(14.75,1.067)+.145*grade);
   float fleck=crease(m*42.794+.78*curl);
   float streak=smoothstep(.439,.81,.39*curl+.36*red+.421*grade+.11*(.414-crest)+.163*run+.25*(fleck-.513));
   vec3 stain=mix(vec3(.746,.768,.811),vec3(.623,.474,.341),run);
   float fade=lim(air*(.187+.776*streak+.171*soot+.537*run));
   base*=mix(vec3(1.),stain,fade);
   float chalk=smoothstep(.582,.87,.371*(1.-red)+.367*grade+.342*(1.-curl)+.294*(fleck-.538)+.173*(.473-crest));
   base=mix(base,vec3(.641,.577,.472)*(.871+.29*fleck),chalk*air*(.154+.376*grade));
   float wash=lim(air*filmDamp*(.123+.341*streak+.171*grade+.437*run));
   water=max(water,wash*.68);
   base*=1.-.274*wash;
   rough=mix(rough,.271+.23*crest,wash);
   cavity*=1.-.184*fade*soot;
 }
 #ifndef ECONOMY
 if(viewDistance<17.&&dose>.116){
    // Scaling away from the exposed skin leaves a thicker red body
    // on clay, pale coarse aggregate in the stone string courses.
    vec2 field=at*(brick?1.94:1.414)+vec2(.871,3.117);
    float spall=crease(field*.471+bruise*.68);
    float k=smoothstep(.521,.924,spall*.651+.461*dose+.139*soot);
    if(brick)k*=.842;
    k*=1.-smoothstep(10.,17.,viewDistance);
    vec2 q=abs(fract(field)-.5);
    k*=1.-smoothstep(.471,.499,max(q.x,q.y));
    if(k>.02){
       vec3 v=V*axes;
       float s=brick?1.94:1.414;
       vec3 rip=fissure(field,dX*s,dY*s,vec3(v.xy*s,v.z),8.738,k);
       float rim=lim(length(rip.xy)*2.13);
       float split=smoothstep(.009,.136,rip.z);
       float cavityMask=smoothstep(.032,.318,rip.z);
       vec3 exposedBed=brick?vec3(.351,.169,.096):vec3(.418,.352,.267);
       base=mix(base,exposedBed*(.729+.636*crest),.771*split);
       base*=1.-.597*cavityMask+.079*rim;
       cavity*=1.-.613*cavityMask;
       normal=normalize(normal+axes*vec3(rip.xy,0.)*.873);
       rough=mix(rough,.869,split);
    }
 }
 #endif
 #endif
 if(strength<.021)return;
 vec2 pool=at*vec2(.532,.327);
 float seam=1.-smoothstep(.156,.514,crest);
 float coarse=crease(pool+.314*bruise+vec2(.128,3.613));
 float drip=crease(vec2(at.x*3.544,at.y*.469)+coarse*1.096);
 float pin=crease(at*24.14+.568*drip);
 float damp=lim(wall*(.407*drip+.366*coarse+.231*pin+.041*storm)+.143*seam);
 float fall=1.-smoothstep(.14,1.799,p.y);
 float z=abs(p.z-7.2*floor(p.z/7.2+.5));
 float runoff=(1.-smoothstep(2.,2.4,z))*sill*(.157+.843*face);
 float stream=runoff*smoothstep(.378,.847,.39*coarse+.61*drip+.127*seam);
 float level=p.y-(${tail.level})+.119*(coarse-.5)+.049*(pin-.5);
 float flooded=1.-smoothstep(.017,.166,level);
 float waterline=1.-smoothstep(.008,.044,abs(level-.155));
 float puddle=wetBay*lim(.421*flooded+.379*drip+.261*pin+.294*coarse);
 float nearSea=lim(max(.424*exposed,wetBay)*tide);
 float acid=lim(.766*damp+.623*stream+.592*puddle+.177*nearSea);
 #ifndef ECONOMY
 if((brick||plaster||block)&&viewDistance<33.&&acid>.121){
    vec2 uv=at*.677+.315;
    vec4 salt,touch;
    biofilm(uv,dX*.677,dY*.677,vec2(0.,1.),salt,touch);
    float dark=1.-smoothstep(.147,.466,luminaire(salt.rgb));
    float rust=dark*(1.-smoothstep(22.,33.,viewDistance));
    float fringe=lim(acid*rust*(.456+face));
    base=mix(base,salt.rgb*vec3(.634,.681,.529),fringe);
    rough+=fringe*(.714-rough);
    normal=normalize(normal+axes*vec3((touch.rg-.499)*fringe,0.));
 }
 #endif
 base*=1.-.315*stream-.148*acid;
 float plume=crease(at*vec2(1.741,2.726)+drip*.452+coarse*.77);
 float bankGrowth=.209+.187*seam+.172*pin+.339*plume+.314*(coarse-.5)
     +.151*(drip-.5)+.151*(puddle-.47)-.254*smoothstep(-.283,.078,p.y);
 float forest=mix(lim(.624*strength*acid+.228*seam+.154*pin+.186*plume+.037*fall),bankGrowth,wetBay);
 if(forest>.376){
    vec4 hue,micro;
    bool crust=block&&p.y>-.13&&wetBay<.561;
    vec2 tile=crust?vec2(1.):vec2(1.,0.);
    float frequency=crust?.874:1.272;
    vec2 q=at*frequency+vec2(.27,.53);
    biofilm(q,dX*frequency,dY*frequency,tile,hue,micro);
    float mass=mix(micro.b,lim(1.13*hue.g-.113*hue.b),.792);
    float moss=lim((forest-.517)*3.26+.672*(mass-.346)+.287*(pin-.454));
    float edges=smoothstep(.0,.781,moss);
    float wetness=lim(.416+.51*wetBay+.191*storm);
    vec3 colour=hue.rgb*(crust?vec3(.768,.871,.672):vec3(.593,.817,.883));
    colour*=.921+.276*pin-.173*wetness;
    base=mix(base,colour,edges*.816);
    vec3 uplift=axes*vec3((micro.rg-(crust?.531:.501))*1.642,0.);
    normal=normalize(normal+uplift*edges);
    rough=mix(rough,.152+.674*hue.a-.182*wetness,edges);
    cavity*=1.-.467*(1.-micro.a)*edges;
 }
 float deposit=smoothstep(.383,.712,plume+.214*(drip-.51));
 float streak=wetBay*lim(.621*deposit+.442*drip+.713*flooded-.194);
 base*=vec3(1.)-vec3(.537,.339,.441)*streak;
 float stain=wetBay*waterline;
 base=mix(base,vec3(.574,.561,.424),stain*(.194+.36*pin));
 float gloss=wetBay*lim(.92*flooded+.187*puddle+.11*storm);
 water=max(water,gloss);
 rough=mix(rough,.142+.142*pin,gloss);
 base*=1.-.482*gloss;
}
#endif
`
