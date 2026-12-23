// A loose coil of 33 mm line, laid in a spiral and taken around the
// mooring post. The incoming lead is tangent to both circles. A raised
// hitch feeds back toward the quay and drops onto the paving.
import {Y,PI,TAU,sub,blend,plus,norm} from './casting.js'
import {M,colour,tone} from './material.js'
import {knees,postZ} from './portico.js'
import {cord} from './preserver.js'
import {nut} from './fittings.js'

const {sin,cos}=Math
const paint=colour(M.bridge,0x222e30)
const bare=colour(M.grate,0x666762)
const bright=colour(M.cream,0xd1bd85)
const brass=tone(M.bronze,.843)
const tar=colour(M.rubber,0x251e16)
const gauge=.01656
const barrel=.114
const R=barrel+gauge
const zero=[0,0,0]
const xy=(theta,r,h)=>[r*cos(theta),h,r*sin(theta)]

function cleat(g,index){
 const marked=index===0||index===3
 const band=marked?M.warn:bright
 g.bevel(0,.032,0,.376,.074,.349,.017,bare,32)
 g.lathe(zero,Y,[[.056,.154],[.066,.166],[.076,.167],[.084,.151],
    [.095,.126],[.103,barrel],[.292,barrel],[.316,.126],[.343,.161],
    [.349,.176,bare],[.368,.176,bare],[.38,.17],[.381,.157],
    [.407,.135,band],[.417,.102,band],[.42,.062],[.42,0]],paint,27)
 for(let sign of [-1,1])for(let dir of [-1,1]){
   nut(g,[sign*.147,.068,.125*dir],Y,.021,brass,true)
 }
 for(let i=0;i<7;i++){
   const v=xy((i+.5)*TAU/7,.153,.352)
   g.rod(plus(v,Y,-.01),plus(v,Y,.025),.01,paint,7,true)
 }
 if(index!==1){
   g.ring([0,.173,0],Y,barrel,.009,.063,marked?M.warn:bare,27)
   g.ring([0,.222,0],Y,barrel,.004,.013,band,27)
 }
}
export function hawser(){
 const n=34,N=7,r=gauge,cx=.996,cz=.393,step=.037
 const theta=Math.atan2(cz,cx)+PI*.5+Math.asin((.365-R)/Math.hypot(cx,cz))
 const path=[]
 for(let i=0;i<=n*N;i++){
    const t=theta-TAU*(i/n)
    const k=.365-step*i/n+.0038*sin(3*t+.21)+.0024*cos(4*t+.023*i)
    path.push([cx+k*cos(t),r+.00031,cz+k*sin(t)])
 }
 path.reverse()
 const a=path.at(-1),b=xy(theta,R,.129)
 for(let i=1;i<13;i++){
    const q=i/13
    const v=blend(a,b,q)
    const w=Math.max(0,q-.21)/.79
    v[1]=a[1]+(b[1]-a[1])*(w*w*(3-2*w))
    path.push(v)
 }
 const run=1.238+TAU*2-theta
 const tie=path.length,segments=87
 for(let i=0;i<=segments;i++){
   const h=run*i/segments
   path.push(xy(theta+h,R,.129+h*.0381/TAU))
 }
 const release=path.length-1
 const q=path.at(-1)
 for(let i=1;i<=19;i++){
    const t=i/19
    const u=Math.min(1,1.3*t),v=u*u*(3-2*u)
    path.push([q[0]-.781*t,q[1]+(r+.00032-q[1])*v+.019*Math.sin(Math.PI*u)*(1-u)**3,
       q[2]+.278*t+.0194*sin(t*PI*2.42)*t])
 }
 return {path,r,tie,release}
}

function rope(g){
 const {path,r}=hawser()
 g.sweep(path,r,cord(r,0xbc9866),10,true)
 for(let d of [0,1]){
   const p=d?path.at(-1):path[0]
   const t=norm(sub(path[d?path.length-2:1],p))
   const gap=d?.0094:.005
   g.lathe(p,t,[[gap,.016],[gap+.001,.017],[gap+.024,.017],[gap+.025,.016]],tar,12)
   g.ring(plus(p,t,gap+.01),t,.017,.0017,.005,brass,12)
 }
}

export function mooring(g){
 g.batch('ironheads',{sampling:.431},()=>{
    for(let i=0;i<knees.length;i++){
      g.place([knees[i],Math.abs(knees[i])>10.8?-.006:-.0045,postZ],()=>{
        cleat(g,i)
        if(i===1)rope(g)
      })
    }
 })
}
