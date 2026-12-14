import { glasswater, bridges } from './spans.js'
import { causeway } from './causeway.js'
import { furniture } from './alderWalk.js'
import { trailPrint } from './pathGuide.js'
import { uni } from './render.js'
import { commercial } from './cityRooms.js'
import { interiors } from './indoors.js'
import { swingVertex } from './veranda.js'
import { buildRow, porchLamps } from './doorplate.js'
import { cottage } from './cottage.js'
import { doorSlide, indoorLight } from './sittingRoom.js'
import { carriageLamp } from './post.js'
import { lamp } from './snowfield.js'
import { radioBase } from './kestrel.js'
import { Batch, contact } from './batch.js'
export { Batch } from './batch.js'
import { trainFinish } from './express.js'
import { kitchenGarden, vegetableSurface } from './potager.js'
import { pegs } from './drying.js'
import { pumpHouse, pumpSurface } from './pump.js'
import { openInterval, stretch } from './fences.js'
import { marketLamps } from './market.js'
import { pavilion } from './pavilion.js'
import { display } from './produce.js'
import { avenue } from './avenue.js'
import { stairGlass } from './stairwell.js'
import { office } from './office.js'
import { commons, greens } from './commons.js'
import { roofingMaterial } from './roofing.js'
import { highrise } from './skyline.js'
import { housePaint, additions } from './village.js'
import { address } from './parcels.js'
import { rosette, crockery } from './pastry.js'
import { cafes } from './roastery.js'
import { clearCoat } from './chrome.js'
import { stands } from './stadium.js'
import { village } from './ballpark.js'
import { paddock } from './range.js'
import { lantern } from './traffic.js'
import { finishes } from './finishes.js'
import { homeLight, openWindow, porch, estateRoom, gate, equipment, loft } from './farm.js'
import {
  blocksOf,
  townSeed,
  urban,
  C,
  X,
  Z,
  ground,
  homeZ,
  shift,
  hash,
  rng,
  wrap,
  mod,
  floor,
  clamp,
  smooth,
} from './land.js'
import { mesh, shader, scene, trimBatch } from './render.js'
import { stream } from './nature.js'
import { quickSolid } from './economy.js'
import { promenade } from './civic.js'
import { install } from './lookout.js'
export function solid() {
  return shader(
    `
 ${doorSlide}
 ${swingVertex}
 attribute vec4 tint,threshold;
 varying vec4 vc,entryFrame;
 varying vec2 st;
 void main(){
   vc=tint;st=uv;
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
 ${roofingMaterial}
 ${carriageLamp}
 ${office}
 ${stairGlass}
 ${homeLight}
 ${indoorLight}
 ${porchLamps}
 uniform sampler2D oak_wood_planks,grey_roof_01,bark_brown_02,asphalt_02,boards,statusBoard,gallery,directory;
 ${causeway}
 uniform float aboard;
 varying vec4 vc;
 varying vec2 st;
 void main(){
 vec3 c=vc.rgb;
 float m=floor(vc.a+.5);
 vec3 emission=vec3(0.);
 if(m>=50.&&m<=65.)c=surface(c,st,m);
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
 if(m==6.||m==17.||m==39.){
 vec2 q=st/vec2(m==6.?2.85:m==17.?2.23:3.78,3.55);
 vec2 cell=fract(q);
 vec2 padding=m==39.?vec2(.09,.165):m==17.?vec2(.022,.065):vec2(.047,.132);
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
   float blinds=step(.72,hash(seed+21.))*step(1.-hash(seed+27.)*.87,cell.y);
   vec3 wall=vec3(.46,.37,.27)*(.86-.46*at.z-.28*step(at.y,.025));
   wall+=lamp*vec3(.49,.45,.33)+.13*ceiling;
   if(far<335.)wall=fitOffice(wall,seed,cell,dv,far,lights);
   wall=mix(wall,vec3(.52,.48,.39)*(.91+.08*cos(cell.y*119.)),blinds);
   room=mix(wall,room,smoothstep(230.,445.,far));
   lights*=.37+.53*at.y+.761*lamp-.166*blinds;
 }
 float fresnel=pow(1.-clamp(abs(dot(n,dir)),0.,1.),3.);
 vec3 pane=mix(room,skyGlass,.49+fresnel*.39);
 pane*=.79+.21*smoothstep(-.015,.054,min(border.x-padding.x,border.y-padding.y));
 c*=.86+.14*smoothstep(.03,.45,cell.y)+.057*hash(floor(st*.4));
 c=mix(c,pane,glass);
 emission=glass*mix(vec3(.58,.76,1.),vec3(1.,.67,.32),step(.29,hash(seed+.3)))*lights*(1.-day);
 if(far<169.&&abs(n.y)<.88)c=sash(c,q,padding,seed,far,m,emission);
 }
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
 float shadow=direct(vPos);
 vec3 place=eye+vPos;
 ${lamp}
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
 if(m<5.||m==9.||m==14.||m==18.)emission+=streetBounce(c)*.66;
 finish(atmos(lit(c)*shadow+emission,vPos),1.);
 }`,
    {
      simple: quickSolid,
      defaultAttributeValues: { threshold: [0, 0, 0, 0] },
      mask: 'varying vec4 vc;void main(){if(vc.w==69.)discard;gl_FragColor=vec4(1.);}',
    },
  )
}
const cream = 0xeee7d7,
  roof = 0x4a5155,
  wood = 0x938775,
  glass = 0x263b4a
function gable(B, w, h, d, peak, col, metal = false, cap = roof) {
  let o = w * 0.5,
    q = d * 0.5
  for (let k of [-1, 1]) {
    B.quad([-o, h, q * k], [o, h, q * k], [0, h + peak, q * k], [0, h + peak, q * k], col, 4, w, peak, 0.91)
    B.quad(
      [0, h + peak + 0.12, -q - 0.52],
      [0, h + peak + 0.12, q + 0.52],
      [k * (o + 0.46), h - 0.09, q + 0.52],
      [k * (o + 0.46), h - 0.09, -q - 0.52],
      metal ? 0x747a80 : cap,
      metal ? 9 : 2,
      d,
      Math.hypot(o, peak),
      k > 0 ? 1.18 : 0.88,
    )
    for (let t of [-1, 1])
      B.beam([0, h + peak + 0.09, (q + 0.52) * t], [k * (o + 0.46), h - 0.09, (q + 0.52) * t], 0.19, cream)
    B.box(k * (o + 0.4), h - 0.17, 0, 0.18, 0.24, d + 1, cream)
  }
}
function barn(B, a, b, detail) {
  let y = ground(a, b) + 0.58
  B.origin(a, y, b)
  B.shelter(15, 7.2, 21)
  let red = 0x9d3828
  B.box(0, -1.45, 0, 15, 2.9, 21, 0x91887c, 64)
  B.block(0, -1.45, 0, 15, 2.9, 21)
  for (let k of [-1, 1]) {
    openWindow(B, k, 7, red, true)
    B.block(7.4 * k, 3.5, 0, 0.2, 7, 21)
    B.box(5 * k, 3.5, 10.5, 5, 7, 0.22, red, 9)
    B.block(5 * k, 3.5, 10.5, 5, 7, 0.22)
    for (let t of [-1, 1]) B.box(7.52 * k, 3.5, t * 10.5, 0.32, 7.1, 0.32, cream)
    B.box(2.5 * k, 2.5, 10.69, 0.23, 5.1, 0.22, cream)
    for (let t of [-1, 1]) {
      let x = k * 4.58
      B.beam([x - 1.84 * t, 0.21, 10.88], [x + 1.84 * t, 4.76, 10.88], 0.18, cream)
    }
    B.box(k * 4.58, 2.5, 10.72, 3.75, 4.98, 0.18, 0x91291d, 9)
  }
  B.box(0, 3.5, -10.5, 15, 7, 0.2, red, 9)
  B.block(0, 3.5, -10.5, 15, 7, 0.2)
  B.box(0, 6, 10.5, 5, 2, 0.2, red, 9)
  B.box(0, 5.04, 10.74, 14, 0.21, 0.17, cream)
  B.box(0, 7, 10.66, 15, 0.19, 0.21, cream)
  B.box(0, 8.32, 10.66, 1.93, 1.93, 0.13, cream)
  B.box(0, 8.32, 10.75, 1.61, 1.61, 0.1, glass, 5)
  B.box(0, 8.32, 10.82, 0.09, 1.61, 0.1, cream)
  B.box(0, 8.32, 10.82, 1.61, 0.09, 0.1, cream)
  gable(B, 15, 7, 21, 4.6, red, true)
  if (detail) loft(B)
  // A concrete apron under the tractor's wheels. Narrow ribs cross the gradient.
  const apron = (x, t) => [x, -0.58 * t + 0.003, 10.74 + 2.18 * t]
  B.box(0, -0.087, 10.618, 4.98, 0.172, 0.274, 0x989280, 64)
  B.quad(apron(-2.51, 0), apron(-2.51, 1.04), apron(2.51, 1.04), apron(2.51, 0), 0x9a9384, 64)
  for (const k of [-2.51, 2.51]) {
    B.quad(apron(k, 0), [k, -0.61, 10.74], [k, -0.61, 12.98], apron(k, 1.04), 0x837d70, 64)
  }
  for (let t = 0.09; t < 0.977; t += 0.096) B.beam(apron(-2.51, t), apron(2.51, t), 0.022, 0x777468, 64)
  for (let i = 0; i < 2; i++) {
    let x = a + 12,
      z = b + 1 - i * 8,
      H = 16 - i * 3
    B.origin(x, ground(x, z) - 1, z)
    B.tube(0, 0, 0, 3, H, 0xb4bbc0, 4, 24)
    B.block(0, H / 2, 0, 5.5, H, 5.5)
    B.tube(0, H, 0, 3.22, 2.31, 0x888d8f, 0, 24, 0.53)
    B.tube(0, H + 2.25, 0, 0.6, 0.6, 0x505b62)
    for (let y = 2; y < H; y += 2) B.tube(0, y, 0, 3.07, 0.126, 0x666e71, 0, 24)
    for (let k of [-1, 1]) B.box(k * 0.31, H / 2, 3.12, 0.056, H, 0.062, roof)
    for (let y = 0; y < H; y += 0.35) B.box(0, y, 3.12, 0.68, 0.046, 0.06, roof)
  }
}
function room(B, h, col, custom) {
  // Window openings carry the same terrain view as outdoors.
  const wall = 0xd9cfc0,
    oak = 0x875937,
    dark = 0x392f29
  for (let k of [-1, 1]) {
    if (custom) openWindow(B, k, h, col, false)
    else B.box(k * 5.4, h / 2, 0, 0.2, h, 9, col, 4)
    B.block(k * 5.4, h / 2, 0, 0.2, h, 9)
    B.box(k * 5.28, 0.13, 0, 0.06, 0.23, 8.8, oak, 1)
    B.box(k * 5.28, 3.2, 0, 0.09, 0.17, 8.8, cream)
    let b = k * 3.16
    for (let t of [-1, 1]) {
      B.block(t * 3.15, h / 2, k * 4.4, 4.7, h, 0.2)
      let c = t * 3.36
      B.box(c, 0.445, k * 4.4, 1.76, 0.89, 0.2, col, 4)
      B.box(c, 2.98, k * 4.4, 1.76, 1.01, 0.2, col, 4)
      B.box(t * 1.64, h * 0.5, k * 4.4, 1.68, h, 0.2, col, 4)
      B.box(t * 4.87, h * 0.5, k * 4.4, 1.26, h, 0.2, col, 4)
      B.box(c, 1.69, k * 4.4, 0.062, 1.7, 0.15, cream)
      B.box(c, 1.69, k * 4.4, 1.79, 0.067, 0.15, cream)
      B.box(c, 0.89, k * 4.38, 2.04, 0.11, 0.37, cream)
      B.box(c, 2.52, k * 4.4, 1.96, 0.13, 0.28, cream)
      for (let s of [-1, 1]) B.box(c + 0.88 * s, 1.69, k * 4.4, 0.12, 1.66, 0.26, cream)
      if (custom) {
        B.box(c, 2.72, k * 4.1, 2.62, 0.045, 0.045, dark)
        for (let j = 0; j < 7; j++)
          for (let s of [-1, 1])
            B.box(
              c + s * (0.92 + j * 0.052),
              1.62,
              k * (4.07 + 0.046 * Math.sin(j * 2)),
              0.086,
              2.2,
              0.071,
              0xe8dbc1,
              54,
            )
      }
    }
  }
  B.box(0, h / 2, -4.4, 1.6, h, 0.2, col, 4)
  B.block(0, h / 2, -4.4, 1.6, h, 0.2)
  B.box(0, 3, 4.4, 1.6, 1, 0.21, col, 4)
  B.box(0, 3.4, 0, 11, 0.16, 9, 0xe1dcd2)
  B.box(0, 2.5, 4.4, 1.85, 0.12, 0.31, cream)
  for (let k of [-1, 1]) B.box(0.8 * k, 1.26, 4.4, 0.12, 2.53, 0.31, cream)
  B.box(-0.84, 1.27, 3.58, 0.09, 2.43, 1.52, 0x425753, 4)
  B.box(-0.77, 1.05, 2.99, 0.13, 0.09, 0.085, 0xca963d)
  B.box(-3.54, 0.43, -3.87, 3.36, 0.89, 0.73, oak, 53)
  B.box(-3.54, 0.93, -3.87, 3.39, 0.115, 0.78, cream)
  B.box(2.75, 0.45, -0.11, 2.4, 0.1, 1.2, oak, 52)
  for (let t of [-1, 1]) for (let k of [-1, 1]) B.box(2.75 + t, 0.24, -0.11 + k * 0.5, 0.1, 0.46, 0.1, dark)
  B.box(3, 0.33, 2, 3.71, 0.52, 1.25, 0x5f7060, 54)
  B.box(3, 0.78, 2.52, 3.71, 0.89, 0.28, 0x5f7060, 54)
  if (!custom)
    for (let i = 0; i < 3; i++) {
      B.box(1.92 + i * 1.08, 0.63, 1.91, 1.04, 0.15, 0.92, 0x86947e)
      B.box(1.92 + i * 1.08, 0.954, 2.31, 1.04, 0.47, 0.19, 0x7a8d72)
    }
  for (let k of [-1, 1]) B.box(3 + 1.71 * k, 0.61, 1.97, 0.29, 0.75, 1.27, 0x64755e, 54)
  B.box(0, 1.85, -4.27, 1.41, 1.32, 0.12, oak)
  B.box(0, 1.85, -4.17, 1.23, 1.1, 0.05, 0x68888f, 11)
  B.tube(0, 2.74, 0, 0.28, 0.37, cream, 7, 18, 0.18)
  B.tube(0, 3.11, 0, 0.021, 0.28, dark)
  if (!custom) return
  estateRoom(B)
  let seed = rng(19)
  const palette = [0x5b7b7b, 0x703932, 0xd2b273, 0xd6c5a4, 0x314453, 0x664e3a, 0x909a90, 0x23353b]
  // Reading corner with a low vase, bound books and an inlaid rug.
  for (let j = 0; j < 5; j++)
    B.box(
      2.88,
      0.069 + j * 0.003,
      0.06,
      4.36 - j * 0.17,
      0.007,
      3.57 - j * 0.17,
      [0x411f1e, 0xb47a45, 0x582d24, 0xc8a268, 0x894234][j],
      j === 4 ? 56 : 54,
    )
  for (let i = 0; i < 41; i++) {
    B.box(0.83 + i * 0.102, 0.075, -1.77, 0.032, 0.012, 0.15, cream)
    B.box(0.83 + i * 0.102, 0.075, 1.88, 0.032, 0.012, 0.15, cream)
  }
  B.box(2.33, 0.521, -0.17, 0.44, 0.037, 0.55, 0x54666d)
  B.box(2.3, 0.55, -0.14, 0.37, 0.028, 0.49, cream)
  B.tube(3.43, 0.51, -0.19, 0.099, 0.22, 0xb9864d, 0, 15, 0.13)
  B.tube(3.43, 0.734, -0.19, 0.118, 0.004, 0x483123)
  for (let x of [4.98]) {
    B.box(x, 1.31, -2.37, 0.54, 2.61, 2.64, oak, 1)
    for (let j = 0; j < 6; j++) {
      B.box(x - 0.28, 0.16 + j * 0.39, -2.37, 0.22, 0.086, 2.68, dark, 1)
      for (let i = 0; i < 27; i++) {
        let H = 0.18 + seed() * 0.16
        if (seed() < 0.12) continue
        B.box(
          x - 0.34,
          0.203 + j * 0.39 + H / 2,
          -3.56 + i * 0.091,
          0.18,
          H,
          0.08,
          palette[Math.floor(seed() * 8)],
        )
      }
    }
  }
  B.box(-2.27, 0.071, 0.17, 3.72, 0.012, 2.9, 0x677477, 56)
  B.box(-2.27, 0.82, 0.17, 1.39, 0.12, 2.05, 0x764837, 52)
  for (let s of [-1, 1])
    for (let k of [-1, 1]) {
      B.box(-2.27 + s * 0.58, 0.42, 0.17 + k * 0.9, 0.086, 0.81, 0.086, dark, 1)
      B.box(-2.27 + s * 0.97, 0.51, 0.17 + k * 0.56, 0.55, 0.1, 0.51, oak, 1)
      const cx = -2.27 + s * 1.21,
        cz = 0.17 + k * 0.56
      B.box(cx - s * 0.23, 0.575, cz, 0.474, 0.057, 0.481, 0x4c695c, 54)
      B.box(cx, 0.733, cz, 0.052, 0.074, 0.447, wood, 53)
      B.box(cx + s * 0.043, 1.286, cz, 0.061, 0.116, 0.492, 0x73462d, 53)
      for (let u = -2; u <= 2; u++) {
        B.beam(
          [cx, 0.526, cz + u * 0.103],
          [cx + s * 0.047, 1.287, cz + u * 0.103],
          Math.abs(u) === 2 ? 0.043 : 0.027,
          0x754d2e,
          53,
        )
        B.tube(cx + s * 0.022, 0.924, cz + u * 0.103, 0.025, 0.127, 0x986841, 0, 7, 0.019)
      }
      for (let t of [-1, 1]) B.box(cx - s * 0.229, 0.287, cz + 0.211 * t, 0.426, 0.043, 0.042, 0x6c482f, 53)
      for (let a of [-1, 1])
        for (let b of [-1, 1])
          B.box(-2.27 + s * 0.97 + a * 0.2, 0.27, 0.17 + k * 0.56 + b * 0.2, 0.046, 0.49, 0.046, dark)
      B.tube(-2.27 + s * 0.4, 0.889, 0.17 + k * 0.56, 0.177, 0.027, cream)
      B.tube(-2.27 + s * 0.38, 0.89, 0.17 + k * 0.26, 0.063, 0.113, 0x9fa6a1)
    }
  for (let k = 0; k < 6; k++) {
    B.box(-4.92 + k * 0.55, 0.49, -3.48, 0.52, 0.71, 0.052, 0x936745, 53)
    B.box(-4.92 + k * 0.55, 0.75, -3.44, 0.21, 0.027, 0.035, dark)
  }
  B.box(-3.19, 1.0, -3.87, 0.76, 0.05, 0.43, 0x758080)
  B.tube(-3.19, 1.02, -4.14, 0.023, 0.27, roof)
  B.box(-3.19, 1.28, -4.04, 0.04, 0.04, 0.21, roof)
}

function house(B, a, b, rnd, detail, open = false, plot = null) {
  let y = ground(a, b) + 0.45,
    h = rnd() < 0.46 ? 3.45 : 6.7
  const palette = plot && housePaint(plot)
  if (plot) h = palette.tall ? 6.7 : 3.45
  const atFarm = !plot && open && Math.abs(b - homeZ) < 210 && Math.abs(a) < 120
  if (open) h = 3.45
  if (!detail) open = false
  B.origin(a, y, b, plot ? -plot.side * Math.PI * 0.5 : 0)
  let col = palette
    ? palette.wall
    : [0xe1ddd1, 0xc4c5af, 0xb6c4c8, 0xd2bc98, 0xd2d3d3][Math.floor(rnd() * 5)]
  B.box(0, -1.3, 0, 11, 2.6, 9, 0x7e7d77, 61)
  B.block(0, -1.3, 0, 11, 2.6, 9)
  if (open) {
    B.shelter(11, h, 9)
    B.box(0, 0.03, 0, 10.92, 0.06, 8.95, 0xb98b62, 1)
    room(B, h, col, atFarm)
    if (atFarm) porch(B, h)
  } else {
    B.box(0, h * 0.5, 0, 11, h, 9, col, 4)
    B.block(0, h * 0.5, 0, 11, h, 9)
  }
  gable(B, 11, h, 9, palette?.peak ?? 2.83, col, false, palette?.roof ?? roof)
  if (plot && detail) for (const end of [-1, 1]) B.box(0, h - 0.04, end * 4.56, 11.16, 0.26, 0.22, cream)
  if (plot) additions(B, plot, detail, h)
  B.box(-4.82, h + 1.39, 0, 0.82, 3.45, 1.13, 0x825646, 60)
  if (open) {
    B.box(-4.82, 1.72, 0, 0.82, 3.48, 1.13, 0x825646, 60)
    B.box(-4.77, 0.69, 0, 0.98, 1.39, 1.84, 0x736556, 60)
    B.box(-4.26, 0.61, 0, 0.06, 0.91, 1.28, 0x211f1c)
    B.box(-4.56, 1.39, 0, 1.52, 0.15, 2.21, wood, 1)
    B.box(-4.42, 0.14, 0, 1.72, 0.23, 2.17, 0x737575)
    B.box(-4.11, 0.31, 0, 0.26, 0.14, 0.94, 0x5c3b2b, 1)
    B.box(-4.18, 0.42, 0, 0.21, 0.11, 0.68, 0x442b25, 1)
  }
  if (!detail) {
    B.box(0, 1.26, 4.53, 1.3, 2.51, 0.1, 0x405460)
    for (let side of [-1, 1]) B.box(side * 3.36, 1.61, 4.54, 1.76, 1.68, 0.13, glass, 5)
    return
  }
  for (let t of [-1, 1]) {
    for (let k of [-1, 1]) {
      B.box(5.5 * t, h * 0.5, k * 4.5, 0.21, h, 0.19, cream)
      for (let l = 1.71; l < h; l += 3.33) {
        if (!open) {
          B.box(3.36 * t, l, k * 4.57, 1.75, 1.84, 0.09, cream)
          B.box(3.36 * t, l, k * 4.63, 1.49, 1.57, 0.06, glass, 5)
          B.box(3.36 * t, l, k * 4.69, 0.066, 1.6, 0.051, cream)
          B.box(3.36 * t, l, k * 4.69, 1.56, 0.08, 0.051, cream)
        }
        if (!open || !atFarm) B.box(t * 5.53, l, k * 2.25, 0.11, 1.73, 1.48, glass, 5)
      }
    }
    B.box(t * 4.46, 1.41, 6.43, 0.19, 2.88, 0.19, cream)
  }
  if (!open) B.box(0, 1.14, 4.57, 1.3, 2.28, 0.12, 0x405460)
  B.box(0, 2.97, 5.68, 9.8, 0.18, 2.65, palette?.roof ?? roof, 2)
  B.box(0, -0.19, 5.55, 9.5, 0.38, 2.25, wood, 50)
  B.block(0, -0.19, 5.55, 9.5, 0.38, 2.25)
  for (let j = 0; j < 6; j++) B.box(0, -0.16 * j - 0.09, 6.92 + j * 0.37, 2.6, 0.19, 0.41, wood, 1)
}
export { urban }
function aurora(B, x, z) {
  let cream = 0xe6e4d4,
    steel = 0x54677a
  let a = x + 469,
    b = z - 91
  B.origin(a, ground(a, b), b)
  for (let i = 0; i < 8; i++) {
    let t = (i * Math.PI) / 4,
      u = Math.sin(t),
      v = Math.cos(t)
    B.beam([41 * u, -10, 41 * v], [8 * u, 158, 8 * v], 5.2, cream)
    B.beam([8 * u, 158, 8 * v], [20 * u, 279, 20 * v], 3.1, cream)
  }
  B.tube(0, -9, 0, 14, 311, steel, 9, 28, 11)
  B.block(0, 159, 0, 26, 318, 26)
  for (let i = 0; i < 5; i++) {
    B.tube(0, 258 + i * 13, 0, 33 - i * 2.3, 12, 0x546f7a, 5, 36, 31 - i * 2.3)
    B.tube(0, 256 + i * 13, 0, 37 - i * 2.3, 3.7, cream, 0, 36)
    B.tube(0, 259 + i * 13, 0, 36 - i * 2.3, 0.81, i ? 0x94f4ff : 0x78766d, i ? 7 : 15, 36)
  }
  B.tube(0, 322, 0, 26, 23, cream, 0, 36, 5)
  B.tube(0, 344, 0, 4, 91, steel, 0, 14, 0.61)
  B.tube(0, 435, 0, 0.88, 4, 0xff4e3d, 7)
  // Split terminal roof and ribs on the waterfront.
  for (let k of [-1, 1]) {
    B.origin(x + 654, ground(x + 654, z + k * 112), z + k * 112)
    B.box(0, 9, 0, 113, 25, 127, 0x68818a, 6)
    B.block(0, 9, 0, 113, 25, 127)
    for (let j = -4; j <= 4; j++) {
      B.beam([-69, 21, j * 14], [-6, 28, j * 14], 11, cream)
      B.beam([-6, 28, j * 14], [77, 62 - Math.abs(j) * 6, j * 14], 11, cream)
    }
  }
}
function solstice(B, x, z) {
  let stone = 0xe2e1db,
    copper = 0xb97248
  for (let k of [-1, 1]) {
    B.origin(x + k * 92, ground(x + k * 92, z + 426), z + 426)
    for (let j = 0; j < 9; j++) {
      let w = 53 - j * 2
      B.box(k * j * 2, j * 32 + 12, 0, w, 34, w, 0x66818c, 6)
      B.box(k * j * 2, j * 32 + 28, 0, w + 2, 2, w + 2, copper)
      for (let a of [-1, 1]) {
        B.beam(
          [k * j * 2, 32 * j - 5, a * w * 0.5],
          [k * j * 2 - 17 * k, 32 * j + 29, a * w * 0.5],
          2,
          stone,
        )
        B.box(k * j * 2 - 14 * k, 32 * j + 13, a * w * 0.5, 2.5, 34, 2, stone)
      }
    }
    B.block(0, 144, 0, 51, 296, 51)
    B.tube(k * 16, 285, 0, 16, 22, copper, 9, 12, 12)
  }
  B.origin(x, ground(x, z + 426), z + 426)
  for (let h of [106, 231]) {
    B.box(0, h, 0, 206, 12, 14, 0x6a8287, 6)
    if (h === 106) {
      for (let j = -10; j <= 10; j++) B.box(j * 10, h + 5.91, 0, 10, 1.82, 16, stone)
    } else B.box(0, h + 6, 0, 206, 2, 16, stone)
    B.box(0, h - 6, 0, 206, 0.81, 16, 0xffae57, 7)
  }
}
function settlement(i, j, level) {
  const blocks = new Map(),
    yards = []
  let B = new Batch(),
    r = townSeed(i, j),
    x = i * X,
    z = j * Z
  if (i === -12 && j === -25 && level === 2) yards.push(...furniture())
  if (mod(i, 64) === 4 && j === -13) glasswater(B, x + shift(z), z)
  if (mod(i, 64) === 49 && j === 19) {
    aurora(B, x + shift(z), z)
    if (level === 2) install(B, 0)
  }
  if (mod(i, 64) === 26 && j === 3) {
    solstice(B, x + shift(z), z)
    if (level === 2) install(B, 1)
  }
  if (mod(i, 64) === 40 && j === 6) radioBase(B, level)
  if (mod(i, 64) == 0 && j === -16) {
    const barnSite = new Batch()
    barn(barnSite, x + 40, homeZ - 76, level === 2)
    yards.push([barnSite.build(), null, 'barn'])
    if (level === 2) {
      const drive = new Batch(),
        shed = new Batch()
      const mill = new Batch()
      pumpHouse(mill)
      pegs(mill)
      const garden = new Batch()
      kitchenGarden(garden)
      yards.push([garden.build(), null, 'garden'])
      yards.push([mill.build(), null, 'pump'])
      gate(drive)
      equipment(shed)
      for (let [x, z, w, d, h] of [
        [-5.96, 6.35, 1.34, 1.43, 1.01],
        [-5.47, 4.42, 1.17, 1.42, 1.01],
        [-4.87, -4.41, 2.31, 2.21, 1.11],
        [4.31, 7.67, 2.19, 1.08, 0.762],
        [-4.54, 8.76, 2.04, 0.94, 0.763],
      ])
        shed.block(x, h * 0.5, z, w, h, d)
      yards.push([drive.build(), null, 'gate'], [shed.build(), null, 'tools'])
    }
    for (let [u, v] of [
      [32, -37],
      [-84, -150],
    ]) {
      const homestead = new Batch(),
        shell = new Batch()
      const color = r(),
        style = r()
      let seed = 0
      let pick = () => (seed++ % 2 ? style : color)
      house(homestead, x + u, homeZ + v, pick, level === 2, true)
      if (level === 2) house(shell, x + u, homeZ + v, pick, false, true)
      yards.push([homestead.build(), shell.build(), 'farm'])
    }
  }
  if (urban(i, j)) {
    if (level === 2) {
      promenade(B, i, j)
      if (i === -15 && j === 19) {
        const shelter = new Batch(),
          cases = new Batch()
        pavilion(shelter, cases, display)
        yards.push([shelter.build(), null, 'stalls'], [cases.build(), null, 'counters'])
      }
      const publicLots = new Map()
      for (const lot of greens(i, j)) {
        const tile = [Math.floor(lot.u / 3), Math.floor(lot.v / 3)].join()
        if (!publicLots.has(tile)) publicLots.set(tile, new Batch())
        commons(publicLots.get(tile), lot)
      }
      for (const park of publicLots.values()) yards.push([park.build(), null, 'greens'])
      const boulevard = new Batch()
      avenue(boulevard, i, j)
      yards.push([boulevard.build(), null, 'sidewalk'])
      for (let cafe of cafes) {
        if (Math.abs(cafe.x - x) > X * 0.5 || Math.abs(cafe.z - z) > Z * 0.5) continue
        let room = new Batch()
        crockery(room, cafe)
        yards.push([room.build(), null, 'cafe'])
      }
    }
    const facades = new Map()
    for (const lot of blocksOf(i, j, r)) {
      let extra
      if (level === 2 && lot.h > 10.61) {
        const tile = [Math.floor(lot.u / 2), Math.floor(lot.v / 2)].join()
        if (!facades.has(tile)) facades.set(tile, new Batch())
        extra = facades.get(tile)
      }
      highrise(B, extra, lot, i, j, level)
    }
    for (const row of facades.values()) yards.push([row.build(), null, 'frontage'])
  }
  if (i === village[0] && j === village[1]) {
    const field = new Batch()
    stands(field, level === 2)
    yards.push([field.build(), null, 'ballpark'])
  }
  if (level) paddock(B, i, j)
  if (level) {
    for (let k = -16; k <= 16; k++)
      for (let t of [-1, 1]) {
        const plot = address(i, j, k, t)
        if (!plot) continue
        const shape = (B, detail) => cottage(B, plot, detail, gable)
        if (level === 2) {
          const id = Math.floor(k / 3)
          if (!blocks.has(id)) blocks.set(id, [new Batch(), new Batch()])
          const [near, far] = blocks.get(id)
          shape(near, true)
          shape(far, false)
        } else shape(B, false)
      }
  }
  const lots = [[B.build(), null], ...yards]
  for (let [close, shell] of blocks.values()) lots.push([buildRow(close), shell.build()])
  return lots
}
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
          if (end[1] < 12) continue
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
const roofs = []
export function sheltered(p) {
  p.roof = roofs.find((box) => p.y >= box[1] && p.y < box[1] + box[4] && contact(box, p.x, p.z))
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
  const homes = interiors(mat),
    shops = commercial(mat)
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
      detailed = p.y - ground(p.x, p.z) < 600 && localX,
      key = [a, b, high, detailed, extraZ].join()
    if (key === prev) return
    prev = key
    let next = new Map()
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
            !(mod(i, 64) === 0 && j === -16) &&
            !(mod(i, 64) === 4 && j === -13) &&
            !(mod(i, 64) === 40 && j === 6))
        )
          continue
        let group = cells.get(id)
        if (!group) {
          group = []
          for (let [g, far, tag] of settlement(i, j, level)) {
            if (!g) continue
            const ob = mesh(g, tag === 'trailInk' ? ink() : mat, 0)
            if (level >= 1)
              trimBatch(ob, /^(stalls|counters|farm|barn|cafe|frontage|garden|gate)$/.test(tag) ? 3.8 : 16)
            ob.userData.kind = 'buildings' + level
            if (far)
              Object.assign(ob.userData, { near: g, far, fastNear: 64, highNear: 218, kind: 'cottages' })
            if (tag) ob.userData.kind = tag
            if (tag === 'timber') Object.assign(ob.userData, { limit: 453, fastLimit: 138 })
            if (tag === 'trailInk') Object.assign(ob.userData, { limit: 158, fastLimit: 74 })
            if (tag === 'greens') Object.assign(ob.userData, { limit: 226, fastLimit: 55 })
            if (tag === 'sidewalk') Object.assign(ob.userData, { limit: 165, fastLimit: 46 })
            if (tag === 'frontage') Object.assign(ob.userData, { limit: 322, fastLimit: 69 })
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
    cells = next
  }
}
