import {M,colour,tone} from './material.js'
import {X,Y,Z,O,cross,sub,norm,mul,PI,TAU} from './casting.js'
import {nut,tube} from './fittings.js'
import {trunnion} from './ventPlan.js'
const {sin,cos,min,max}=Math
const [px,py,pz]=trunnion
const black=colour(M.enamel,0x152422),bottle=colour(M.green,0x215149)
const accent=colour(M.brass,0xc79962),bronze=colour(M.bronze,0x936331)
const patina=colour(M.copper,0x945a36),edge=tone(M.steel,.819)
const wire=colour(M.iron,0x393629),red=colour(M.flywheel,0x8c2925)
const cord=tone(M.rubber,.83)
const polar=(r,t,z)=>[r*cos(t),r*sin(t),z]
const both=[-1,1]
function stand(g){
 const ground=-py+.003
 g.place([0,ground,0],()=>{
    g.lathe(O,Y,[[0,.2],[.008,.207],[.014,.211],[.026,.211],
      [.031,.208,accent],[.037,.209,accent],[.044,.198],[.047,.186],
      [.073,.149],[.084,.126],[.089,.115,bronze],[.096,.105,bronze],
      [.108,.084],[.128,.058],[.147,.046],[.158,.046],[.166,.05,accent],
      [.174,.049,accent],[.181,.036],[.968,.034],[.972,.036,accent]],bottle,30)
    g.ring([0,.021,0],Y,.208,.011,.007,black,30)
    for(let j=0;j<6;j++){
       const t=j*TAU/6
       nut(g,[.183*cos(t),.046,.183*sin(t)],Y,.008,edge)
    }
    // Three positions of the speed lever and a raised indexing arrow.
    g.yaw([0,0,0],-2.69,()=>g.pitch([0,.073,.151],.519,()=>{
       g.bevel(0,0,0,.109,.008,.038,.004,black)
       g.bevel(0,.006,0,.087,.005,.012,.002,accent)
       g.box(0,.008,0,.083,.002,.007,cord)
       for(let j=-1;j<=1;j++){
         for(let k=0;k<j+2;k++)g.box(j*.036+k*.004-.002*(j+1),.0046,.011,.0018,.0022,.007,edge)
       }
       g.rod([-.008,.006,0],[-.011,.029,.006],.0048,edge,8)
       g.bevel(-.011,.028,.006,.018,.013,.028,.005,red)
    }))
    for(let y of [.196,.891,.917,.938])g.ring([0,y,0],Y,.0345,.006,.007,bronze,18)
    g.lathe(O,Y,[[.949,.039],[.964,.052],[.992,.05],[.999,.042],[1.002,.024],[1.14,.023,edge],
      [1.144,.039,accent],[1.163,.04],[1.171,.031],[1.181,.028]],black,18)
    g.rod([.041,.976,0],[.061,.976,0],.008,edge,8)
    g.rod([.061,.976,-.019],[.061,.976,.019],.0068,accent,8,true)
    g.bevel(-.68,.646,.966,.094,.143,.05,.007,M.cream)
    g.rod([-.68,.646,.886],[-.68,.646,.957],.026,black,11,true)
    for(let s of both)g.rod([-.68,.646+s*.056,.934],[-.68,.646+s*.056,.947],.0047,edge,8,true)
    // Rubber sheathed cord has enough slack to follow the post up.
    g.rod([0,.034,.188],[0,.024,.224],.011,black,8)
    tube(g,[[0,.024,.221],[.014,.006,.257],[.094,.005,.32],[.214,.005,.483],
       [.222,.005,.62],[.147,.005,.669],[-.027,.005,.655],[-.374,.005,.601],
       [-.521,.006,.615],[-.619,.017,.662],[-.679,.089,.684],[-.707,.164,.691],
       [-.717,.333,.696],[-.706,.481,.711],[-.681,.55,.743],[-.68,.617,.81],
       [-.68,.646,.905]],.0048,cord,.053,7,3)
 })
}
function motor(g){
 // Flanged induction motor. The vent openings alternate with ribs.
 g.lathe(O,Z,[[-.164,0],[-.164,.028],[-.159,.035,accent],[-.15,.036,accent],
   [-.137,.059],[-.124,.068],[-.091,.071],[-.083,.073,patina],
   [.036,.073],[.047,.076,bronze],[.052,.074],[.071,.061],[.086,.036,black],
   [.098,.034,edge],[.107,.028,bronze],[.108,.012]],bottle,23)
 for(let j=0;j<21;j++){
   const a=j*TAU/21
   g.roll(O,a,()=>{
      g.girder([0,.07,-.091],[0,.072,.029],.013,.009,black,X)
      g.girder([0,.071,-.107],[0,.074,.031],.007,.008,bottle,X)
      if(!(j%3))nut(g,[0,.055,.072],Z,.007,accent)
   })
 }
 g.lathe([0,.063,-.104],Y,[[0,.016],[.023,.016],[.026,.012],
     [.037,.009,edge],[.042,.019,bronze],[.049,.02,accent],[.054,.015],[.055,0]],black,12)
 g.rod([0,-.067,0],[0,-.104,0],.025,black,14)
 g.ring([0,-.098,0],Y,.026,.006,.013,accent,17)
 g.rod([0,0,.108],[0,0,.185],.011,edge,12)
 for(let s of both){
   g.rod([.068*s,0,0],[.079*s,0,0],.017,accent,12,true)
   nut(g,[s*.079,0,0],[s,0,0],.011,edge,true)
 }
}
function cage(g){
 for(let k=0;k<4;k++){
   const a=TAU*k/4+PI/4
   g.sweep([polar(.065,a,.044),polar(.078,a,.082),polar(.118,a,.096),polar(.201,a,.102),polar(.224,a,.128),
      polar(.232,a,.151)],.006,bottle,8)
   nut(g,polar(.231,a,.146),Z,.008,bronze)
 }
 // Each of the fine front ribs is part of one continuous U, brazed
 // to the motor-side spider and reinforced by three rolled hoops.
 for(let i=0;i<20;i++){
    const a=i*TAU/20
    const path=[[.078,-.183,.082],[.138,-.107,.108],[.211,-.041,.123],
       [.23,0,.15],[.232,.022,.181],[.228,.041,.203],[.191,.092,.226],
       [.099,.289,.239],[.036,.552,.243]]
    g.sweep(path.map(([r,t,z])=>polar(r,a+t,z)),.00229,i%5?wire:accent,5)
 }
 for(let [r,z,th] of [[.078,.082,.0036],[.105,.238,.0029],[.187,.226,.00321],[.232,.164,.0048],[.193,.119,.00324]]){
     g.torus([0,0,z],Z,r,th,r>.2?bronze:wire,41,6)
 }
 // Enamel letter on a spun badge with a raised brass edge.
 g.lathe(O,Z,[[.235,0],[.235,.037],[.239,.042],[.247,.042],[.25,.038],
     [.251,.034,black],[.251,0,black]],accent,23)
 g.ring([0,0,.251],Z,.029,.0014,.0013,bronze,27)
 for(let s of both){
   g.girder([s*.019,-.014,.252],[s*.013,.014,.252],.0036,.0017,accent,Y)
   g.girder([s*.013,.014,.252],[0,-.009,.252],.0039,.0017,accent,Y)
   g.rod([s*.024,-.014,.252],[s*.014,-.014,.252],.0014,accent,5)
 }
}
const knots=[[.027,-.242,.516],[.051,-.081,.583],[.094,.093,.572],
 [.154,.224,.53],[.182,.269,.453],[.196,.282,.322],[.204,.285,.166],[.205,.287,.042]]
function petal(g,j){
 const col=9,end=knots.length-1
 const pos=(i,k,s)=>{
    const [r,t,d]=knots[i]
    const q=(k-col*.5)/(col*.5)
    const z=.166+(.54-.88*r)*r*d*q+.0052*(1.-q*q)+s*.00127
    return polar(r,t+j*PI*.5+d*q,z)
 }
 const normal=(i,k,s)=>{
    const a=sub(pos(min(i+1,end),k,s),pos(max(0,i-1),k,s))
    const b=sub(pos(i,min(k+1,col),s),pos(i,max(0,k-1),s))
    return mul(norm(cross(a,b)),s)
 }
 for(let i=0;i<end;i++)for(let k=0;k<col;k++){
    const coords=[[i,k],[i+1,k],[i+1,k+1],[i,k+1]]
    for(let s of both){
       const q=s>0?coords:coords.slice().reverse()
       g.face(...q.map(a=>pos(...a,s)),k===0||i===end-1?bronze:accent,q.map(a=>normal(...a,s)))
    }
    function fold(a,b){
       g.face(pos(...a,-1),pos(...b,-1),pos(...b,1),pos(...a,1),patina)
    }
    if(!k)fold(coords[0],coords[1])
    if(k===col-1)fold(coords[2],coords[3])
    if(i===end-1)fold(coords[1],coords[2])
 }
}
function screw(g){
 g.lathe(O,Z,[[.115,.013],[.123,.031],[.146,.035],[.188,.034],[.197,.03],
    [.202,.026,accent],[.205,.012],[.205,0]],bottle,18)
 g.rod([0,0,.202],[0,0,.218],.009,bronze,10,true)
 for(let j=0;j<4;j++){
   petal(g,j)
   g.rod(polar(.021,j*PI*.5,.197),polar(.021,j*PI*.5,.2),.0038,edge,6,true)
 }
}
export function circulator(g){
 g.place(trunnion,()=>{
   g.batch('watchOffice',()=>stand(g))
   g.batch('oscillator',{animated:true},()=>{motor(g);cage(g)})
   g.batch('vanes',{animated:true},()=>screw(g))
 })
}
