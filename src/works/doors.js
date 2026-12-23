// The double doors swing out toward the lake and rest at different
// angles against their stops. Hinge positions are shared with collision.
import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,pseudo} from './casting.js'
import {tube,nut,plank} from './fittings.js'
import {doorStops} from './portico.js'

const band=colour(M.green,0x184446)
const slate=colour(M.paint,0x254446)
const raised=colour(M.paint,0x305856)
const verd=colour(M.paint,0x3e6661)
const dark=colour(M.paint,0x213735)
const bronze=tone(M.bronze,.922),gold=colour(M.brass,0xb3844a)
const steel=tone(M.steel,.58),black=tone(M.iron,.68)
const pin=colour(M.brass,0xd2aa69)
const pair=[-1,1]
const lead=colour(M.glass,0x3e7772)
const light=colour(M.glass,0xd8dbcf)
const honey=colour(M.glass,0xb68642)

function transom(g){
 const spacing=.612
 const h=3.101
 const head=(h,w,d,mat)=>plank(g,21*h,()=>g.box(0,h,-.341,3.89,w,d,mat,12))
 head(2.896,.111,.162,slate)
 head(2.952,.019,.183,raised)
 head(2.855,.021,.186,band)
 head(3.272,.103,.155,slate)
 head(3.213,.031,.168,raised)
 g.box(0,2.829,-.388,3.895,.037,.078,steel)
 // Sea green edges around the central field echo the wheel.
 for(let j=-3;j<3;j++){
   const u=(j+.5)*spacing
   g.batch('leaded',()=>{
    g.plane([u,h-.021,-.341],[spacing,0,0],[0,.272,0],Math.abs(j+.5)===2.5?lead:light)
   })
   for(const dir of pair){
     const z=-.341+dir*.036
     const x=u+dir*.119
     g.girder([x-dir*.099,2.948,z],[x+dir*.143,3.219,z],.025,.02,bronze,Z)
     g.girder([x-dir*.099,3.219,z],[x+dir*.143,2.948,z],.018,.019,bronze,Z)
   }
   g.ring([u,3.082,-.341],Z,.069,.016,.08,bronze,16)
   g.rod([u,3.082,-.396],[u,3.082,-.288],.062,gold,16,true)
   for(const dir of pair)nut(g,[u,3.082,-.342+dir*.053],[0,0,dir],.026,pin)
 }
 for(let j=-3;j<=3;j++){
   const wide=Math.abs(j)%3===0
   const p=j*spacing
   g.box(p,3.092,-.341,wide?.092:.052,.268,.126,raised,48)
   for(const s of pair)g.box(p,3.074,-.341+.066*s,wide?.031:.017,.262,.017,bronze,48)
 }
 for(let s of pair){
   const a=s*1.903
   g.box(a,1.641,-.347,.091,3.274,.146,slate,48)
   g.box(s*1.866,1.417,-.268,.052,2.83,.032,raised,48)
   g.box(s*1.882,1.419,-.414,.088,2.819,.052,dark,48)
   g.box(s*1.918,3.1,-.357,.1,.282,.13,slate,48)
   for(let i=0;i<2;i++)
     g.box(s*(1.914+i*.046),1.635,.005,.027,3.252,.57,i?slate:verd,48)
 }
 // Slotted threshold with countersunk fasteners.
 g.box(0,.004,-.309,3.836,.017,.254,steel,32)
 for(let z of [-.433,-.403,-.359,-.288,-.236,-.198])
   g.box(0,.013,z,3.85,.008,.009,z===-.236?gold:black,32)
 for(let i=-8;i<=8;i++)for(let z of [-.263,-.376]){
   const a=.222*i
   g.rod([a,.011,z],[a,.015,z],.009,bronze,7,true)
 }
}

function escutcheon(g,x,s){
 const axis=[0,0,s]
 const q=(h,z)=>[x,h,z*s]
 g.bevel(x,1.123,.046*s,.098,.337,.023,.007,bronze)
 for(let h of [.992,1.245])nut(g,q(h,.057),axis,.009,pin)
 g.lathe(q(1.043,.057),axis,[[0,.024],[.007,.023],[.01,.017],[.01,0]],gold,14)
 g.box(x,1.043,.067*s,.004,.021,.003,M.soot)
 g.lathe(q(1.162,.056),axis,[[0,.038],[.012,.037],[.019,.031],[.023,.022],[.043,.018],
   [.055,.025],[.068,.034],[.083,.035],[.103,.029],[.114,.014],[.115,0]],pin,16)
}

function kickplate(g,s){
 const w=1.835
 g.box(.929,.167,s*.041,w,.184,.015,tone(M.bronze,.73))
 for(const h of [.093,.242])for(let i=0;i<=8;i++){
   const x=.036+i*.2224
   g.rod([x,h,s*.047],[x,h,s*.051],.0096,steel,8,true)
 }
 // Recessed timber panels above the kick plate.
 for(let j=0;j<2;j++){
   const x=.521+.812*j
   g.bevel(x,.611,s*.025,.651,.46,.025,.009,raised)
   for(let d of pair){
     g.box(x+.353*d,.611,s*.041,.034,.542,.019,verd,48)
     g.box(x,.611+d*.261,s*.042,.723,.032,.023,verd)
     g.box(x+d*.331,.611,s*.029,.023,.473,.032,dark)
     g.box(x,.611+d*.241,s*.033,.676,.017,.028,dark)
   }
 }
}
function hinge(g,h,s){
 for(let dir of pair){
   g.box(.113,h,dir*.043,.241,.077,.018,black)
   g.box(.216,h,dir*.056,.128,.038,.014,steel)
   for(let a of [.037,.089,.251])nut(g,[a,h,dir*(a>.2?.063:.051)],[0,0,dir],.016,bronze)
 }
 g.lathe([0,h,s*.032],Y,[[-.103,0],[-.101,.016],[-.086,.026],
   [-.076,.027],[-.066,.024],[.051,.024],[.061,.03],[.079,.029],
   [.088,.016],[.096,.015,gold],[.105,0,gold]],steel,11)
}
function pushBar(g,s){
 // Pull handles on the quayside. A full-width bar faces the hall.
 for(let j=0;j<2;j++){
   const x=.25+1.262*j
   g.bevel(x,1.011,s*.073,.089,.137,.081,.011,bronze)
   g.box(x,1.012,s*.117,.044,.071,.05,steel)
   for(let i of pair)nut(g,[x,1.011+i*.051,.112*s],[0,0,s],.013,gold)
 }
 g.lathe([0,1.015,s*.144],X,[[.196,0],[.197,.022],[.213,.035],[.291,.035],
    [.301,.026],[1.468,.026,pin],[1.478,.035],[1.552,.035],[1.569,.021],[1.57,0]],gold,14)
 tube(g,[[1.717,.814,-s*.035],[1.717,.814,-s*.131],
    [1.717,1.377,-s*.131],[1.717,1.377,-s*.036]],.016,pin,.039,9)
 for(let h of [.814,1.377]){
   g.rod([1.717,h,-s*.034],[1.717,h,-s*.069],.037,gold,13,true)
 }
}

function leaf(g,side){
 const rng=pseudo(9371+side)
 // Long mortised stiles with a weathered brass edge on the leading side.
 g.bevel(.083,1.417,0,.144,2.747,.082,.007,slate)
 g.bevel(1.763,1.417,0,.176,2.747,.082,.007,raised)
 g.box(1.851,1.411,0,.007,2.726,.059,bronze)
 for(let y of [.32,.59,.962,1.352,1.896,2.353,2.743])
   nut(g,[1.854,y,0],X,.009,steel)
 g.box(1.855,1.061,0,.017,.051,.027,pin)
 plank(g,27+side,()=>{
   g.box(.914,2.715,0,1.539,.147,.077,raised,12)
   g.box(.919,.168,0,1.538,.244,.079,dark,12)
   g.box(.918,1.034,0,1.537,.317,.078,slate,12)
 })
 g.box(.931,.613,0,.116,.675,.063,raised,48)
 g.box(.927,.594,0,1.561,.674,.043,dark,60)
 const pitch=.386
 for(let i=0;i<=4;i++){
   const x=.147+i*pitch
   g.box(x,1.911,0,.038,1.487,.066,tone(verd,.87+rng()*.201),48)
   for(let s of pair)g.box(x,1.921,.034*s,.019,1.46,.017,band,48)
   if(i===4)break
   for(let j=0;j<4;j++)g.batch('leaded',()=>{
     const tint=(i===0||i===3)&&(j===3||j===0)?(j===3?honey:lead):light
     g.plane([x+.5*pitch,1.181+.366*(j+.5),0],[pitch,0,0],[0,.366,0],tint)
   })
 }
 for(let j=0;j<=4;j++){
   const y=1.181+j*.366
   g.box(.921,y,0,1.56,.027,.044,raised,12)
   for(const s of pair)g.box(.918,y,s*.027,1.56,.016,.014,bronze,12)
 }
 for(let z of pair){
    kickplate(g,z)
    g.box(.925,.901,z*.044,1.566,.043,.025,raised,12)
    g.box(.924,1.167,z*.045,1.593,.056,.027,verd,12)
 }
 pushBar(g,-side)
 escutcheon(g,1.752,-side)
 for(let y of [.291,1.102,2.658])hinge(g,y,side)
 // A sprung foot engages a socket under the open leaf.
 const a=1.631
 g.rod([a,.011,0],[a,.071,0],.022,steel,9)
 g.lathe([a,0,0],Y,[[-.009,.068],[.009,.067],[.015,.054],[.016,.028],[.012,.014]],black,13)
 g.bevel(a,.168,.051*side,.082,.216,.023,.007,steel)
 tube(g,[[a,.232,side*.052],[a,.232,side*.091],[a+.074,.232,side*.091]],.012,gold,.026,7)
}
export function shipDoors(g){
 transom(g)
 for(const {side,x,z,theta} of doorStops){
   g.yaw([x,0,z],theta,()=>leaf(g,side))
   for(const h of [.291,1.102,2.658]){
     g.box(x+.067*side,h,z+.037,.143,.126,.104,black)
     g.rod([x+.076*side,h,z-.034],[x+.076*side,h,z+.007],.032,bronze,10,true)
   }
 }
}
