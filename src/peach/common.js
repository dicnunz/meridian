import { common, wheel, roundabout } from './bearings.js'
// The turf, compressed sawdust, red brick and ferrules live in the
// terrain pass so the same rain and contact marks cross the midway.
export const fairPaving = `
const vec2 peach=vec2(${common.x},${common.z}.);
const vec2 ferris=vec2(${wheel.x}.,${wheel.z}.);
const vec2 ponies=vec2(${roundabout.x},${roundabout.z});
float driveBand(vec2 p,vec2 a,vec2 b){
   vec2 q=p-a,u=b-a;
   return length(q-u*clamp(dot(u,q)/dot(u,u),.0,1.));
}
float commonEdge(vec2 p){
   vec2 edge=abs(p)-vec2(63.,39.);
   return length(max(vec2(.0),edge))+min(.0,max(edge.x,edge.y))-9.;
}
bool atFair(vec2 p){
    vec2 q=abs(p-peach-vec2(0.,20.));
    return q.x<78.&&q.y<75.;
}
float pavilion(vec2 q,vec2 c,vec2 extent){
   vec2 dk=abs(q-c)-extent;
   return max(dk.x,dk.y);
}
vec3 fairSurface(vec2 p,vec3 c,float grain,float d,sampler2D turf){
    vec2 q=p-peach;
    float arch=commonEdge(q);
    float local=1.-smoothstep(71.,151.,d);
    float aa=clamp(length(fwidth(p)),.003,.214);
    float saw=noise(q*.429);
    float fine=noise(q*2.912);
    float patina=noise(q*vec2(.431,.317));
    float scars=noise(q*vec2(3.91,.423))-.52;
    float grit=.541*(saw-.5)+.44*grain+.239*(fine-.47);
    vec3 grass=vec3(.287,.367,.132)*(.72+.492*saw+.317*grain);
    vec3 flour=vec3(.656,.533,.369)*(.959+.14*patina+.451*grit);
    vec3 clay=vec3(.573,.277,.174)*(.914+.137*fine+.451*grain);
    if(local>.0){
       vec3 lawn=groundTex(turf,p,2.417).rgb;
       vec3 dirt=groundTex(gravel_road,q,4.2).rgb;
       grass*=mix(vec3(1.),.546+1.54*lawn,local*.842);
       flour*=mix(vec3(1.),.524+1.304*dirt,local*.783);
    }
    vec2 localWheel=q-ferris;
    float approach=driveBand(q,vec2(68.332,89.),vec2(67.1,55.));
    approach=min(approach,driveBand(q,vec2(67.1,55.),vec2(59.,40.)));
    approach=min(approach,driveBand(q,vec2(59.,40.),vec2(-14.,41.)));
    approach=min(approach,driveBand(q,vec2(-14.,41.),vec2(-14.,33.)));
    float street=1.-smoothstep(2.96,3.741+.642*saw,approach);
    float plot=1.-smoothstep(-1.12,2.137,arch+2.*grit);
    float border=max(plot,street);
    if(border<=.0)return c;
    float ring=length(q-ponies);
    float roundel=ring-11.3;
    float lane=max(abs(localWheel.x)-11.25,abs(q.y-10.475)-23.571);
    float yard=max(abs(localWheel.x)-18.3,abs(localWheel.y)-10.7);
    float neck=driveBand(q,vec2(-14.,19.),vec2(-14.,35.))-6.66;
    float turn=driveBand(q,vec2(-12.,-4.),vec2(18.,-2.))-5.91;
    float reverse=driveBand(q,vec2(-14.,-7.),vec2(-49.,7.))-4.12;
    float bridge=driveBand(q,vec2(-58.,-31.),vec2(-51.,19.))-3.842;
    float circus=length(q-vec2(-44.679,23.854))-13.941;
    float court=driveBand(q,vec2(-30.,26.),vec2(-18.,35.))-2.81;
    court=min(court,driveBand(q,vec2(-28.,28.),vec2(-29.,-.32))-2.573);
    float orchard=driveBand(q,vec2(4.,21.),vec2(24.,25.))-6.727;
    orchard=min(orchard,driveBand(q,vec2(14.,16.),vec2(16.,36.))-2.68);
    orchard=min(orchard,driveBand(q,vec2(27.,18.),vec2(45.,30.))-2.96);
    orchard=min(orchard,driveBand(q,vec2(-30.,-5.),vec2(-52.,-3.))-4.017);
    float midway=min(min(min(court,circus),orchard),min(lane,min(neck,min(turn,min(reverse,bridge)))));
    float track=min(min(roundel,yard),min(approach-3.26,midway));
    float condition=noise(q*.111);
    float halo=1.-smoothstep(-.823,1.246,track+grit+condition*.36);
    float band=millStripe(abs(roundel)-.31,.212,aa)+millStripe(abs(roundel)-1.,.147,aa);
    float path=millStripe(track+1.13,.12,aa)*(1.-smoothstep(9.494,12.486,abs(localWheel.x)));
    float concentric=smoothstep(6.91,8.13,ring)*(1.-smoothstep(11.36,12.6,ring));
    float lightPaving=1.-smoothstep(2.01,2.739,approach);
    if(local>.0){
       vec2 stamps=mat2(.866,-.5,.5,.866)*q;
       vec2 bond=stamps/vec2(.291,.147);
       bond.x+=.5*mod(floor(bond.y),2.);
       vec2 size=(.5-abs(fract(bond)-.5))*vec2(.291,.147);
       float value=hash(floor(bond));
       float near=1.-smoothstep(8.,31.,d);
       float joint=millStripe(min(size.x,size.y),.005,aa*.166)*near;
       clay*=1.+near*(.375*(value-.5)-.523*joint);
       flour*=1.-.043*exp(-5.34*abs(abs(localWheel.x)-3.574+grit))+.081*scars;
    }
    float patio=max(concentric,lightPaving);
    vec3 amber=flour*mix(vec3(.843,.878,.912),vec3(1.),condition);
    vec3 surface=mix(amber,clay,patio);
    surface=mix(surface,vec3(.849,.684,.413)*(1.+grain*.471),min(1.,band+.363*path));
    float railBed=1.-smoothstep(-.87,.47,yard+grit);
    float apron=1.-smoothstep(-.364,.748,pavilion(q,ferris+vec2(.0,5.),vec2(11.5,5.)));
    vec3 slab=vec3(.485,.442,.37)*(.893+.473*grit+.076*patina);
    surface=mix(surface,mix(slab,slab*.66,apron),railBed);
    vec3 colour=mix(grass,surface,max(halo,street));
    if(d<81.){
        // Worn gum, angular gravel and a little paper swept out from
        // the games. Use a continuous small-scale footprint underfoot.
        float fade=1.-smoothstep(31.,81.,d);
        float gritSurface=mix(.58,.968,max(halo,street));
        vec2 location=uvw+(eye.xz-peach);
        vec3 close=groundTex(gravel_road,p,2.146).rgb;
        float height=noise(location*41.173);
        float cut=noise(location*17.612+17.*height);
        float mottling=clamp(1.1*(close.r-.423),-.273,.274);
        float tooth=.31*(height-.5)+.239*(cut-.55);
        float distanceFade=1.-smoothstep(.027,.126,aa);
        float gritWeight=(.727+.269*distanceFade)*fade*gritSurface*(1.-.662*patio);
        colour*=1.+(.81*mottling+distanceFade*tooth)*gritWeight;
        vec2 blocks=location*5.713;
        vec2 id=floor(blocks);
        vec2 centre=fract(blocks)-.5;
        float key=hash(id);
        centre+=.408*(vec2(hash(id+71.1),hash(id+52.))-.5);
        float aspect=hash(id+93.);
        float radius=length(centre*vec2(1.,1.32+aspect));
        float bright=1.-smoothstep(.027,.096+.97*aa,radius);
        float fill=step(.647,key);
        float pebble=(.789*bright-.454*(1.-smoothstep(.092,.168,radius)))*fill;
        colour*=1.+pebble*distanceFade*gritWeight;
        vec2 sheet=location*1.19;
        vec2 addr=floor(sheet);
        float chance=hash(addr);
        if(chance>.898&&d<21.&&max(halo,street)>.5){
           float a=6.283*hash(addr+.237);
           vec2 n=vec2(cos(a),sin(a));
           vec2 mid=.64*(vec2(hash(addr*.19),hash(addr+18.13))-.5);
           vec2 u=mat2(n.x,n.y,-n.y,n.x)*(fract(sheet)-.5-mid);
           vec2 size=vec2(.017+.016*hash(addr+516.),.013);
           vec2 edge=abs(u)-size;
           float k=1.-smoothstep(-.005,.004+aa*.317,max(edge.x,edge.y));
           vec3 paper=chance>.962?vec3(.793,.175,.112):vec3(.962,.861,.504);
           float crease=smoothstep(.004,.024,abs(u.x-u.y));
           colour=mix(colour,paper*(.641+.367*crease),k*(1.-smoothstep(4.,21.,d)));
        }
    }
    float shadow=exp(-.519*max(.0,ring-7.1));
    float chamber=exp(-.689*max(.0,pavilion(localWheel,vec2(.0,2.8),vec2(11.,4.941))));
    float base=exp(-.852*max(.0,pavilion(abs(localWheel),vec2(14.376,6.302),vec2(1.14,1.1))));
    float darker=max(exp(-.941*max(.0,circus+1.132)),max(shadow,max(chamber,base)));
    colour*=1.-.429*darker-.093*storm;
    return mix(c,colour,border);
}
vec3 fairSpill(vec2 p,float d,float grain){
    vec2 q=p-peach;
    float dark=1.-smoothstep(.024,.896,day);
    if(dark<=.0||commonEdge(q)>4.)return vec3(.0);
    vec2 wheel=q-ferris;
    vec2 rotation=q-ponies;
    float r=length(rotation);
    vec3 amber=vec3(.991,.588,.234);
    vec3 dusk=vec3(.494,.711,1.);
    float wheelVicinity=length(vec2(.439*wheel.x,wheel.y));
    float tide=.763+.217*sin(clock*1.46+q.x*.378);
    vec3 wash=mix(amber,dusk,tide);
    vec3 lights=wash*exp(-.011*wheelVicinity*wheelVicinity)*.279;
    float near=length(vec2(wheel.x*.717,wheel.y-8.));
    lights+=amber*.241*exp(-.014*near*near);
    float swell=.67+.288*cos(19.*atan(rotation.y,rotation.x+.0001)+clock*2.734);
    lights+=amber*exp(-.196*abs(r-6.8))*(.272+.114*swell);
    float aisle=abs(wheel.x);
    float within=smoothstep(-16.,.0,q.y)*(1.-smoothstep(29.,41.,q.y));
    float lamp=max(.0,cos(q.y*.86));
    lights+=amber*within*exp(-.028*(aisle-6.7)*(aisle-6.7))*(.122+.183*lamp);
    float bloom=length(vec2(abs(wheel.x)-5.69,q.y-34.));
    lights+=amber*.26*exp(-.073*bloom*bloom);
    vec2 vestibule=q-vec2(-30.29,23.854);
    lights+=vec3(.957,.371,.264)*exp(-.051*dot(vestibule,vestibule))*.416;
    if(q.y>31.&&q.x>-13.){
       float fall=abs(mod(q.x+6.48,11.641)-5.82);
       float z=abs(q.y-40.762)-3.63;
       float torch=exp(-.114*(fall*fall+z*z));
       lights+=amber*(.081+.316*torch)*(1.-smoothstep(5.,10.,abs(q.y-41.)));
    }
    lights+=amber*.143*exp(-.005*dot(q-vec2(15.,23.),q-vec2(15.,23.)));
    return lights*dark*(.896+.617*grain);
}
`
