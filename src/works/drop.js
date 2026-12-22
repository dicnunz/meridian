// A retractable hand lamp clipped into the bottom of the travelling
// hook. The enamel drum lives on the outer cheek, clear of all four
// wire falls. The work flex has slack below the bottom fairlead.
import {M,colour} from './material.js'
import {X,Y,Z,O,PI,TAU,plus,radial} from './casting.js'
import {nut} from './fittings.js'
import {gantryPosition} from './bounds.js'
import {portable} from './addresses.js'
const frame=colour(M.flywheel,0xad4119)
const iron=colour(M.iron,0x414440)
const black=colour(M.coal,0x282525)
const olive=colour(M.green,0x244036)
const flex=colour(M.rubber,0xac4d22)
const milk=colour(M.globe,0xffecc2)
function drum(g){
 g.place([-.848,9.925,.016],()=>{
   g.bevel(.184,.124,0,.193,.212,.138,.009,iron)
   g.lathe(O,Z,[[-.127,.0],[-.124,.178],[-.104,.217],[-.067,.218],[-.067,.126],
    [.076,.126], [.076,.216],[.104,.215],[.126,.19],[.126,.158],[.122,.157],
    [.122,.098],[.129,.092],[.129,0]],frame,24)
   g.lathe(O,Z,[[.123,.064],[.142,.064],[.151,.053],[.151,.024],[.163,.023],[.163,0]],black,12)
   for(let j=0;j<7;j++)nut(g,plus(radial(X,Y,j*TAU/7,.174),Z,.124),Z,.009,M.bronze)
   const cord=[]
   for(let i=0;i<=100;i++){
      const t=i*TAU/20
      cord.push([Math.cos(t)*.159,-Math.sin(t)*.159,(i-48)*.00117])
   }
   cord.push([.159,-.146,.061],[.15,-.183,.066],[.143,-.212,.069])
   g.sweep(cord,.009,flex,7)
   g.bevel(.148,-.197,.052,.073,.058,.142,.009,black)
   g.rod([.148,-.217,.069],[.148,-.261,.069],.021,M.brass,8,true)
 })
}
function handle(g){
 // The bail sits on the inner radius of the hook. Its two ends are
 // folded into studs which let the handle rotate independently.
 const reach=.102,top=gantryPosition.h-.808-portable.y
 const path=[[0,.274,-.043],[0,.318,-.08]]
 for(let i=0;i<=17;i++){
   const phi=PI*i/17
   path.push([0,top-reach+Math.sin(phi)*reach,-reach*Math.cos(phi)])
 }
 path.push([0,.318,.08],[0,.274,.043])
 g.sweep(path,.0078,M.steel,8)
 g.rod([0,.274,-.053],[0,.274,.053],.014,M.brass,9,true)
 g.lathe(O,Y,[[.061,.031],[.084,.039],[.132,.037],[.133,.043],[.152,.043,M.brass],
    [.154,.033,M.brass],[.162,.033,M.teak],[.177,.03,M.teak],
    [.226,.03,M.teak],[.244,.032,M.teak],[.253,.037,M.teak],
    [.261,.041],[.286,.042],[.293,.038],[.298,0]],black,16)
 g.rod([-.027,.269,0],[-.076,.272,0],.017,black,10,true,.014)
 g.rod([0,.116,.027],[0,.116,.055],.013,M.brass,8,true)
 g.rod([0,.116,.053],[0,.116,.066],.01,frame,12,true)
}
function grille(g){
 g.lathe(O,Y,[[.07,.034],[.068,.064],[.054,.099],[.047,.102,M.brass],
    [.044,.114,M.brass],[.05,.119,M.brass],[.058,.119],[.088,.05],[.097,.042],[.091,.031]],olive,24)
 g.lathe(O,Y,[[-.071,0],[-.067,.023],[-.056,.043],[-.036,.057],[-.011,.063],
    [.014,.059],[.053,.036],[.072,.028],[.093,.028,M.ivory]],milk,18)
 for(let j=0;j<10;j++){
   const axis=radial(X,Z,(j+.5)*TAU/10)
   const path=[[.051,.102],[.016,.102],[-.057,.096],[-.081,.083],[-.096,.066],[-.105,.039],[-.107,.021]]
   g.sweep(path.map(([y,r])=>plus([0,y,0],axis,r)),.0038,M.zinc,6)
 }
 g.torus([0,-.036,0],Y,.101,.0045,M.bronze,25,7)
 g.torus([0,.02,0],Y,.105,.004,M.zinc,24,7)
 g.rod([0,-.112,0],[0,-.102,0],.025,iron,14,true)
 nut(g,[0,-.111,0],[0,-1,0],.011,M.brass)
}
export function troubleLight(g){
 drum(g)
 const y=portable.y
 g.place([0,y,0],()=>{
   handle(g)
   grille(g)
 })
 const cable=[[-.7,9.686,.085],[-.691,9.14,.078],[-.68,7.485,.067],[-.67,5.483,.06],
   [-.661,4.29,.059],[-.655,3.24,.074],[-.647,2.804,.081],[-.633,2.611,.085],
   [-.608,2.49,.089],[-.562,2.396,.085],[-.51,2.352,.079],[-.447,2.337,.071],
   [-.376,2.353,.061],[-.262,2.438,.044],[-.178,2.487,.023],[-.126,2.505,.008],[-.07,y+.272,0]]
 g.sweep(cable,.009,flex,8)
 g.rod([-.655,3.21,.074],[-.655,3.27,.074],.021,black,9,true)
}
