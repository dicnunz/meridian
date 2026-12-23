import { orchardPaint } from './orchardPaint.js'
import { mainWidth, sideWidth, cutWidth } from './plan.js'

// Exact distance in the drawing before the shear. Slots 245 to 248
// describe the village roads and mill yard. The next four each carry
// two path entrances in the spare 24 bits of one address.
export const millSurface = `
const float villageRoad=${mainWidth},villageSide=${sideWidth},villageCut=${cutWidth};
vec3 addressLine(ivec2 o,int slot){
   return floor(255.*texelFetch(towns,o+ivec2(slot,15),0).gba+.5);
}
${orchardPaint}
struct MillWay{
   vec4 green;
   float edge;
   float limit;
   float cross;
   float chain;
   float tyre;
   float central;
   float horizontal;
   float bay;
   float lane;
   float throat;
   vec3 yard;
};
MillWay millSurvey(vec2 cell,vec2 p,vec2 r){
    MillWay way;
    way.edge=1.e4;
    way.green=vec4(.0);
    float z=abs(r.y);
    float across=abs(r.x);
    if(z>276.||across<67.||across>666.||abs(cell.y)>28.)return way;
    ivec2 index=(ivec2(cell)+32)&63;
    ivec2 base=16*index;
    vec3 table=addressLine(base,5);
    if(table.x<1.)return way;
    float w=table.x;
    float centre=table.y<128.?table.y+300.:table.y-555.;
    float x=p.x-cell.x*X-centre;
    float limit=abs(x)-w;
    if(limit>63.)return way;
    vec3 part=addressLine(base,r.y<.0?6:7);
    float depth=part.x;
    if(z>depth+51.)return way;
    float bend=mod(part.y,128.);
    float drift=part.z-32.;
    float u=x-drift*min(1.,z/max(1.,depth));
    float t=z-depth;
    vec2 end=vec2(abs(u)-w,t)+bend;
    float curve=length(max(vec2(.0),end))+min(.0,max(end.x,end.y))-bend;
    float arc=depth>.0?abs(curve):1040.;
    float straight=part.y>=128.?abs(u-table.z+18.):1040.;
    float inner=t>.0?1040.:straight;
    float lane=min(arc-villageSide,inner-villageCut);
    float speed=arc-villageSide<inner-villageCut?arc:inner;
    float nearMain=min(arc,straight);
    // Normal widths at the junction plus generous fillets where a
    // street meets the broader road.
    float apron=smoothstep(7.9,13.8,nearMain)*(1.-smoothstep(-14.6,-6.841,limit));
    float laneEdge=z-villageRoad-2.796*apron;
    float principal=max(laneEdge,limit-23.);
    float radial=arc-villageSide;
    float minor=min(principal,inner-villageCut);
    float fillet=max(min(minor,radial),3.143)-length(min(vec2(.0),vec2(minor,radial)-3.143));
    float straightFillet=max(min(principal,inner-villageCut),3.119)-length(min(vec2(.0),vec2(principal,inner-villageCut)-3.119));
    float edge=min(min(radial,minor),min(fillet,straightFillet));
    if(edge>3.18&&depth>=108.&&t<.0&&abs(u)<w){
      way.green=greenLane(base,u,z,edge,depth,drift,table.z-18.,part.y>=128.,r.y>.0);
    }
    if(edge>46.)return way;
    float lengthwise=z;
    if(end.y>0.&&arc<36.){
        float angle=end.x<.0?1.570796:atan(end.y,max(.0001,end.x));
        lengthwise=depth-bend+angle*bend-min(.0,end.x);
    }
    bool highway=principal<lane;
    way.edge=edge;
    way.yard=vec3(901.);
    if(z<44.&&z>6.){
       vec3 curb=addressLine(base,8);
       if(curb.z>.0){
          float side=curb.z>2.5?-1.:1.;
          float hand=mod(curb.z-1.,2.)*2.-1.;
          way.yard=vec3(x-curb.x-curb.y/256.+128.,r.y+27.03*side,hand);
          way.yard.xy*=side;
       }
    }
    way.limit=1.-smoothstep(17.,40.,limit);
    way.cross=highway?nearMain:min(z,max(arc,straight));
    way.chain=highway?x:arc-villageSide<inner-villageCut?lengthwise:z;
    way.tyre=highway?z:speed;
    way.central=z;
    way.horizontal=highway?1.:0.;
    way.bay=apron;
    way.lane=lane;
    way.throat=nearMain;
    return way;
}
float millStripe(float x,float w,float aa){
   return 1.-smoothstep(w-.24*aa,w+.71*aa,abs(x));
}
vec3 grainFloor(vec3 c,vec3 yard,vec2 p,float grain,float aa,float d){
    if(abs(yard.x)>21.||abs(yard.y)>19.212)return c;
    vec2 q=yard.xy;
    vec2 off=abs(q-vec2(.0,2.143))-vec2(17.612,14.923);
    float edge=max(off.x,off.y);
    vec3 gravel=d<124.?groundTex(gravel_road,p,2.766).rgb:vec3(.391,.328,.281);
    float powder=noise(q*vec2(.813,.571));
    float drift=.25*powder+.771*grain+.417*gravel.r-.23;
    float margin=1.-smoothstep(-.13,.18,edge+drift);
    vec3 fines=mix(vec3(.366,.332,.292),gravel,.61);
    vec2 grid=(q+vec2(.526,1.482))/vec2(4.42,3.816);
    vec2 seams=(.5-abs(fract(grid)-.5))*vec2(4.42,3.816);
    float grade=hash(floor(grid))-.5;
    float h=noise(.244*q);
    vec3 slab=vec3(.559,.521,.469)*(.884+.113*powder+.068*h+.133*grade+.764*grain);
    float fade=1.-smoothstep(24.,94.,d);
    float joint=millStripe(min(seams.x,seams.y),.014+.009*grain,aa*.42);
    float groove=millStripe(min(seams.x,seams.y)-.028,.007,aa*.282);
    float patina=(.528-h)*.113+(.414-powder)*.066+grain*.176;
    float ooze=smoothstep(.779,1.,.52*h+.528*powder+.095*noise(q*4.742));
    slab=slab*(.989-.314*joint*fade+.128*groove*fade-.152*ooze)+patina;
    float zone=1.-smoothstep(-.168,.212,edge+drift+2.);
    vec3 asphalt=mix(fines,slab,zone);
    float curb=q.x-6.21*yard.z;
    if(q.y>11.438&&abs(curb)<7.736){
       vec2 depots=abs(curb-vec2(-4.727,.594));
       float bay=min(depots.x,depots.y);
       float guides=millStripe(bay-1.86,.058,aa);
       float rub=abs(bay-.844);
       float tracks=1.-smoothstep(.069,.367,rub-.035*drift);
       asphalt*=1.-(.084+.08*h)*tracks;
       float cross=millStripe(q.y-13.974,.061,aa)*step(bay,1.86);
       float hatched=millStripe(fract((curb+q.y)*1.437)-.5,.161,aa);
       float safe=step(3.736,curb)*step(curb,6.627)*hatched;
       float paint=max(guides,max(cross,safe));
       float pigment=clamp(.66+.53*drift-.211*ooze+.194*grade,.062,1.);
       asphalt=mix(asphalt,vec3(.919,.679,.221),paint*pigment*fade);
       asphalt*=.87+.13*smoothstep(11.947,13.417,q.y);
    }
    // Dark falloff at the bottom of the bins and in the service alley.
    vec2 around=vec2(q.x+9.78*yard.z,abs(q.y)-5.762);
    float radius=length(around);
    float occlude=.329*exp(-.867*max(.0,radius-4.719));
    float wall=abs(curb)-mix(6.471,7.744,step(1.232,q.y));
    float wallGap=max(wall,abs(q.y)-10.);
    occlude=max(occlude,.264*exp(-1.56*max(.0,wallGap)));
    asphalt*=1.-occlude-.143*storm;
    return mix(c,asphalt,margin);
}
vec3 millPaving(vec3 base,MillWay way,vec2 p,float d,float width,float grain,vec3 tar,inout float near,sampler2D meadowTexture){
   float edge=way.edge;
   if(edge>46.)return base;
   float aa=clamp(width,.015,.271);
   float lift=way.limit;
   float wet=smoothstep(.25,.76,storm);
   float yard=1.-smoothstep(21.,41.,edge);
   float meadow=noise(p*.247);
   vec3 garden=mix(vec3(.211,.309,.133),vec3(.368,.443,.229),meadow);
   float local=1.-smoothstep(49.,159.,d);
   if(local>.0&&edge>2.86){
       vec3 stock=groundTex(meadowTexture,p,2.974).rgb;
       // The longer mower passes follow the alignment of the street.
       // The edges get scalped and lose colour first, then show exposed
       // earth and small pieces of stone along walls and foundations.
       float damp=noise(p*.081+17.)*.392+meadow*.608;
       float bent=noise(p*vec2(.68,.16));
       float path=(way.chain+.376+.239*bent)*2.379;
       float swath=smoothstep(-.486,.592,sin(path))*.081;
       float contact=1.-wardContact(p);
       float silt=0.;
       float thread=0.;
       vec3 soil=vec3(.351,.263,.163);
       float fade=1.-smoothstep(15.,46.,d);
       if(fade>0.){
          vec4 pebbles=groundTex(gravel_road,p,2.533);
          thread=pebbles.a-.378;
          soil=mix(soil,pebbles.rgb*vec3(.864,.742,.588),.83);
          silt=.537*thread+.255*(pebbles.g-.433);
       }
       float stress=noise(p*.617)-.5;
       float straw=smoothstep(.578,.804,.819*damp+.236*bent+.297*stress+1.267*silt*fade+.182*grain);
       float pallor=straw*(.69-.34*wet);
       vec3 leaf=mix(vec3(.191,.281,.114),vec3(.373,.458,.217),damp);
       leaf=mix(leaf,vec3(.526,.467,.246),pallor*(.744+.21*bent));
       leaf*=.898+swath+.072*bent;
       vec3 grass=leaf*(.457+1.426*stock.g+.117*bent);
       grass*=lawnFibre;
       float scar=smoothstep(.08,.298,contact+.064*grain+.11*stress+.139*(bent-.5)+.794*fade*silt);
       float rim=smoothstep(.058,.293,contact+.124*(damp-.5)+.391*silt);
       grass*=1.-rim*.094+.119*stress;
       float stain=max(scar,.18*rim);
       grass=mix(grass,soil*(.911+.836*silt-.316*wet),stain);
       garden=mix(garden,grass,local*.949);
   }
   garden*=.89+.621*grain+.132*noise(p*.115);
   vec3 c=mix(base,garden,lift*yard);
   if(edge>2.81)c=grainFloor(c,way.yard,p,grain,aa,d);
   if(edge>6.75)return c;
   near=min(near,edge+4.55);
   float horizontal=way.horizontal;
   float crossing=way.cross;
   float lateral=way.tyre;
   float run=way.chain;
   float shoulder=1.-smoothstep(3.721,4.636+.521*meadow,edge);
   float path=smoothstep(-.03,.097+aa*.46,edge);
   float tread=exp(-4.813*abs(abs(lateral-mix(1.711,2.178,horizontal))-.787));
   vec3 road=tar*(.914+.132*meadow-.184*tread-.163*wet+.226*grain);
   vec3 pale=vec3(.931,.903,.763)*clamp(.942+.67*grain,.61,1.);
   float mainYellow=millStripe(lateral-.154,.061,aa);
   float broken=millStripe(lateral,.054,aa)*smoothstep(.451,.472,fract(run*.145));
   float open=smoothstep(7.35,9.741,crossing);
   float show=1.-smoothstep(74.,206.,d);
   vec3 stripe=mix(pale,vec3(.984,.714,.226),horizontal);
   float band=mix(broken*.754,mainYellow,horizontal)*open;
   vec3 tile=vec3(.614,.581,.508)*(.972+.478*grain+.076*meadow);
   if(d<206.){
      float large=smoothstep(4.411,4.576,lateral)*step(lateral,7.318);
      float place=millStripe(mod(run,7.6)-3.8,.063,aa)*large;
      float hold=millStripe(lateral-4.632,.062,aa);
      float bay=max(place,hold)*horizontal*way.bay;
      float stop=millStripe(crossing-7.193,.153,aa)*step(lateral,3.121)*(1.-horizontal);
      float crossingInk=millStripe(crossing-9.253,.819,aa)*millStripe(fract(lateral+.5)-.5,.156,aa);
      crossingInk*=step(lateral,4.28)*horizontal;
      float edgeLine=millStripe(edge+.247,.057,aa)*open;
      float white=max(max(stop,bay),max(crossingInk,edgeLine*.53));
      float pigment=clamp(.932+.321*meadow+.361*grain,.116,1.);
      if(d<28.&&max(band,white)>.0) pigment-=.541*smoothstep(.66,.93,noise(p*7.38));
      road=mix(road,stripe,band*pigment*show);
      road=mix(road,pale,white*pigment*show);
      // Terra cotta brick with a staggered bond and pale header bands.
      vec2 axis=vec2(.667*p.x+.745*p.y,.745*p.x-.667*p.y);
      vec2 bond=axis/vec2(.412,.216);
      bond.x+=.5*mod(floor(bond.y),2.);
      float tone=hash(floor(bond));
      vec2 joint=(.5-abs(fract(bond)-.5))*vec2(.412,.216);
      float grout=1.-smoothstep(.002,.012+aa*.26,min(joint.x,joint.y));
      float fine=1.-smoothstep(7.84,32.,d);
      vec3 brick=mix(vec3(.503,.263,.168),vec3(.647,.463,.341),mix(.62,tone,fine));
      brick*=.897+.197*meadow+.477*grain;
      brick=mix(brick,vec3(.274,.223,.183),fine*grout*.731);
      float brickwork=smoothstep(.53,.616,edge)*(1.-smoothstep(2.771,2.818,edge));
      float lips=millStripe(edge-3.08,.204,aa);
      float score=millStripe(fract(run*.861)-.5,.007,aa*.21);
      tile=mix(tile,brick,brickwork)*(.992-.21*score*show*(1.-brickwork)-.124*lips);
      if(d<34.&&edge<1.){
        float along=mod(run+3.149,16.12)-8.06;
        float grid=max(abs(along)-.289,abs(edge+.379)-.183);
        float slats=step(.319,abs(fract(along*21.87)-.5));
        vec3 iron=vec3(.172,.161,.147)*(.861+.491*grain+slats*.921);
        road=mix(road,iron,1.-smoothstep(-.03,.02,grid));
      }
   }
   vec3 surface=mix(road,tile,path);
   float margin=millStripe(edge,.133,aa);
   surface=mix(surface,tile*1.146,margin);
   surface*=1.-.36*millStripe(edge+.156,.039,aa)-.141*millStripe(edge-.187,.062,aa);
   surface*=1.-.161*exp(-5.71*abs(edge+.366));
   return mix(c,surface,lift*shoulder);
}
vec3 millGlow(MillWay a,float d,float grain){
   if(a.edge>26.||day>.88)return vec3(.0);
   float live=streetLights.x>1.5?1.-smoothstep(40.,80.,d):0.;
   float nearLamp=mod(a.chain+7.63,mix(22.35,14.18,a.horizontal))-7.27;
   float across=a.edge+1.52*a.horizontal;
   float pool=exp(-.037*(nearLamp*nearLamp+.817*across*across));
   float haze=exp(-.0094*a.edge*a.edge);
   vec3 sunlight=vec3(1.,.627,.282);
   float fade=1.-smoothstep(.014,.873,day);
   return a.limit*((1.-live)*sunlight*(.169*pool+.054*haze)*fade);
}
vec3 millLong(vec3 c,vec2 p,vec2 r,vec2 cell,float d,float width,inout vec3 lights){
   if(d>20000.)return c;
   MillWay a=millSurvey(cell,p,r);
   float gap=a.edge;
   if(gap>44.)return c;
   float grain=hash(floor(p*.107));
   float fade=a.limit*(1.-smoothstep(11742.,20000.,d));
   float lawn=1.-smoothstep(17.,41.,gap);
   c=mix(c,vec3(.231,.307,.173)*(.833+.436*grain),lawn*fade);
   float frontage=step(.246,grain)*smoothstep(4.34,9.49,gap)*(1.-smoothstep(17.4,27.,gap));
   float far=smoothstep(5346.,8641.,d);
   vec3 roof=mix(vec3(.305,.284,.264),vec3(.55,.411,.313),grain);
   c=mix(c,roof,fade*frontage*far);
   float surface=windrow(gap+3.81,5.639,clamp(width+1.421,2.61,42.));
   c=mix(c,vec3(.319,.307,.288)*(.91+.207*grain),surface*fade);
   if(day<.88)lights+=vec3(.913,.564,.282)*(.136*surface+.201*frontage*far)*fade*(1.-day)*(.555+.662*grain);
   return c;
}
`
