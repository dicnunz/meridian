// A high pressure line dropped beside the portable compressor. The
// first three turns sit on the flags. The loose end doubles back over
// them, supported at the crossings instead of cutting through the coil.
import {M,colour} from './material.js'
import {PI,TAU,X,Y,Z,plus,blend,dot,sub,mag} from './casting.js'
import {valve} from './fittings.js'
import {gauge} from './indicators.js'
const r=.0145
const end=[8.382,.454,-1.271],angle=-13*PI/180
const u=[Math.cos(angle),0,-Math.sin(angle)],w=[Math.sin(angle),0,Math.cos(angle)]
const station=plus(end,w,.126)
const connector=plus(station,u,-.153)
const hand=[7.663,.021,.576],rotation=.586
const turn=[Math.sin(rotation),0,Math.cos(rotation)]
const east=[-1,0,0]
const jacket=colour(M.rubber,0xb44320)
function arc(path,b,c,d,n){
 const a=path.at(-1)
 for(let j=1;j<=n;j++){
   const t=j/n,L=blend(a,b,t),U=blend(b,c,t),R=blend(c,d,t)
   path.push(blend(blend(L,U,t),blend(U,R,t),t))
 }
}
export function linePath(){
 const path=[connector]
 arc(path,plus(connector,u,-.174),[7.981,.341,-1.232],[7.864,.232,-1.192],10)
 arc(path,[7.716,.094,-1.141],[7.664,.0145,-1.097],[7.488,r,-1.097],9)
 arc(path,[7.274,r,-1.097],[7.04,r,-1.101],[6.904,r,-.708-.817*.476],5)
 for(let i=1;i<=168;i++){
    const t=TAU*i/48
    const b=.476-.058*i/48+.012*Math.sin(t*3)+.007*Math.sin(t*2)
    path.push([6.904-b*Math.sin(t),r,-.708-.817*b*Math.cos(t)])
 }
 const first=path.length-1
 arc(path,[7.087,r,-.491],[7.221,r,-.326],[7.306,r,-.068],23)
 arc(path,[7.36,r,.096],plus(hand,turn,-.238),hand,12)
 // Rest the tail on the combined envelope of the lower strands. The
 // hose resists a sharp kink at the outside of the knot.
 for(let j=first+1;j<=first+23;j++){
    const v=path[j]
    let lift=0
    for(let k=25;k<first-5;k++){
       const a=path[k-1],d=sub(path[k],a)
       const t=Math.max(0,Math.min(1,dot(sub(v,a),d)/dot(d,d)))
       const dl=mag(sub(v,plus(a,d,t)))
       lift=Math.max(lift,2*r+.00215-13.6*dl*dl)
    }
    v[1]+=lift
 }
 for(let i=0;i<4;i++){
    for(let j=first+1;j<=first+23;j++){
       path[j][1]=Math.max(path[j][1],.5*(path[j-1][1]+path[j+1][1])-.00075)
    }
 }
 return {path,r,first}
}
function regulator(g){
 g.yaw(end,angle,()=>{
    g.lathe([0,0,0],Z,[[0,.051],[.01,.051],[.013,.046,M.bronze],
     [.015,.033,M.bronze],[.064,.023,M.copper],[.069,.014,M.copper]],M.coal,20)
    g.rod([0,0,.037],[0,0,.064],.034,M.brass,6,true)
    g.lathe([0,0,.062],Z,[[0,.021],[.034,.021],[.037,.032],[.078,.032],
        [.087,.028],[.091,.024],[.094,0]],M.bronze,16)
    g.rod([0,.013,.126],[0,.09,.126],.018,M.copper,12)
    g.rod([0,.051,.126],[0,.068,.126],.026,M.brass,6,true)
    gauge(g,0,.139,.11,.059,1,M.brass)
    const a=[0,0,.126]
    g.lathe(a,X,[[.024,.021],[.041,.021],[.048,.014],[.077,.014]],M.steel,12)
    valve(g,[.077,0,.126],X,.05,M.flywheel,4)
    g.lathe(a,east,[[.021,.019],[.044,.019],[.046,.015],[.065,.015],
       [.067,.021],[.072,.023],[.101,.023],[.103,.018],[.128,.018,M.steel],
       [.135,.021,M.steel],[.151,.021,M.steel],[.155,.0143,M.steel]],M.brass,14)
    g.rod([-.044,0,.126],[-.065,0,.126],.024,M.bronze,6,true)
    for(let z of [.074,.079,.084,.089,.094,.099])g.ring([-z,0,.126],X,.023,.0015,.002,M.bronze,12)
 })
}
function nozzle(g){
 g.yaw(hand,rotation,()=>{
   g.lathe([0,0,0],Z,[[-.003,.0143],[.001,.018],[.039,.018],[.042,.021,M.brass],
     [.063,.021,M.brass],[.066,.017,M.brass],[.079,.015,M.brass],[.092,.02,M.rubber],
     [.153,.019,M.rubber],[.18,.02,M.rubber],[.191,.019],[.201,.015],
     [.205,.009,M.brass],[.215,.009,M.brass]],M.steel,14)
   g.rod([0,0,.043],[0,0,.062],.023,M.brass,6,true)
   for(let i=0;i<7;i++)g.ring([0,0,.097+i*.012],Z,.0193,.0028,.003,colour(M.rubber,0x353635),12)
   g.sweep([[0,0,.214],[0,0,.25],[-.01,0,.273],[-.037,0,.302]],.006,M.steel,9)
   g.bevel(-.019,0,.18,.015,.021,.047,.004,M.iron)
   g.rod([-.021,-.014,.193],[-.021,.014,.193],.007,M.brass,10,true)
   g.girder([-.021,0,.196],[-.045,0,.088],.018,.007,M.flywheel,Y)
   g.girder([-.028,0,.149],[-.009,0,.147],.009,.012,M.steel,Y)
 })
}
export function pressureLine(g){
 g.batch('repairLine',{lowLight:true,sampling:.637},()=>{
    regulator(g)
    nozzle(g)
    const {path}=linePath()
    g.sweep(path,r,jacket,10)
 })
}
