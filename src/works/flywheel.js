// Flywheel sections through the mould. The two lips of the web are
// continuous with the fillets at the hub and the pairs of ribs at
// the rim. The web expands again behind each through-bolt.
import {M,colour,tone} from './material.js'
import {X,Y,PI,TAU,norm,plus,sub,cross} from './casting.js'
import {shaftHeight as H} from './crank.js'
import {nut} from './fittings.js'
const livery=[M.flywheel,colour(M.flywheel,0x7c3027),colour(M.flywheel,0x54594c),colour(M.flywheel,0x942d21)]
const polished=colour(M.steel,0xa89983)
const bearing=colour(M.bronze,0x987451)
const steel=colour(M.steel,0x838687)
const cold=colour(M.iron,0x313537)
const tick=colour(M.chalk,0xe4d5b1)
const centre=[-.386,H,0]
const at=(x,r,phi)=>[centre[0]+x,H+r*Math.cos(phi),r*Math.sin(phi)]
const web=[
 [.455,.135,.154,.018],[.536,.158,.142,.029],[.643,.14,.133,.043],
 [.837,.124,.123,.044],[1.326,.107,.115,.043],[2.081,.098,.105,.037],
 [2.43,.095,.107,.034],[2.545,.106,.114,.037],[2.657,.129,.127,.034],
 [2.744,.175,.138,.024],[2.791,.23,.144,.013],[2.874,.269,.149,.005]
]
function rib(g,c){
 const line=web.map(([r,w,h,d])=>{
   const a=.48*w,b=.674*w,k=h-.013
   const arc=[[h-d,-a],[h-d,a],[h-.005,b],[h,.804*w],[h,.89*w],[k,w],
     [-k,w],[-h,.89*w],[-h,.804*w],[-h+.005,b],[-h+d,a]]
   for(let j=1;j<10;j++)arc.push([-arc[j][0],-arc[j][1]])
   return arc.map(([x,z])=>[x,r,z])
 })
 const n=line[0].length
 const dark=tone(c,.814),lip=tone(c,1.098)
 // Tangents follow the fillet around the centreline. Across the web
 // each corner is a separate edge, leaving a clean mould parting line.
 for(let i=0;i<n;i++){
   const j=(i+1)%n
   const form=i%10
   const metal=form===0?dark:form>=2&&form<=4||form>=6&&form<=8?lip:c
   const train=line.map((row,l)=>{
     const u=line[Math.min(l+1,line.length-1)],v=line[Math.max(l-1,0)]
     const to=sub(row[j],row[i])
     return [i,j].map(k=>norm(cross(sub(u[k],v[k]),to)))
   })
   for(let l=1;l<line.length;l++){
     const a=line[l-1],b=line[l],p=train[l-1],q=train[l]
     g.face(a[i],b[i],b[j],a[j],metal,[p[0],q[0],q[1],p[1]])
   }
 }
}
// Deep washer, rolled edge, hexagonal head and a small exposed length
// of thread. A seated bolt must have no flat face over its neighbour.
function stud(g,center,r,metal,washer=true){
 if(washer){
   g.lathe(center,X,[[-.071,1.31],[.117,1.31],[.197,1.216],[.197,.801]]
     .map(([h,k])=>[h*r,k*r]),cold,12)
 }
 const h=washer?.18:0
 g.lathe(center,X,[[h-.063,1],[h+.512,1],[h+.641,.873],[h+.641,.557],
   [h+.662,.494,cold],[h+.861,.494,steel],[h+.916,.41,steel],[h+.916,0,cold]]
   .map(([x,k,m])=>[x*r,k*r,m]),metal,6)
}
function centrePiece(g,c){
 g.lathe(centre,X,[[-.353,.159],[-.353,.289,steel],[-.314,.376],[-.294,.442],[-.284,.466],
   [-.256,.488],[-.186,.495],[.166,.495],[.191,.475],[.194,.452,cold],[.226,.447,cold],
   [.233,.48],[.263,.483],[.287,.467],[.294,.442],[.294,.406,polished],
   [.292,.279],[.298,.272,polished],[.298,.226,M.brass],[.322,.216,bearing],[.336,.192,bearing],
   [.337,.156,steel],[.341,.135,cold],[.399,.134,cold],[.409,.128,steel],[.409,0,steel]],c,52)
 for(let j=0;j<10;j++)stud(g,at(.293,.341,j*TAU/10),.045,j===8?bearing:steel)
 // The key is retained behind the taper nut. Its split pin passes right
 // through the end of the axle. The two legs are folded apart.
 g.bevel(centre[0]+.361,H+.138,0,.09,.064,.063,.007,bearing)
 g.lathe(centre,X,[[.312,.184],[.357,.187],[.366,.168],[.367,.129]],polished,6)
 g.lathe(centre,X,[[.404,.097],[.416,.097],[.426,.087],[.426,.036],
    [.415,.029,steel],[.413,0,M.soot]],bearing,32)
 const x=centre[0]+.39
 g.rod([x,H,-.173],[x,H,.146],.008,polished,8)
 g.torus([x,H,.163],X,.023,.0063,M.brass,12,6)
 for(const d of [-1,1]){
   g.sweep([[x+d*.002,H,-.161],[x,H+d*.009,-.175],[x-.003,H+d*.031,-.183],
    [x-.018,H+d*.046,-.182]],.0058,M.brass,7,true)
 }
}
function foot(g,c){
 // The cast weight spans the centre web. Both exposed ends are closed
 // by the same section as the rolled face.
 const t=tone(c,.786)
 const a=PI-.447,b=PI+.447
 const form=[[-.148,2.518],[-.163,2.549],[-.162,2.793],[-.153,2.864],
   [.148,2.864],[.168,2.792],[.168,2.543],[.143,2.518],[-.148,2.518]]
 g.lathe(centre,X,form,t,24,Y,a,b)
 for(const s of [a,b]){
   const center=at(.0,2.65,s)
   for(let k=0;k<8;k+=2){
     const loc=j=>at(...form[j],s)
     const quad=[center,loc(k),loc(k+1),loc(k+2)]
     g.face(...(s===b?quad.reverse():quad),t)
   }
 }
 for(let j of [-2,-1,1,2]){
   const alpha=PI+.17*j
   const p=at(.167,2.642,alpha)
   g.lathe(p,X,[[-.012,.092],[.007,.092],[.014,.083],[.014,.046]],cold,14)
   stud(g,plus(p,X,.014),.05,bearing,false)
 }
}
function hoop(g,c,accent){
 // Machine the brass pinstripe and the green reveal into the same
 // rotating rim. All faces share the angular stations, including the
 // chamfer at the very outside of the running surface.
 g.lathe(centre,X,[[-.212,2.777],[-.236,2.777],[-.258,2.808],[-.258,3.074],
    [-.244,3.098,cold],[-.208,3.111,steel],[.22,3.111,cold],[.251,3.097,steel],
    [.258,3.076],[.258,2.986],[.262,2.977,bearing],[.262,2.956,M.brass],
    [.258,2.947,bearing],[.258,2.914],[.249,2.904],[.247,2.869,accent],
    [.258,2.861],[.258,2.808],[.236,2.777],[.203,2.777],[.184,2.807],
    [.154,2.819],[-.173,2.819],[-.212,2.777]],c,120,Y)
 for(let j=0;j<30;j++){
   const t=(j+.5)*TAU/30
   nut(g,at(.258,3.028,t),X,.031,j%7?cold:M.bronze,true)
 }
 for(let j=0;j<10;j++){
    const angle=TAU*j/10
    // Timing witness on No 1 and half-stroke points. On the return
    // side the short mark cannot be mistaken for the setting index.
    const depth=j===0?.137:j===5?.075:.021
    const w=j===0?.0086:.0032
    const m=j===0||j===5?tick:cold
    g.lathe(centre,X,[[.264,3.084],[.264,3.084-depth]],m,2,Y,angle-w,angle+w)
 }
}
export function driver(g,n,mat){
 const colour=livery[n]
 g.batch('rotor',{animated:true},()=>{
    hoop(g,colour,mat)
    centrePiece(g,colour)
    for(let i=0;i<10;i++)g.pitch(centre,i*TAU/10,()=>rib(g,colour))
    foot(g,colour)
 })
}
