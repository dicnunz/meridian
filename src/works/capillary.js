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

// Humidity follows porous joints and the height of the waterline.
// Mineral tide marks sit above the moss. The lower line is soaked.
// Only the wall in reach of a sill gets the corresponding rain trails.
void seepage(vec3 p,int code,vec3 N,vec2 at,float crest,float bruise,
   float viewDistance,inout vec3 base,inout vec3 normal,inout float rough,
   inout float water,inout float cavity){
 bool brick=code==${M.masonry.id}||code==${M.spall.id};
 bool block=code==${M.stone.id}||code==${M.keystone.id}||code==${M.mire.id};
 bool plaster=code==${M.lime.id};
 vec2 dX=dFdx(at),dY=dFdy(at);
 mat3 axes=plantFrame(N,dFdx(p),dFdy(p),dX,dY);
 if(!brick&&!block&&!plaster)return;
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
