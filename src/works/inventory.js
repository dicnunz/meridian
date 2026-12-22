// The third engine is stopped. A worn bronze bush, a new bearing from
// stores and the tools needed to measure and reassemble them are laid
// out on the two different work surfaces. Small dimensions are in mm.
import {M,colour,tone} from './material.js'
import {X,Y,Z,O,PI,TAU,radial} from './casting.js'
import {plateUV} from './legend.js'
const degree=PI/180,bright=tone(M.steel,1.19)
const boiled=colour(M.timber,0x7c3c21)
const oxide=colour(M.flywheel,0x952719)
const blue=colour(M.enamel,0x164045)
const dark=colour(M.iron,0x3d3833)
const vector=(x,y,z)=>[x*.001,y*.001,z*.001]
function ironBearing(g){
 // The balls show between the two races. A thin brass retainer is
 // visible below their equators.
 for(let r of [.053,.092]){
    const inner=r-.009,outer=r+.009
    g.lathe(O,Y,[[0,inner+.002],[0,outer-.002],[.002,outer],[.026,outer],[.029,outer-.002],
      [.029,inner+.002],[.026,inner],[.002,inner],[0,inner+.002]],bright,32)
    g.ring([0,.029,0],Y,r+.003,.0014,.00056,M.coal,30)
 }
 g.ring([0,.009,0],Y,.0725,.02,.004,M.bronze,28)
 for(let j=0;j<17;j++){
    const o=radial(X,Z,TAU*j/17,.0725)
    g.lathe(o,Y,[[.004,.003],[.008,.009],[.0145,.0105],[.021,.0089],[.024,.005],[.025,0]],M.steel,9)
 }
}
function vernier(g,x,z,yaw){
 g.yaw([x,0,z],yaw*degree,()=>{
   g.bevel(.012,.006,0,.289,.007,.023,.0014,bright)
   g.bevel(.065,.011,0,.157,.002,.009,.0009,M.zinc)
   for(let i=0;i<=63;i++){
     const w=!(i%10)?.010:!(i%5)?.007:.004
     g.plane([.004*i-.116,.00965,.011-w*.5],[.00082,0,0],[0,0,-w],M.tar)
   }
   g.bevel(.164,.0053,0,.038,.003,.006,.00096,bright)
   for(let i of [-1,1]){
      let a=-.084+i*.043
      g.bevel(a,.007,0,.026,.014,.033,.002,M.steel)
      if(i>0){
        g.bevel(a,.008,0,.053,.016,.028,.002,M.iron)
        g.bevel(a,.017,0,.042,.002,.018,.0008,bright)
        g.rod([a,.009,-.015],[a,.009,-.023],.006,M.brass,10,true)
        for(let j=-4;j<=4;j++)g.plane([a+j*.0034,.01812,.004],[.00093,0,0],[0,0,-.007],dark)
      }
      g.girder([a,.006,.011],[a-.004*i,.006,.054],.01,.018,M.steel,Y,.001)
      g.girder([a-.003*i,.006,.046],[a-.007*i,.006,.072],.009,.011,bright,Y,.001)
      g.girder([a-i*.006,.006,-.012],[a+i*.006,.006,-.038],.009,.009,M.steel,Y,.001)
   }
 })
}
function flatNut(g,x,z,angle,r=14,d=10,mat=M.steel){
 g.yaw(vector(x,0,z),angle*degree,()=>{
    const b=r*.001,h=d*.001
    g.lathe(O,Y,[[0,.45*b],[0,b*.87],[h*.17,b],[h*.84,b],[h,b*.86],[h,.53*b],[h*.84,.46*b],[0,.45*b,dark]],mat,6)
 })
}
function driver(g,x,z,yaw,mat,len=96,r=13){
 g.yaw(vector(x,r,z),yaw*degree,()=>{
   const b=.001*len,d=.001*r
   g.lathe(O,X,[[-.054,0],[-.053,d*.648],[-.048,d],[-.014,d],[.009,d*.791],
     [.019,d*.982],[.024,d*.956],[.029,d*.635,M.brass],[.041,d*.635,M.brass],
     [.041,.0036,bright],[b,.0036,bright]],mat,10,Y)
   g.girder([b,0,0],[b+.017,0,0],.002,.008,bright,Y,.00093)
 })
}
function drawer(g){
 // The inner deck of the portable steel chest sits below the lid.
 g.yaw([8.667,.2759,11.851],-78*degree,()=>{
    g.bevel(-.113,.009,-.003,.346,.018,.129,.004,boiled,32)
    for(let i=0;i<9;i++){
      const p=[-.258+.035*i,.018,-.019],r=.008+i*.000976,h=.029+.002*i
      g.lathe(p,Y,[[0,r],[h*.2,r],[h*.26,r*.912],[h*.68,r*.912],[h*.786,r],
       [h-.002,r],[h,r-.001],[h,r*.757],[h-.004,r*.723,M.zinc],[h*.735,r*.723,dark],
       [h*.724,0,M.soot]],bright,10)
    }
    g.bevel(-.109,.026,.035,.315,.016,.016,.004,bright)
    g.rod([-.255,.025,.035],[-.109,.025,.035],.013,blue,9,true)
    g.lathe([.029,.034,.035],Y,[[-.017,0],[-.017,.021],[.003,.021],[.005,.017],[.005,.011,M.brass],[.011,.011],[.011,0]],M.iron,14)
    for(let i=0;i<4;i++)driver(g,139,-48+38*i,[-4,-5,0,2][i],[M.warn,oxide,blue,boiled][i],[91,116,83,98][i],14)
    g.rod([-.282,.012,.102],[.062,.012,.128],.009,bright,12,true)
    g.rod([-.058,.013,.083],[.032,.013,.087],.008,M.zinc,10,true)
    flatNut(g,223,133,10,26,14,M.bronze)
    flatNut(g,157,142,21,24,13,M.copper)
    flatNut(g,99,138,-23,23,16,M.steel)
    g.ring([-.236,.005,.151],Y,.028,.014,.01,M.bronze,16)
    g.ring([-.147,.005,.156],Y,.023,.014,.01,M.copper,14)
 })
}
function trolley(g){
 g.yaw([7.129,.904,5.835],-54*degree,()=>{
   g.place([.099,0,.147],()=>ironBearing(g))
   g.yaw([-.119,0,.174],-.371,()=>{
     // Worn split bushing, with its lubrication groove.
     g.lathe(O,Y,[[0,.053],[0,.091],[.016,.091],[.019,.081],[.019,.067],[.022,.063],[.091,.063],
        [.094,.061],[.093,.054],[.053,.054],[.052,.057,dark],[.046,.057],[.045,.054],[0,.054]],M.bronze,31,X,.037,TAU-.033)
     for(let t of [0,TAU-.051]){
        g.yaw(O,-t,()=>g.box(.058,.05,.0001,.009,.084,.003,M.copper))
     }
   })
   g.ring([.112,.003,-.122],Y,.095,.019,.006,M.rubber,29)
   g.ring([.112,.004,-.122],Y,.064,.032,.008,M.copper,28)
   flatNut(g,111,-122,-15,23,25,M.steel)
   g.yaw([-.194,.0007,-.197],-.116,()=>{
     g.bevel(0,.002,0,.292,.004,.182,.0015,M.paper,32)
     g.plane([0,.00472,0],[.274,0,0],[0,0,-.17],M.chart,plateUV('plan'))
     g.rod([-.104,.011,.076],[.066,.011,.063],.0066,oxide,6,true)
     g.rod([.066,.011,.063],[.082,.011,.0617],.0064,M.teak,6,true,.001)
   })
   const row=[[-247,77,20],[-252,142,17],[-329,196,16],[-217,239,17],[-289,227,17]]
   for(let [i,[a,b,r]] of row.entries())flatNut(g,a,b,7*i,r,14,i%2?M.zinc:bright)
   g.ring([.335,.005,.213],Y,.043,.023,.01,M.zinc,16)
   g.ring([.405,.005,.27],Y,.028,.011,.01,bright,14)
 })
}
function tools(g){
 g.yaw([8.553,1.0202,8.819],-83*degree,()=>{
   driver(g,-109,-.6,-3,M.warn,114,12)
   driver(g,87,-32,178,oxide,88,11)
   g.rod([-.155,.007,.046],[.13,.007,.028],.006,bright,9,true)
   flatNut(g,-119,73,15,17,10,M.brass)
   flatNut(g,-73,77,10,15,10,M.zinc)
   flatNut(g,90,63,0,15,13,M.bronze)
 })
 g.yaw([8.626,.917,10.088],-PI/2,()=>{
    vernier(g,.018,-.068,-14)
    const stem=[.181,0,.17]
    g.lathe(stem,Y,[[0,.044],[0,.066],[.067,.066],[.069,.073],[.098,.073],
      [.102,.068],[.102,.045],[.098,.042,M.brass],[0,.042,dark]],M.bronze,18)
    g.ring([.042,.006,.094],Y,.051,.016,.012,M.steel,18)
    g.ring([.042,.009,.094],Y,.022,.013,.018,M.copper,14)
    g.ring([-.105,.005,.09],Y,.073,.023,.01,M.rubber,20)
    flatNut(g,-107,86,0,19,19,M.steel)
    flatNut(g,247,31,27,19,21,M.brass)
    flatNut(g,281,105,-17,18,24,M.steel)
    g.ring([-.201,.009,-.034],Y,.041,.018,.018,M.copper,16)
    driver(g,-232,264,88,boiled,82,13)
 })
}
export function inventory(g){
 g.batch('toolSteel',{sampling:.827},()=>{
   drawer(g)
   trolley(g)
   tools(g)
 })
}
