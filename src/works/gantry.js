// Twin-girder overhead crane on the existing short span rails. Clear
// width is 18.568 m. The drum pays out a four-part steel wire fall,
// with the hoist parked on the east side of the repair bay.
import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,TAU,add,sub,mul,plus,mag,blend,norm,radial} from './casting.js'
import {tube,nut} from './fittings.js'
import {panel} from './indicators.js'
const axes=[-1,1]
const black=colour(M.iron,0x252c2c)
const brake=colour(M.flywheel,0x76261a)
const old=colour(M.green,0x264544)
const honey=colour(M.warn,0xb78235)
const navy=colour(M.bridge,0x1a3937)
const ochre=colour(M.warn,0xd09537)
const cable=colour(M.iron,0x343332)
const enamel=colour(M.warn,0xcd791c)
const sleeve=colour(M.iron,0x676569)
import {gantryPosition} from './bounds.js'
import {troubleLight} from './drop.js'
export {gantryPosition}
function bridge(g){
 const half=gantryPosition.span
 for(let s of axes){
   // Dual flanged runners seat on the face of the steel tracks.
   const x=s*half
   g.bevel(x,10.696,0,.478,.393,2.532,.034,old)
   for(let t of axes){
     const z=t*.793
     const rim=z*1.195
     g.lathe([x,10.526,rim],X,[[-.338,0],[-.335,.081],[-.242,.091],[-.219,.176],[-.149,.176],[-.133,.238],[-.099,.239],[-.095,.207,M.steel],
       [.095,.207,M.steel],[.099,.239],[.139,.239],[.159,.174],[.219,.174],[.224,.089],[.337,.086],[.337,0]],black,18)
     g.box(x,10.511,z*1.512,.312,.229,.267,M.green)
     g.rod([x,10.573,z*1.626],[x,10.573,z*1.821],.117,M.rubber,12,true)
   }
 }
 for(const s of axes){
   const z=.693*s
   g.box(0,10.793,z,18.269,.734,.083,honey)
   g.box(0,10.443,z,18.265,.094,.417,old)
   g.box(0,11.123,z,18.273,.079,.397,honey)
   g.box(0,11.175,z,18.248,.052,.093,M.steel)
   for(let j=-7;j<=7;j++){
      const x=j*1.246
      g.box(x,10.777,z,.064,.592,.358,honey,48)
      for(let sign of axes)g.box(x,10.784,z+sign*.144,.112,.587,.033,honey,48)
      if(j%3===1)for(let edge of axes){
        g.box(x+.119,10.818,z+edge*.061,.277,.451,.064,old,12)
        for(let i=0;i<3;i++){
          const p=[x+.181,10.646+.173*i,z+edge*.079]
          g.rod(p,plus(p,Z,edge*.048),.036,black,6,true)
        }
      }
   }
   const locations=[-.623,6.817,-6.822]
   for(let p of locations)g.yaw([p,10.794,z+.043*s],s===1?0:PI,()=>{
      panel(g,[0,0,0],'swl',.488,black,false)
   })
 }
 // The moving power loop runs on insulated sliders along a separate
 // angle. Cable lengths sag between them and collect behind the drum.
 g.box(-.086,10.826,.998,17.933,.076,.078,old)
 const left=-8.729,right=gantryPosition.x+.269
 const length=right-left
 for(let i=0;i<=12;i++){
   let t=i/12
   const x=left+length*(t*.72+t*t*.28)
   g.box(x,10.751,.998,.138,.173,.128,black)
   g.box(x,10.667,.998,.076,.038,.133,M.brass)
   if(!i)continue
   t-=1/12
   const a=left+length*(t*.72+t*t*.28)
   const sag=(.634+.27*Math.cos(i/4.774))*1.22
   const loop=[]
   for(let k=0;k<=12;k++){
     const t=k/12
     loop.push([a+t*(x-a),10.659-4*sag*t*(1.-t),.998+.064*Math.sin(PI*t+i*.741)])
   }
   g.sweep(loop,.027,M.rubber,6)
 }
}
function trolley(g){
 for(let s of axes){
   const z=s*.692
   g.box(0,11.395,z,1.687,.104,.258,navy)
   for(let t of axes){
     const x=t*.584
     g.rod([x,11.322,z-.148],[x,11.322,z+.148],.121,M.iron,12,true)
     g.rod([x,11.322,z-.207],[x,11.322,z+.207],.056,sleeve,8,true)
     g.box(x,11.548,z,.243,.247,.294,navy)
   }
   // Vertical bearings to the under-slung cradle.
   g.box(.528*s,10.864,0,.124,1.451,1.008,old)
   g.box(.53*s,10.155,0,.126,.313,1.121,navy)
   g.box(.631*s,10.516,0,.117,.758,.646,honey)
   for(let j of axes)g.box(.526*s,10.727,j*.413,.071,1.236,.071,black)
 }
 g.box(0,11.524,0,1.383,.166,1.594,old)
 g.rod([-.834,10.186,0],[.814,10.186,0],.068,M.steel,12,true)
 g.lathe([0,10.196,0],X,[[-.461,0],[-.455,.351],[-.409,.353],[-.406,.228],[.406,.228],[.41,.352],[.461,.352],[.461,0]],gunmetal,20)
 let coil=[]
 const turns=18
 for(let j=0;j<=turns*14;j++){
   const a=j*TAU/14
   coil.push([-.386+.773*j/(turns*14),10.196+Math.cos(a)*.248,Math.sin(a)*.248])
 }
 g.sweep(coil,.019,cable,4)
 for(let i of [-.25,.25]){
   for(let s of axes){
     const top=[i,10.196,s*.248],base=[i*.75,gantryPosition.h,s*.211]
     g.rod(top,base,.0123,cable,7)
   }
 }
 // Ribbed three-phase induction motor, coupling and service brake.
 g.lathe([.748,10.265,.069],X,[[-.087,.076],[.043,.076],[.048,.19,brake],[.143,.19,brake],[.147,.084],[.193,.084],[.197,.226],[.244,.242],[.714,.237],[.765,.218],[.798,.16],[.804,0]],old,16)
 for(let j=0;j<14;j++){
   const p=add([1.02,10.265,.069],radial(Y,Z,TAU*j/14,.23))
   g.rod(p,plus(p,X,.399),.023,old,5)
 }
 g.bevel(.981,10.831,-.018,.413,.334,.469,.038,honey)
 for(let s of axes){
    g.box(.935,10.674,.144*s,.332,.08,.071,black)
    tube(g,[[1.05,10.73,.153*s],[1.05,10.372,.37*s],[1.065,10.264,.197*s]],.031,M.rubber,.083,7,4)
 }
 g.rod([.921,10.683,0],[.921,1.983,0],.013,M.rubber,7)
 g.rod([.921,2.181,0],[.921,1.896,0],.032,black,8,true)
 for(let t of axes)g.box(.921+t*.073,1.696,0,.03,.358,.089,M.rubber,48)
 g.bevel(.921,1.718,0,.174,.456,.124,.046,enamel)
 for(let j=0;j<3;j++){
   const p=[.921,1.833-j*.117,.052]
   g.rod(p,plus(p,Z,.031),.047,black,10)
   g.rod(plus(p,Z,.029),plus(p,Z,.062),.035,j===0?M.flywheel:j===1?navy:M.ivory,12,true)
 }
}
const gunmetal=colour(M.iron,0x675d4e)
function hook(g){
 // Mill the throat from a curved section with varying thickness and a
 // tapered tip. A distinct spring latch rests against the tip.
 const shape=[
  [0,-.283,.061],[0,-.44,.062],[-.016,-.524,.079],
  [-.092,-.586,.08],[-.142,-.648,.074],[-.163,-.738,.071],
  [-.145,-.824,.074],[-.076,-.883,.081],[.002,-.898,.078],
  [.081,-.877,.062],[.142,-.82,.054],[.168,-.746,.038],
  [.162,-.681,.022],[.153,-.649,.003]
 ]
 const path=shape.map(([x,y])=>[x,y,0])
 let prev
 for(let j=0;j<path.length;j++){
   const p=path[j],q=path[Math.min(j+1,path.length-1)],v=path[Math.max(j-1,0)]
   const t=norm(sub(q,v)),N=[-t[1],t[0],0]
   const r=shape[j][2],at=k=>add(p,radial(N,Z,k*TAU/14,r))
   const cap=Array.from({length:15},(_,k)=>at(k))
   if(prev)for(let i=0;i<14;i++){
     const points=[prev[i],prev[i+1],cap[i+1],cap[i]]
     g.face(...points,gunmetal,points.map((a,k)=>norm(sub(a,k<2?v:p))))
   }
   prev=cap
 }
 g.rod([.036,-.507,0],[.147,-.669,0],.014,M.steel,8,true)
 g.rod([.031,-.524,-.087],[.031,-.524,.087],.025,M.brass,9,true)
 g.lathe([0,0,0],Y,[[-.43,.077],[-.402,.098],[-.363,.098],[-.344,.078],[-.281,.078],[-.259,.142],[-.209,.171]],sleeve,14)
}
function tackle(g){
 for(let sign of axes){
   g.ring([sign*.187,0,0],X,.183,.056,.092,M.bronze,18)
   g.rod([sign*.11,0,0],[sign*.244,0,0],.173,black,18,true)
   g.torus([sign*.187,0,0],X,.211,.0123,cable,18,7,0,PI,Z)
 }
 g.rod([-.337,0,0],[.337,0,0],.082,black,16,true)
 g.bevel(0,-.196,0,.591,.143,.294,.026,black)
 for(let i of axes){
   const x=i*.276
   g.bevel(x,.005,0,.071,.502,.502,.031,ochre)
   // Each band is mounted in the frame of its cheek plate.
   g.yaw([i*.312,0,0],i*PI*.5,()=>{
      for(let j=-1;j<=1;j++){
        const lo=j*.121-.032,hi=j*.121+.032
        g.face([lo-.067,-.211,0],[hi-.067,-.211,0],[hi+.067,.211,0],[lo+.067,.211,0],black)
      }
      g.rod([0,0,.003],[0,0,.044],.134,ochre,18,true)
      g.rod([0,0,.038],[0,0,.053],.098,black,14,true)
      nut(g,[0,0,.057],Z,.063,sleeve)
   })
   g.box(0,-.056,.21*i,.527,.172,.036,honey)
   g.yaw([0,-.063,.233*i],i===1?0:PI,()=>panel(g,[0,0,0],'swl',.145,black,false))
 }
 hook(g)
}
export function gantry(g){
 const {x,z,h}=gantryPosition
 g.batch('overhead',{lowLight:true,sampling:.681},()=>{
   g.place([0,0,z],()=>{
     bridge(g)
     g.place([x,0,0],()=>{
       trolley(g)
       g.place([0,h,0],()=>tackle(g))
       g.batch('dropCord',{sampling:.691},()=>troubleLight(g))
     })
   })
 })
}
