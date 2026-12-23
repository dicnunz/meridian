// Fixed hardware is occluded in the hull casting. The wheel and
// throttle have their own castings, articulated about their spindles.
import {Shed,F,X,Y,Z,mul,plus,add,norm,sin,cos,TAU,sides,soft,list,at,
 nickel,steel,navy,lead,black,indigo,teak,deep,gold,brass,red,white} from './draw.js'
import {helmHub as hub,helmTilt} from '../../../src/helmPose.js'
import {plotPoint as pt,swivelAt} from '../../../src/valley/keel/pattern.js'

const seat=0xe1d6c2
const up=norm([0,1,-.367]),face=norm([0,.367,1])
const axis=[0,-sin(helmTilt),cos(helmTilt)]
const x=hub[0]
function chair(B){
 // Anodised pedestal, extending ram, split clamp and locking lever.
 B.turn([x,.332,.243],Y,[[0,.149],[.009,.148],[.016,.124],[.033,.071],[.069,.062],
   [.262,.062],[.267,.077,black,F.tyre],[.293,.077],[.295,.049],[.414,.046],
   [.427,.113],[.45,.113]],steel,F.chrome,21)
 B.round([x,.824,.249],[.298,.079,.274],.32,indigo,F.hide)
 B.round([x,.879,.23],[.301,.079,.257],.4,seat,F.hide)
 B.round([x,1.076,.468],[.302,.367,.074],.41,seat,F.hide)
 B.detail(1,()=>{
   for(let j=-2;j<=2;j++){
      const a=x+j*.093,b=.012*cos(j*.732)
      B.round([a,.922,.236],[.048,.038,.208+b],.51,seat,F.hide,16,6)
      B.round([a,1.168,.407-b],[.048,.232,.034],.513,seat,F.hide,16,8)
   }
   for(let k of sides){
      B.round([x+.264*k,1.166,.449],[.047,.26,.085],.427,indigo,F.hide,16,9)
      B.rod([x+k*.239,.781,.254],[x+k*.239,.882,.46],.027,steel,F.chrome,14)
      B.rod([x+k*.239,.882,.46],[x+k*.238,1.266,.49],.027,steel,F.chrome,14)
      B.rod([x+.19*k,.768,.27],[x,.768,.27],.021,lead,F.iron,12)
   }
   for(let j=0;j<8;j++){
      const a=j*TAU/8
      B.screw([x+.128*cos(a),.347,.243+.128*sin(a)],.012,Y,nickel,F.chrome,j*.71)
   }
   B.rod([x,.621,.24],[x+.169,.628,.139],.009,steel,F.chrome,10)
   B.round([x+.183,.628,.132],[.031,.019,.019],.739,black,F.tyre,12,7)
   B.rope(list(43,t=>[x+.299*soft(cos(t*TAU),.397),.853,.252+.261*soft(sin(t*TAU),.336)]),
    .0042,brass,F.stitch,6)
 })
}
function shaft(B){
 B.turn(hub,axis,[[-.329,.075],[-.271,.077],[-.26,.084,nickel,F.chrome],
    [-.249,.071],[-.221,.066],[-.207,.056,lead,F.iron],[-.126,.054,nickel,F.chrome],
    [-.116,.06],[-.111,.058],[-.106,.06],[-.097,.058],
    [-.094,.049,brass,F.bronze],[-.088,.046],[-.046,.045,nickel,F.chrome],[-.034,.039]],
    black,F.tyre,32)
 for(let j=0;j<4;j++){
   const d=-.199+j*.017
   B.turn(hub,axis,[[d,.054],[d+.003,.058],[d+.011,.059],[d+.014,.055]],deep,F.tyre,22)
 }
}
function plotter(B){
 // The extrusion wraps the electronics. Pips on the keys are physically
 // raised so they still catch a little deck light with the plotter off.
 const shell=0x263639
 const radius=.0246
 function flange(a,b,c,m) {
   // Each face of the rectangular lip and each quarter circle sampled
   // separately. No lost corners or slanted strips crossing the display.
   const point=(k,t,w)=>{
     const [x,y,z]=w
     const phase=(k+t)*TAU/4
     return pt(x*(k===0||k===3?1:-1)+radius*cos(phase),
        y*(k<2?1:-1)+radius*sin(phase),z)
   }
   for(let k=0;k<4;k++){
     B.patch(9,1,(u,v)=>point(k,u,v?b:a),c,m)
     B.patch(1,1,(u,v)=>point(u?(k+1)%4:k,1-u,v?b:a),c,m)
   }
 }
 const stack=[
    [.193,.106,-.071],[.214,.125,-.058],[.22,.128,-.042],
    [.22,.128,-.013],[.218,.126,-.011],[.22,.128,-.009],[.219,.127,.001],
    [.214,.126,.008],[.207,.118,.011],[.188,.103,.011],[.184,.099,.006]
 ]
 for(let i=1;i<stack.length;i++)
   flange(stack[i-1],stack[i],[lead,deep,shell,black,lead,shell,black,shell,deep,0x0e191e][i-1],
     i<3||i===9?F.iron:F.tyre)
 B.plate(pt(0,0,-.064),mul(X,.419),mul(up,.26),F.tyre,black)
 B.plate(pt(0,0,-.001),mul(X,.419),mul(up,.26),F.tyre,black)
 for(const k of sides){
   const y=.125*k
   for(const s of sides)
     B.screw(pt(.211*s,y,.011),.0042,face,steel,F.chrome,k*s*.5)
   B.rod(pt(.171*k,-.13,-.039),[.32+.171*k,.868,-.578],.019,steel,F.chrome,11)
   B.turn(pt(.21*k,.025,-.029),mul(X,k),[[0,.023],[.059,.024],[.061,.021],
     [.066,.021,indigo,F.enamel],[.067,0]],black,F.tyre,11)
   B.rod(pt(.259*k,.025,-.029),pt(.259*k,-.128,-.029),.009,lead,F.iron,11)
 }
 for(let j=-3;j<=3;j++){
   const x=j*.0471
   B.turn(pt(x,-.136,.01),face,[[0,.0096],[.004,.0094],[.0056,.0081],
     [.0056,0,j===3?red:0x485a5d,F.ink]],black,F.tyre,16)
   const a=pt(x,-.136,.0159)
   B.plate(a,mul(X,.0079),mul(up,.0016),F.ink,nickel)
   if(j===2||j===3)B.plate(plus(a,face,.00018),mul(X,.0016),mul(up,.006),F.ink,nickel)
 }
 B.rod(pt(-.224,.088,.01),pt(-.224,.088,.012),.003,0x54baa3,F.glow,10)
 for(let j=-4;j<=4;j++){
    B.rod(pt(.218,.043+j*.009,.011),pt(.23,.043+j*.009,.011),.002,black,F.tyre,7)
 }
}
function quadrant(B){
 const [x,y,z]=swivelAt
 B.round([x,y-.029,z-.028],[.096,.083,.129],.233,navy,F.ink,24,10)
 B.round([x,y+.051,z-.022],[.099,.017,.126],.313,nickel,F.chrome,26,8)
 // Stainless bezel, moulded slot and index marks around neutral.
 B.round([x,y+.066,z],[.034,.005,.084],.248,lead,F.iron,24,7)
 B.round([x,y+.068,z],[.024,.006,.078],.288,deep,F.tyre,22,6)
 for(const k of sides){
   for(const a of [-.121,.074])
      B.screw([x+.072*k,y+.066,z+a],.006,Y,steel,F.chrome,.877*k+a)
   for(let j=-3;j<=3;j++){
      B.box(x+.048*k,y+.068,z-.001*j-.017*j,j?.015:.019,.0017,j?.0027:.0044,
       j?black:red,F.enamel)
   }
   B.rod([x+.055*k,.791,-.406],[x+.055*k,.717,-.536],.011,steel,F.chrome,11)
 }
 B.turn([x,.827,-.296],Z,[[-.018,.022],[.009,.023],[.013,.019],
   [.017,.014,red,F.enamel],[.018,0,red,F.enamel]],lead,F.iron)
 B.rope(list(95,t=>[x+.012*cos(t*TAU*6.75),.826-.203*t,-.262+.012*sin(t*TAU*6.75)]),
    .0033,0xbf481c,F.tyre,6,Y)
 B.rod([x,.827,-.281],[x+.012,.826,-.262],.004,0xbf481c,F.tyre,7)
 B.rod([x,.622,-.273],[x,.585,-.269],.004,0xbf481c,F.tyre,7)
 B.rope(list(15,t=>[x+.009*sin(t*TAU),.575+.01*cos(t*TAU),-.269]),.0026,steel,F.chrome,6,Z)
 B.round([x,.567,-.267],[.005,.011,.003],.277,lead,F.iron,8,4)
}
function transom(B){
 for(const k of sides){
   B.rod([k*.847,.78,2.291],[k*.847,.075,2.291],.028,nickel,F.chrome,12)
   B.rod([k*.43,.79,2.286],[k*.827,.79,2.286],.027,steel,F.chrome,12)
   B.rod([k*.683,.824,2.153],[k*.683,1.024,2.153],.019,steel,F.chrome,10)
   B.turn([k*.683,1.017,2.153],Y,[[0,.021],[.01,.041],[.028,.041,white,F.glow],
     [.035,.039],[.037,0]],nickel,F.chrome,14)
   B.box(k*.648,.529,2.278,.406,.216,.04,brass,F.bronze)
   for(let u of sides)for(let v of sides)
      B.screw([k*.648+.195*u,.529+v*.098,2.298],.0062,Z,nickel,F.chrome,k*v)
   B.turn([k*.418,.925,2.227],Z,[[-.084,.054],[.047,.047],[.056,.036,nickel,F.chrome],
       [.068,.029,white,F.glow],[.076,.021,white,F.glow],[.081,0,white,F.glow]],deep,F.iron,16)
 }
}
export function bridge(B){
 chair(B)
 B.detail(1,()=>{
   shaft(B)
   quadrant(B)
   transom(B)
   plotter(B)
   B.turn([.46,1.27,-.78],Y,[[0,.074],[.014,.074],[.017,.068],
     [.017,.061],[.002,.061,black,F.tyre]],brass,F.bronze,37)
   B.rod([.46,1.28,-.852],[.46,1.295,-.852],.0029,0xff794a,F.glow,8)
 })
}
export function throttle(){
 const B=new Shed()
 B.rod([0,.045,0],[0,.208,0],.014,nickel,F.chrome,21,.011)
 B.round([0,.092,0],[.019,.041,.019],.412,black,F.tyre,18,9)
 for(let j=0;j<4;j++){
   const a=.086+j*.011
   B.turn([0,a,0],Y,[[0,.019],[.003,.024],[.008,.024],[.009,.019]],lead,F.tyre,19)
 }
 // Turned pearwood and the kill button on the end of its stem.
 B.turn([0,.206,0],Y,[[-.029,.012],[-.026,.016],[-.022,.017],[0,.02],
   [.016,.017],[.017,0]],steel,F.chrome,16)
 for(let s of sides){
    B.turn([0,.218,0],mul(X,s),[[0,.034],[.022,.032],[.042,.032],[.053,.035],
     [.056,.035,nickel,F.chrome],[.059,.036,black,F.tyre],
     [.064,.035,nickel,F.chrome],[.073,.03,nickel,F.chrome],[.075,.024,steel,F.chrome],
     [.075,.017,black,F.tyre],[.081,.016,s>0?gold:red,F.enamel],[.083,0,s>0?gold:red,F.enamel]],
    teak,F.oak,25)
 }
 return B.made()
}
