import { millPaint, leaf, print } from './mill/paint.js'
import { hamlet } from './mill/plan.js'
import { horizon } from './counties/valley.js'
import { nearbyBounds } from './nearbyBounds.js'
import { footlights } from './downtown/paving.js'
import { dial } from './downtown/clocks.js'
import { hedgeFinish } from './counties/yards.js'
import { streetKey, streetDetail } from './counties/stream.js'
import { setback } from './parkway/rightOfWay.js'
import { marketCover } from './borough/gardens/umbrellas.js'
import { roofOfCar } from './borough/lakeside/passage.js'
import { shelterRoof } from './borough/lakeside/platform.js'
import { insideShop } from './borough/stores/visit.js'
import { hallRoof, underGlass } from './bell/survey.js'
import { printWork } from './printWork.js'
import { energyVertex, indoorEnergy } from './irradiance.js'
import { finishVertex, surfaceLighting } from './materialResponse.js'
import { bridges } from './spans.js'
import { causeway } from './causeway.js'
import { trailPrint } from './pathGuide.js'
import { uni, U } from './render.js'
import { fullView } from './streaming.js'
import { districtQueue } from './workshopClient.js'
import { commercial } from './cityRooms.js'
import { interiors } from './indoors.js'
import { swingVertex } from './veranda.js'
import { porchLamps } from './doorplate.js'
import { doorSlide, indoorLight } from './sittingRoom.js'
import { carriageLamp } from './post.js'
import { lamp } from './snowfield.js'
import { Batch, contact } from './batch.js'
import { trainFinish } from './express.js'
import { vegetableSurface } from './potager.js'
import { pumpSurface } from './pump.js'
import { openInterval, stretch } from './fences.js'
import { marketLamps } from './market.js'
import { stairGlass } from './stairwell.js'
import { office } from './office.js'
import { roofingMaterial } from './roofing.js'
import { rosette } from './pastry.js'
import { clearCoat } from './chrome.js'
import { lantern } from './traffic.js'
import { finishes } from './finishes.js'
import { homeLight } from './farm.js'
import { urban, X, Z, ground, shift, hash, mod, floor, clamp } from './land.js'
import { mesh, shader, scene, trimBatch } from './render.js'
import { stream } from './nature.js'
import { quickSolid } from './economy.js'
import { settlement } from './settlement.js'
export { Batch } from './batch.js'
uni('finishWeight', 1)
uni('indirectWeight', 1)
export function solid() {
  return shader(
    `
 ${doorSlide}
 ${finishVertex}
 ${energyVertex}
 ${swingVertex}
 attribute vec4 tint,threshold;
 varying vec4 vc,entryFrame;
 varying vec2 st;
 void main(){
   readProfile();lightChart();vc=tint;st=uv;
   vec3 world=(modelMatrix*vec4(position,1.)).xyz;
   float before=world.z;
   slideDoor(world,vc);
   entryFrame=vec4(threshold.xyz*.002,threshold.w);
   entryFrame.x+=(world.z-before)*sign(threshold.w);
   suspendedSeat(world,vc);
   if(tint.w==183.||tint.w==184.){
     float free=uv.y*uv.y;
     float wave=clock*(2.933+.873*storm)+world.x*.73+.171*world.z;
     world.x+=free*(.016+.031*storm)*sin(wave+1.);
     world.z+=free*(.039+.057*storm)*sin(wave);
     world.y+=free*.016*cos(1.73*wave);
   }
   if(tint.w==207.){
     float s=uv.x;
     float wind=sin(clock*2.115-6.7*s)+.513*sin(clock*5.23-8.39*s);
     world.y+=s*s*(.136*wind+.427*storm);
     world.z+=s*(.097*wind+.39*sin(clock*.814));
     world.x+=s*.103*sin(clock*2.369-4.358*s);
   }
   if(tint.w==78.){
     float phase=clock*3.016+world.y*4.13+world.z*.617;
     float gust=sin(phase)+.69*sin(2.394*phase+world.x);
     float wave=(.016+.034*storm)*uv.x*uv.x;
     world+=wave*vec3(.391+.311*gust,.58*gust,.317*gust);
   }
   project(world);
 }
 `,
    `
 ${lantern}
 ${marketLamps}
 ${clearCoat}
 ${finishes}
 ${printWork}
 ${indoorEnergy}
 ${surfaceLighting}
 ${roofingMaterial}
 ${carriageLamp}
 ${office}
 ${stairGlass}
 ${homeLight}
 ${indoorLight}
 ${porchLamps}
 uniform sampler2D oak_wood_planks,grey_roof_01,bark_brown_02,asphalt_02,boards,statusBoard,gallery,directory;
 ${causeway}
 ${dial}
 ${footlights}
 uniform float aboard;
 varying vec4 vc;
 varying vec2 st;
 void main(){
 vec3 c=vc.rgb;
 float m=floor(vc.a+.5);
 vec3 emission=vec3(0.);
 if(m>=50.&&m<=65.)c=surface(c,st,m);
 if(m>=300.&&m<384.)c=printed(c,st,m);
 if(m==385.){
   float r=length(st);
   float a=noise(6.*st),s=noise(st*131.);
   c=mix(vec3(.23,.067,.018),vec3(.581,.284,.127),.31*a+.62*smoothstep(.68,.993,r+.137*a));
   float ring=smoothstep(.909,.984,r+.068*(s-.5));
   c+=vec3(.737,.507,.39)*ring*step(.43,s);
 }
 if(m>=236.&&m<=240.)c=roofCover(vc.rgb,st,m);
 ${rosette}
 ${pumpSurface}
 ${vegetableSurface}
 if(m==219.)flutedGlass(st,c,emission);
 if(m==66.)emission=hearth(st);
 if(m==68.)emission=vec3(1.,.747,.391)*(.49+.79*(1.-day));
 if(m==1.)c*=texture2D(oak_wood_planks,st/2.).rgb*vec3(1.43,1.99,3.);
 if(m==2.)c*=texture2D(grey_roof_01,st/3.).r*2.25;
 if(m==3.)c*=texture2D(bark_brown_02,st/1.3).rgb*vec3(2.4,2.8,3.5);
 if(m==4.){
 vec2 board=vec2(st.x,st.y*5.);
 float edge=fract(board.y);
 float fade=1.-smoothstep(.16,.61,fwidth(board.y));
 float grain=texture2D(oak_wood_planks,st/2.).r-.58;
 c*=.895+fade*(.164*edge-.226*smoothstep(.85,.98,edge))+.134*grain;
 c*=.957+.072*hash(floor(board*vec2(.24,1.)));
 }
 if(m==5.){c+=.18*(normalize(vPos).y+.3);emission=vec3(.86,.51,.17)*(1.-day);}
 bool fitted=m>=390.&&m<=395.;
 if(m==6.||m==17.||m==39.||fitted){
 if(fitted)c=streetBrick(c,st,m);
 vec2 q=fitted?st:st/vec2(m==6.?2.85:m==17.?2.23:3.78,3.55);
 vec2 cell=fract(q);
 vec2 padding=fitted?dressedSash(m):m==39.?vec2(.09,.165):m==17.?vec2(.022,.065):vec2(.047,.132);
 vec2 border=.5-abs(cell-.5);
 vec2 aa=min(.13*fwidth(q),vec2(.096));
 float glass=smoothstep(padding.x,padding.x+.008+aa.x,border.x)*smoothstep(padding.y,padding.y+.01+aa.y,border.y);
 vec3 dir=normalize(vPos);
 vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
 vec3 ref=reflect(dir,n);
 vec2 seed=floor(q)+vec2(m*7.,vc.g*27.);
 float r=hash(seed);
 float glint=pow(max(0.,dot(ref,sun)),64.)*.85;
 vec3 glassTint=m==39.?vec3(.76,.71,.64):m==17.?vec3(.51,.66,.72):vec3(.53,.65,.63);
 vec3 skyGlass=mix(vec3(.13,.19,.20),glassTint,smoothstep(-.29,.71,ref.y));
 float reflectedCloud=smoothstep(.46,.78,noise(ref.xz*6.+clock*.003)+.19*noise(ref.xy*28.));
 skyGlass+=.14*reflectedCloud+.068*r-.048+glint;
 float lights=smoothstep(.49,.78,r);
 float far=length(vPos);
 if(far<506.&&abs(n.y)<.85){
    // Let the streets continue into the glazing. Slight pane misalignment
    // keeps the reflection from looking like one uninterrupted mirror.
    vec3 image=lightProbe(normalize(ref+vec3(r-.5,hash(seed+4.8)-.5,.0)*.029),1.83+.49*r);
    float weight=(1.-smoothstep(240.,506.,far))*(.473+.24*r)*day;
    skyGlass=mix(skyGlass,image*glassTint*1.319+.052,weight);
 }
 vec3 room=vec3(.12,.16,.19);
 if(far<450.&&abs(n.y)<.82){
   // Ray-box intersection creates parallax in the recessed office windows.
   vec3 inner=vec3(cell,0.);
   vec3 dv=vec3(dot(dir,normalize(vec3(-n.z,0.,n.x))),dir.y,max(.001,abs(dot(dir,n)))*.78);
   dv=mix(vec3(-1.),vec3(1.),step(0.,dv))*max(abs(dv),vec3(.0001));
   vec3 times=(step(0.,dv)-inner)/dv;
   float hit=min(times.x,min(times.y,times.z));
   vec3 at=inner+hit*dv;
   float ceiling=step(.993,at.y);
   float lamp=ceiling*step(.37,at.x)*step(at.x,.62)*step(.28,at.z)*step(at.z,.87);
   float blinds=step(.72,hash(seed+21.))*(m==392.?0.:1.)*step(1.-hash(seed+27.)*.87,cell.y);
   vec3 wall=vec3(.46,.37,.27)*(.86-.46*at.z-.28*step(at.y,.025));
   wall+=lamp*vec3(.49,.45,.33)+.13*ceiling;
   if(far<335.)wall=fitOffice(wall,seed,cell,dv,far,lights);
   wall=mix(wall,vec3(.52,.48,.39)*(.91+.08*cos(cell.y*119.)),blinds);
   room=mix(wall,room,smoothstep(230.,445.,far));
   lights*=.37+.53*at.y+.761*lamp-.166*blinds;
 }
 float fresnel=pow(1.-clamp(abs(dot(n,dir)),0.,1.),3.);
 vec3 pane=mix(room,skyGlass,(fitted?(m==392.?.35:.424):.49)+fresnel*.39);
 pane*=.79+.21*smoothstep(-.015,.054,min(border.x-padding.x,border.y-padding.y));
 if(fitted&&far<98.){
   float wick=min(border.x-padding.x,border.y-padding.y);
   float base=(1.-smoothstep(.011,.057,abs(wick+.028)))*(1.-glass);
   vec3 lintel=m==392.||m==393.?vec3(.197,.216,.209):vec3(.826,.778,.699);
   c=mix(c,lintel,.87*base);
   float ix=abs(cell.x-.5);
   float pair=step(.39,hash(seed+34.7));
   float blind=1.-smoothstep(.069,.079,abs(ix-.401));
   float bars=fract(q.y*42.);
   if(m==390.||m==394.)c=mix(c,vec3(.137,.211,.206)*(.83+bars*.38),blind*pair*step(.167,border.y));
 }
 c*=.86+.14*smoothstep(.03,.45,cell.y)+.057*hash(floor(st*.4));
 c=mix(c,pane,glass);
 emission=glass*mix(vec3(.58,.76,1.),vec3(1.,.67,.32),step(.29,hash(seed+.3)))*lights*(1.-day);
 if(fitted){
    float bounce=m==392.?.39:.143;
    emission+=glass*(day*skyGlass*bounce+.18*room);
    if(m==392.)emission=mix(emission,glass*vec3(.469,.309,.176)*(.36+.31*lights),.74*(1.-day));
 }
 if(far<169.&&abs(n.y)<.88)c=sash(c,q,padding,seed,far,fitted?(m==392.?17.:m==391.||m==395.?39.:6.):m,emission);
 }
 ${hedgeFinish}
 if(m==565.)longHand(st,c,emission);
 if(m==566.||m==567.)walkLamp(st,m,c,emission);
 if(m==7.)emission=vc.rgb*1.25;
 if(m>=100.&&m<154.)emission=signalLight(m,st,c);
 if(m==208.)deckSurface(c,emission);
 if(m==8.){
 c*=texture2D(asphalt_02,st).r*2.28;
 if(day<.9)emission+=passingLights(vPos)*.77;
 if(car.z>.5&&day<.7){
 float along=dot(vPos.xz,car.xy),across=dot(vPos.xz,vec2(-car.y,car.x));
 float beam=smoothstep(0.,3.,along)*(1.-smoothstep(26.,80.,along))*(1.-smoothstep(2.+.11*along,3.8+.21*along,abs(across)));
 emission+=vec3(.56,.56,.48)*beam*(.7-day);
 }
 }
 if(m==9.){
   float phase=st.x*24.;
   float fade=1.-smoothstep(1.45,3.82,fwidth(phase));
   float grain=texture2D(asphalt_02,st/4.).r-.35;
   c*=.83+fade*(.13*cos(phase)+.048*cos(2.*phase+1.))+.164*grain;
   c*=.95+.087*noise(vec2(floor(st.x*3.82),st.y*.36));
   vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
   float glint=pow(max(.0,dot(reflect(normalize(vPos),n),sun)),36.);
   c+=.112*glint*(1.+fade*sin(phase));
 }
 if(m==11.){
 vec2 q=st/vec2(1.23,1.1);
 c=mix(vec3(.88,.7,.5),vec3(.28,.53,.68),q.y);
 if(length(q-vec2(.66,.68))<.103)c=vec3(1.,.91,.68);
 if(q.y<.36+.28*noise(vec2(q.x*5.,0.)))c=vec3(.24,.37,.43);
 if(q.y<.2+.26*noise(vec2(q.x*7.,2.)))c=vec3(.11,.24,.26);
 }
 if(m==12.){
 vec3 normal=normalize(cross(dFdx(vPos),dFdy(vPos)));
 vec3 ref=reflect(normalize(vPos),normal);
 float glint=pow(max(0.,dot(ref,sun)),105.);
 float gloss=smoothstep(-.3,.3,ref.y+.14*noise(ref.xz*7.));
 c=mix(c,vec3(.57,.75,.86)+glint,gloss*.52);
 c+=noise(11.*ref.xy)*.07;
 emission+=vec3(.84,.55,.24)*(.58+.4*hash(floor(st.x*.7)*vec2(2.,7.)))*(1.-day);
 }
 ${trainFinish}
 if(m==570.){
   vec3 dir=normalize(vPos);
   vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
   vec3 reflection=reflect(dir,n);
   vec3 street=lightProbe(reflection,1.86);
   vec2 uv=st+vec2(dot(dir,vec3(-n.z,0.,n.x)),dir.y)*vec2(.57,.21)/max(.14,abs(dot(dir,n)));
   float bevel=smoothstep(.217,.446,max(abs(st.x-.5),abs(st.y-.5)));
   float angle=pow(1.-abs(dot(n,dir)),4.);
   float inside=.51+.42*smoothstep(-.11,.91,uv.y);
   float shade=smoothstep(.195,.216,abs(fract(uv.y*2.)-.5));
   vec3 tone=c*vec3(.78,.862,.73)+vec3(.099,.157,.134)*shade;
   c=mix(tone,street,.374+.481*angle)*(.979+.049*noise(st*241.)-.172*bevel);
   float lamp=rectangleUV(uv,vec2(.467,.737),vec2(.294,.035),.032);
   emission+=street*day*(.186+.17*angle)+vec3(1.,.693,.389)*inside*(.267*.386+.351*(1.-day)+.49*lamp);
 }
 if(m==13.){
 float thread=sin(st.x*375.)*cos(st.y*417.);
 c*=.94+.047*thread+.082*noise(st*86.);
 }
 if(m==14.)c*=.96+.055*noise(st*9.);
 if(m==15.){
 float panel=abs(fract(st.x*.2)-.5);
 float line=smoothstep(.46,.49,panel)*(1.-smoothstep(.07,.3,fwidth(panel)));
 c*=.76+.08*noise(st*vec2(.08,1.))+.23*texture2D(asphalt_02,st*.18).r-.25*line;
 }
 if(m==16.){
 float stepWidth=clamp(fwidth(st.x)*.52,.016,.49);
 float rail=abs(fract((st.x+.4)*.998)-.5);
 float mark=1.-smoothstep(.06,.06+stepWidth,rail);
 float fade=1.-smoothstep(58.,260.,length(vPos));
 c*=.9+.34*texture2D(asphalt_02,st*.23).r-.36*mark*fade;
 c+=vec3(.21,.18,.13)*smoothstep(.21,.36,abs(fract(st.y/12.)-.5));
 }
 if(m>=170.&&m<=172.)c=stairWindow(c,st,m,emission);
 if(m==18.){
 vec3 kiln=c;
 vec2 brick=st*vec2(3.48,9.3);
 brick.x+=step(1.,mod(floor(brick.y),2.))*.5;
 vec2 gap=abs(fract(brick)-.5);
 float edge=max(smoothstep(.467,.489,gap.x),smoothstep(.427,.476,gap.y));
 c*=.81+.27*hash(floor(brick))+.088*noise(st*43.);
 c=mix(c,vec3(.68,.64,.55),edge*.79*(1.-smoothstep(21.,72.,length(vPos))));
 if(length(vPos)<98.){
   vec3 wall=surface(kiln*1.174,st,60.);
   float damp=noise(st*vec2(.782,.163));
   float streak=noise(st*vec2(13.,.591));
   float tone=.847+.216*damp+.111*streak;
   wall*=tone*(1.-.17*storm*(1.-streak));
   c=mix(wall,c,smoothstep(48.,98.,length(vPos)));
 }
 }
 if(m>=182.&&m<=184.){
   float stripe=noise(st*vec2(5.271,43.7));
   float fiber=noise(st*vec2(181.31,156.92));
   c*=.943+.103*stripe+.097*(fiber-.5);
   c*=1.-.198*storm;
   emission+=c*(m==182.?.048:.112);
 }
 if(m==38.)c=mix(c,vec3(.89,.84,.72),step(.5,fract(st.x*1.61)));
 if(m==82.){
    vec2 j=st*vec2(.123831,.23447);
    vec2 h=abs(fract(j)-.5);
    vec2 cell=floor(j);
    float far=1.-smoothstep(151.,903.,length(vPos));
    float groove=smoothstep(.477,.499,max(h.x,h.y));
    float strip=step(.1,mod(cell.y+1.,4.));
    float port=(1.-smoothstep(.19,.28,h.y))*(1.-smoothstep(.372,.391,h.x));
    float weather=noise(vec2(st.x*.87,st.y*.046));
    c*=.811+.109*hash(cell)+far*(.129*weather-.28*groove);
    c*=.969+.106*strip-.094*(1.-step(.099,mod(cell.x,5.)));
    float glass=port*(1.-strip);
    c=mix(c,vec3(.091,.154,.196),.851*glass);
    float line=1.-smoothstep(.458,.496,abs(fract(j.x*7.)-.5));
    float edge=smoothstep(.431,.451,h.y)*(1.-smoothstep(.465,.486,h.y));
    float plank=(1.-strip)*edge;
    c=mix(c,vec3(.842,.512,.187),plank*.84*far);
    float light=hash(floor(j*vec2(7.,1.)));
    emission+=mix(vec3(.24,.512,.73),vec3(.99,.641,.281),step(.639,light))*
      line*glass*(.09+.73*(1.-day))*step(.28,light);
 }
 if(m==48.||m==83.){
 vec2 tile=abs(fract(st*vec2(1.,.5))-.5);
 float grout=smoothstep(.48,.498,max(tile.x,tile.y))*(1.-smoothstep(10.,52.,length(vPos)));
 c*=.81+.14*hash(floor(st*vec2(1.,.5)))+.26*texture2D(asphalt_02,st/6.).r-.38*grout;
 float spill=length(vec2(mod(st.x+10.,20.)-10.,abs(st.y-8.)-6.69));
 if(m==83.){
   float a=length(vec2(mod(st.x+3.613,7.226)-3.613,abs(st.y-19.92)-15.821));
   float lights=.086+.44*exp(-.161*a)+.067*exp(-.043*spill);
   emission+=c*vec3(1.,.752,.452)*lights*(1.-day);
 }else emission+=vec3(.63,.36,.129)*exp(-.43*spill)*(1.-day);
 }
 if((m>=72.&&m<=74.)||m==206.){
    vec2 uv=vec2(((m==206.?3.:m-72.)+.003+st.x*.994)/4.,st.y);
    vec3 ink=texture2D(directory,uv).rgb;
    c=ink*.458;emission=ink*(.558+.172*(1.-day));
 }
 if(m>=185.&&m<=200.){
   float n=m-185.;
   vec2 uv=(vec2(mod(n,8.),1.-floor(n/8.))+.016+st*.968)/vec2(8.,14.);
   vec3 chalk=texture2D(gallery,uv).rgb;
   c=chalk*.52;
   emission=chalk*(.535+.132*(1.-day));
 }
 if(m>=40.&&m<=47.){
 vec2 q=mix(vec2(.004,.006),vec2(.996,.994),st);
 vec2 uv=m<42.?(vec2(m-40.,2.)+q)/vec2(2.,3.):(vec2(mod(m-42.,3.),1.-floor((m-42.)/3.))+q)*vec2(672./2048.,1./3.);
 vec3 ink=texture2D(gallery,vec2(uv.x,(1.+6.*uv.y)/7.)).rgb;
 c=ink*.68;
 emission=ink*(m==47.?.88:.32);
 }
 if(m==37.){
 c*=texture2D(oak_wood_planks,st/2.).rgb*vec3(1.43,1.99,3.);
 vec2 loc=vec2(st.x-.525,.92-st.y);
 c*=.29+.71*smoothstep(.08,.18,length(loc-vec2(-.21,-.34)));
 c*=.55+.45*smoothstep(.0,.14,length(max(abs(loc-vec2(.18,.15))-vec2(.168,.255),vec2(0.))));
 emission+=vec3(.31,.17,.043)*exp(-3.9*length(loc-vec2(0.,.72)));
 }
 if((m>=20.&&m<=36.)||(m>=160.&&m<168.)||(m>=174.&&m<182.)){
 vec2 uv=mix(vec2(.002,.008),vec2(.998,.992),st);
 float panel=m>=174.?m-150.:m>=160.?m-144.:m-20.;
   vec2 tile=vec2(mod(panel,2.),15.-floor(panel*.5));
 vec3 ink=m==36.?texture2D(statusBoard,uv).rgb:texture2D(boards,(tile+uv)/vec2(2.,16.)).rgb;
 c=ink*.34;
 emission=ink*(m==36.?.96:.76);
 }
 float sunlight=min(fromGuideway(vPos),direct(vPos));
 float shadow=sunlight;
 vec3 place=eye+vPos;
 ${lamp}
 vec3 sources=emission;
 vec3 cafe=place-(place.x<0.?vec3(-22052.495,24.114,29670.9):vec3(38278.838,27.959,4670.9));
 if(abs(cafe.x)<9.45&&abs(cafe.z)<5.49&&cafe.y>-.08&&cafe.y<5.4){
   vec3 table=vec3(abs(cafe.x)-7.39,cafe.y-2.44,mod(cafe.z-.81+1.235,2.47)-1.235);
   float lamp=1./(1.+.47*dot(table,table));
   float shelf=exp(-.33*abs(cafe.z+2.56));
   float edge=min(9.33-abs(cafe.x),5.38-abs(cafe.z));
   float ao=.55+.45*smoothstep(-.27,.97,min(cafe.y+.39,edge));
   if(cafe.y<.06){
      ao*=.52+.48*smoothstep(.0,.32,length(max(abs(cafe.xz-vec2(.13,-2.29))-vec2(5.43,.73),vec2(0.))));
      ao*=.52+.48*smoothstep(.11,.85,length(table.xz));
   }
   shadow=mix(.74,shadow,.35)*ao;
   emission+=vec3(1.,.75,.48)*c*ao*(.19+.43*(1.-day)+.47*lamp+.26*shelf);
 }
 if(aboard>.5&&abs(vPos.y)<5.&&length(vPos.xz)<48.){
 float light=.08+.41*(1.-day);
 shadow=max(.76,shadow);
 emission+=c*vec3(1.,.871,.678)*light;
 }
 if(m==4.)shadow=mix(shadow,.78,.54);
 if(day<.86&&abs(place.z+19242.)<112.&&abs(place.x+4287.)<108.){
   float litPark=1.-smoothstep(.0,.86,day);
   emission+=litPark*vec3(.48,.524,.557)*c;
 }
 if(abs(place.z-home+55.)<64.&&abs(place.x-29.)<39.){homestead(place,c,emission,shadow,m);emission+=c*gateGlow(place);}
 interiorLight(place,c,m,shadow,emission);
 porchLight(place,st,m,c,emission);
 emission+=stallLight(place,c);
 if(m<5.||m==9.||m==14.||m==18.||(m>=390.&&m<=395.))emission+=streetBounce(c)*.66;
 float weight=profileData.w<.5||!responds(m)?.0:localSolution();
 vec3 surfaceValue=architecturalLight(c,st,m,sunlight,shadow,weight);
 if(abs(profileData.w-243.)<.47){
    surfaceValue+=c*vec3(.49,.394,.286)*(.916+.254*(1.-day));
 }
 finish(atmos(surfaceValue+mix(emission,sources,weight),vPos),1.);
 }`,
    {
      simple: quickSolid,
      defaultAttributeValues: {
        threshold: [0, 0, 0, 0],
        facet: [0, 0, 4096, 0],
        radiosity: [0, 0],
        roundNormal: [0, 0, 0],
      },
      mask: 'varying vec4 vc;void main(){if(vc.w==69.)discard;gl_FragColor=vec4(1.);}',
    },
  )
}
export { urban }
const roof = 0x4a5155,
  wood = 0x938775
function roadside(x, z, s, rnd) {
  let B = new Batch()
  B.origin(0, 0, 0)
  const lastPost = {}
  for (let j = Math.floor(z / 4) * 4; j < z + s; j += 4) {
    let i = Math.round((x + s / 2 - shift(j)) / X)
    for (let k of [-1, 1]) {
      const at = (b, h) => {
        let a = i * X + shift(b) + k * 9.6
        return [a, ground(a, b) + h, b]
      }
      let [a, h, b] = at(j, 0)
      if (a < x || a >= x + s || h <= 3 || Math.abs(j - Z * Math.round(j / Z)) < 11) continue
      if (Math.abs(j - Z * Math.round(j / Z)) < 380 && urban(i, Math.round(j / Z))) {
        if (j % 32 === 0) {
          B.tube(a, h, b, 0.12, 6.5, roof, 0, 8, 0.083)
          B.beam([a, h + 6.5, b], [a - k * 2.3, h + 6.5, b], 0.14, roof)
          B.box(a - k * 2.32, h + 6.43, b, 0.89, 0.13, 0.58, 0xffde9e, 7)
        }
        continue
      }
      if (openInterval(a, b, k)) continue
      if (stretch(i, a, j, k)) {
        if (lastPost[k] !== j) B.box(a, h + 0.58, b, 0.16, 1.53, 0.17, wood, 1)
        B.box(...at(j + 4, 0.58), 0.16, 1.53, 0.17, wood, 1)
        lastPost[k] = j + 4
        for (let y of [0.48, 1.02]) B.beam(at(j, y), at(j + 4, y), 0.124, wood, 1)
      }
      if (k === -1 && j % 48 === 0) {
        B.tube(a, h - 0.6, b, 0.19, 10.1, 0x67533d, 3, 8, 0.12)
        B.box(a, h + 8.6, b, 3.31, 0.15, 0.19, wood)
        for (let u of [-1.36, 0, 1.36]) {
          B.box(a + u, h + 8.82, b, 0.13, 0.33, 0.13, 0x465459)
          let prev = [a + u, h + 8.98, b],
            end = at(j + 48, 8.98)
          if (
            end[1] < 12 ||
            openInterval(end[0], j + 48, k) ||
            setback((a + end[0]) * 0.5, j + 24, 2.4, 11.08)
          )
            continue
          for (let l = 1; l <= 8; l++) {
            let f = l / 8,
              next = [
                a + u + (end[0] - a) * f,
                h + 8.98 + (end[1] - h - 8.98) * f - 4.7 * f * (1 - f),
                b + 48 * f,
              ]
            B.beam(prev, next, 0.03, 0x272f32)
            prev = next
          }
        }
      }
    }
  }
  return B.build()
}
export const bounds = []
export const buildingShapes = nearbyBounds(bounds)
const roofs = []
export function sheltered(p) {
  p.roof =
    (p.deck?.suite && p.deck.cover) ||
    insideShop(p)?.roof ||
    (underGlass(p) ? hallRoof : roofOfCar(p) || shelterRoof(p)) ||
    marketCover(p) ||
    roofs.find((box) => p.y >= box[1] && p.y < box[1] + box[4] && contact(box, p.x, p.z))
  if (!p.roof && p.y < 2.32 && p.y >= 0 && ground(p.x, p.z) < 0.11) {
    const road = p.x - shift(p.z)
    const across = Z * Math.round(p.z / Z)
    const along = X * Math.round(road / X) + shift(p.z)
    if (Math.abs(p.z - across) < 5.36) p.roof = [p.x, 0, across, 32, 2.32, 5.36]
    else if (Math.abs(p.x - along) < 5.36) {
      const theta = Math.atan((shift(p.z + 7) - shift(p.z - 7)) / 14)
      p.roof = [along, 0, p.z, 5.36, 2.32, 32, Math.cos(theta), Math.sin(theta)]
    }
  }
  if (p.deck?.railside && !p.lift) {
    const d = p.deck
    const canopy = [d.x - 6.771, d.top, d.z + 10.572, 58.921, 6.81, 20.388]
    if (contact(canopy, p.x, p.z)) p.roof = canopy
  }
  return !!p.roof || !!(p.plane && !p.plane.outside) || p.mode === 'rail' || !!p.tram || !!p.lift
}
export function architecture() {
  let fieldMaterial
  function painter() {
    if (!fieldMaterial) {
      uni('millPaper', millPaint())
      fieldMaterial = shader(leaf, print)
    }
    return fieldMaterial
  }
  let trailMaterial
  function ink() {
    if (!trailMaterial) {
      uni('trailAtlas', trailPrint())
      trailMaterial = shader(
        `varying vec2 st;
         void main(){ st=uv;project(position); }`,
        `varying vec2 st;
         uniform sampler2D trailAtlas;
         void main(){
           vec3 paper=texture2D(trailAtlas,st).rgb;
           float sunbeam=direct(vPos);
           vec3 col=lit(paper)*mix(.43,1.057,sunbeam);
           if(st.y>.5)col+=paper*vec3(.89,.73,.54)*(.041+.619*(1.-day));
           finish(atmos(col,vPos),1.);
         }`,
      )
    }
    return trailMaterial
  }
  let mat = solid(),
    cells = new Map(),
    prev = ''
  let deferred = false,
    dirty = false
  const workshop = districtQueue(U.height.value.image.data, () => {
    dirty = true
  })
  const homes = interiors(mat),
    shops = commercial(mat)
  const detail = streetDetail(mat)
  const views = horizon()
  let edges = stream(128, 3, roadside, mat, 0)
  let water = stream(512, 4, bridges, mat, 0, false)
  return (p) => {
    edges(p)
    water(p)
    homes(p)
    shops(p)
    let a = Math.round(p.x / X),
      b = Math.round(p.z / Z),
      high = p.y - ground(p.x, p.z) > 2000,
      // Only a fraction of the nine cells adjoining the player can be
      // inspected closely. Keep a margin around their outermost lots.
      localX = Math.abs(p.x - a * X) < 660,
      extraZ = p.z - b * Z > 552 ? 1 : p.z - b * Z < -552 ? -1 : 0,
      detailed = p.y - ground(p.x, p.z) < 600 && localX && (p.mode !== 'fly' || Math.abs(p.v) < 245),
      // A low flight can turn into a landing without crossing a cell boundary.
      grounded = p.mode !== 'fly' && p.mode !== 'rail',
      urgent = detailed && grounded && (Math.abs(p.x - a * X) < 492 || !!hamlet(a, b)),
      blockKey = streetKey(p, p.y - ground(p.x, p.z)),
      key = [a, b, high, detailed, extraZ, urgent, blockKey].join()
    const exact = fullView()
    if (key === prev && !dirty && !(exact && deferred)) return
    prev = key
    dirty = false
    const jobs = []
    let next = new Map()
    buildingShapes.reset()
    bounds.length = 0
    roofs.length = 0
    for (let i = a - 6; i <= a + 6; i++)
      for (let j = b - 6; j <= b + 6; j++) {
        let d = Math.max(Math.abs(i - a), Math.abs(j - b)),
          level = high ? 0 : detailed && i === a && (j === b || j === b + extraZ) ? 2 : d <= 1 ? 1 : 0,
          id = [i, j, level].join()
        if (
          Math.abs(j) >= 32 ||
          (!level &&
            !urban(i, j) &&
            !hamlet(i, j) &&
            !(mod(i, 64) === 0 && j === -16) &&
            !(mod(i, 64) === 4 && j === -13) &&
            !(mod(i, 64) === 40 && j === 6))
        )
          continue
        let group = cells.get(id)
        let parts = group ? null : workshop.take(id)
        if (!group && !parts && !exact && workshop.active()) {
          // Keep a lower-detail town in place until all of the new walls
          // and collision volumes are ready to switch in the same frame.
          const dx = Math.abs(i * X - p.x),
            dz = Math.abs(j * Z - p.z)
          const critical = level === 2 && urgent && dz < 790
          if (!critical) {
            jobs.push({ id, i, j, level, priority: Math.hypot(dx, dz) - (level === 2 ? 3000 : 0) })
            for (let rank = 2; rank >= 0; rank--) {
              const fallback = [i, j, rank].join()
              if (cells.has(fallback)) {
                group = cells.get(fallback)
                level = rank
                id = fallback
                break
              }
            }
            if (!group) continue
          }
        }
        if (!group) {
          group = []
          for (let [g, far, tag] of parts || settlement(i, j, level)) {
            if (!g) continue
            const ob = mesh(g, tag === 'trailInk' ? ink() : tag === 'millInk' ? painter() : mat, 0)
            if (level >= 1)
              trimBatch(
                ob,
                /^(stalls|counters|farm|barn|cafe|coffeeHouse|frontage|garden|gate|skywalk)$/.test(tag)
                  ? 3.8
                  : 16,
              )
            ob.userData.kind = 'buildings' + level
            if (far)
              Object.assign(ob.userData, { near: g, far, fastNear: 64, highNear: 218, kind: 'cottages' })
            if (tag) ob.userData.kind = tag
            if (tag === 'timber') Object.assign(ob.userData, { limit: 453, fastLimit: 138 })
            if (tag === 'trailInk') Object.assign(ob.userData, { limit: 158, fastLimit: 74 })
            if (tag === 'millYard') Object.assign(ob.userData, { limit: 411, fastLimit: 164 })
            if (tag === 'millDetail') Object.assign(ob.userData, { limit: 119, fastLimit: 58 })
            if (tag === 'greens') Object.assign(ob.userData, { limit: 226, fastLimit: 55 })
            if (tag === 'sidewalk') Object.assign(ob.userData, { limit: 165, fastLimit: 46 })
            if (tag === 'frontage') Object.assign(ob.userData, { limit: 322, fastLimit: 69 })
            if (tag === 'skywalk') Object.assign(ob.userData, { limit: 177, fastLimit: 74 })
            if (tag === 'stalls') Object.assign(ob.userData, { limit: 273, fastLimit: 84 })
            if (tag === 'counters') Object.assign(ob.userData, { limit: 54, fastLimit: 17 })
            if (tag === 'cafe') Object.assign(ob.userData, { fastLimit: 26, limit: 84 })
            if (tag === 'farm') ob.userData.fastNear = 38
            if (tag === 'garden') Object.assign(ob.userData, { fastLimit: 26, limit: 94 })
            if (tag === 'pump') Object.assign(ob.userData, { fastLimit: 284, limit: 501 })
            if (tag === 'tools') Object.assign(ob.userData, { fastLimit: 26, limit: 115 })
            if (level === 2) {
              ob.layers.enable(1)
              ob.userData.fixedShade = 'local'
            }
            group.push(ob)
          }
        }
        if (level === 2)
          for (let ob of group) {
            const data = (ob.userData.near || ob.geometry).userData
            bounds.push(...data.bounds)
            roofs.push(...data.roofs)
          }
        next.set(id, group)
      }
    for (let [id, group] of cells)
      if (!next.has(id))
        for (const o of group) {
          scene.remove(o)
          ;(o.userData.near || o.geometry).dispose()
          o.userData.far?.dispose()
        }
    detail(blockKey, workshop, jobs, exact, bounds, roofs)
    deferred = jobs.length > 0
    workshop.replace(jobs)
    cells = next
    views(cells)
  }
}
