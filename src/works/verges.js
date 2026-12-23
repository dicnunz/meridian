import {shoreline} from './bounds.js'
import {markerPosts,rails,signs,cabinet,poles} from './paddock.js'
import {M,colour,tone} from './material.js'
import {Y,Z,pseudo,norm,plus,blend} from './casting.js'
import {tube,nut} from './fittings.js'
import {enamelPlate} from './surveyplates.js'
const both=[-1,1]
const ash=colour(M.timber,0x827362),heart=colour(M.timber,0x594438)
const zinc=tone(M.zinc,1.296),tar=tone(M.soot,.782)
const red=colour(M.flywheel,0xc8431c),ivory=colour(M.ivory,0xdad1b6)
const alpine=colour(M.cladding,0x374b44),shade=colour(M.green,0x192721)
const lamp=colour(M.alabaster,0xe3d6ac),dark=colour(M.coal,0x302e2a)

function stock(g,localHeight){
 const rand=pseudo(8339)
 for(const line of rails){
   let last
   for(let j=0;j<line.length;j++){
     const {x,z,yaw}=line[j]
     const y=localHeight(x,z)
     const angle=yaw+(.5-rand())*.224
     const foot=[x,y,z],lean=.04*(rand()-.5)
     const size=.137+.055*rand()
     const end=j===0||j===line.length-1
     const h=1.137+rand()*.135+(end?.204:0)
     const wood=tone(ash,.84+rand()*.243)
     g.yaw(foot,angle,()=>g.pitch([0,0,0],lean,()=>{
       g.bevel(0,h*.5-.137,0,size,h+.274,size,.012,wood,32)
       g.box(0,.034,0,size+.005,.197,size+.005,tone(wood,.57),48)
       if(end){
         g.box(0,h-.061,0,size+.022,.078,size+.023,zinc,48)
         for(let s of both)g.box(0,h-.246,s*size*.51,size,.087,.013,dark)
       }
     }))
     const dir=[Math.cos(yaw),0,-Math.sin(yaw)]
     const p=plus(foot,dir,-size*.5-.023)
     if(last){
       const [start,side]=last
       const bearing=norm(plus(side,dir,1))
       for(let height of [.364,.694,1.015]){
          const a=plus(start,Y,height),b=plus(p,Y,height)
          const beam=tone(ash,.823+rand()*.293)
          g.girder(a,b,.047,.126,beam,bearing,.0038)
          for(let u of [.036,.964]){
             const k=plus(blend(a,b,u),bearing,-.028)
             g.rod(plus(k,bearing,.023),plus(k,bearing,-.006),.019,M.iron,6,true)
          }
       }
       if(j===1||j===line.length-1){
         const a=plus(plus(start,side,.226),Y,j===1?1.05:.269)
         const b=plus(plus(p,dir,.226),Y,j===1?.269:1.05)
         g.girder(a,b,.069,.102,heart,bearing)
       }
     }
     last=[p,dir]
   }
 }
 const posts=g.current.guides=[]
 for(let p of markerPosts){
    const y=localHeight(p.x,p.z),start=g.current.count*4
    g.yaw([p.x,y,p.z],p.yaw,()=>{
      g.bevel(0,.436,0,.133,1.107,.089,.013,tone(ivory,.89),32)
      g.box(0,.784,0,.136,.277,.092,tar,48)
      for(let s of both){
        g.bevel(0,.778,s*.052,.087,.15,.017,.006,s>0?lamp:red)
        g.box(0,.09,s*.045,.129,.209,.004,tone(ivory,.651))
      }
      posts.push({start,n:g.current.count*4-start,x:p.x,y:y+.073,z:p.z,worldX:p.x+shoreline.x,worldZ:p.z+shoreline.z})
      g.bevel(0,.017,0,.188,.114,.156,.014,tar)
    })
 }
 for(const a of signs){
   const {x,z,yaw,w,h,name}=a
   const height=localHeight(x,z)
   const tall=w>2
   g.yaw([x,height,z],yaw,()=>{
      for(let s of tall?both:[0]){
         const eff=s*w*.356
         g.bevel(eff,.042,0,.291,.18,.263,.021,M.stone,32)
         g.box(eff,h*.5+.039,0,.054,h+.298,.072,zinc,32)
         g.box(eff,h*.5+.039,.037,.08,h+.298,.015,dark,32)
         for(let y of [-1,1])g.box(eff,h+y*.137,0,.13,.04,.122,zinc,48)
      }
      enamelPlate(g,[0,h,.059],name,w,.017,zinc)
   })
 }
}
// Three feeds share supports but each span has its own tension.
// Solve the vertical shift for unequal suspension heights.
export function cable(a,b,sag,count){
 const x=b[0]-a[0],z=b[2]-a[2],h=b[1]-a[1],length=Math.hypot(x,z)
 const c=(length*length)/(8*sag)
 const offset=-c*Math.asinh(h/(2*c*Math.sinh(length/(2*c))))
 const u=length*.5+offset
 const base=c*Math.cosh(-u/c)
 return Array.from({length:count+1},(_,j)=>{
   const t=j/count
   return [a[0]+t*x,a[1]+c*Math.cosh((t*length-u)/c)-base,a[2]+t*z]
 })
}
function dielectric(g,foot,r=.086){
 const shape=[[0,.064],[.024,.06],[.069,.06],[.071,r],[.111,r],[.124,.054],
  [.137,r],[.172,r],[.19,.059],[.234,.058],[.248,.082],[.271,.078],[.293,.041],[.297,0]]
 g.lathe(foot,Y,shape,ivory,10)
}
export function suspension(localHeight){
 const receivers=[-8.137,-7.372,-6.607].map(x=>[x,8.513,26.014])
 const spans=[receivers]
 for(let p of poles){
   const y=localHeight(p.x,p.z)+p.high
   spans.push([-1,0,1].map(k=>[
     p.x+k*1.112*Math.cos(p.yaw),y+(k===0?.267:-.159),p.z-k*1.112*Math.sin(p.yaw)
   ]))
 }
 return spans
}
function feeders(g,localHeight){
 const spans=suspension(localHeight)
 for(let [j,p] of poles.entries()){
    const y=localHeight(p.x,p.z)
    const h=p.high
    g.yaw([p.x,y,p.z],p.yaw,()=>{
       g.rod([0,-.27,0],[0,h,0],.157,heart,16,true,.107)
       g.rod([0,-.097,0],[0,.296,0],.164,tar,14,true,.154)
       g.rod([0,h-.062,0],[0,h+.069,0],.121,zinc,13,true)
       g.bevel(0,h-.449,0,2.671,.172,.149,.014,tone(ash,.714))
       for(const s of both){
          g.girder([0,h-1.351,0],[s*1.059,h-.474,0],.076,.106,zinc,Z)
          nut(g,[s*1.02,h-.473,.073],Z,.044,M.iron)
          dielectric(g,[s*1.112,h-.362,0])
       }
       for(let b of [.684,1.91,h-1.39,h-1.316,h-.684]){
          g.ring([0,b,0],Y,b<h*.5?.158:.121,.014,.059,zinc,14)
       }
       dielectric(g,[0,h+.062,0])
       g.box(0,1.547,.15,.143,.267,.037,ivory)
       for(let k=0;k<=3;k++)g.box(0,1.634-k*.043,.17,.128,.017,.007,tone(red,j==k?1:.337))
    })
    for(let i=0;i<3;i++){
       const a=spans[j][i],b=spans[j+1][i]
       g.sweep(cable(a,b,1.296+i*.073+j*.078,18),.021,dark,5)
    }
 }
 const {x,z,w,d}=cabinet
 const y=localHeight(x,z)
 const h=2.081
 g.place([x,y,z],()=>{
   g.bevel(0,-.084,0,w+.251,.681,d+.316,.029,M.stone,32)
   g.bevel(0,h*.5+.261,0,w,h,d,.047,alpine)
   g.box(0,h+.261,0,w+.169,.089,d+.169,zinc)
   g.box(0,h+.326,0,w+.114,.052,d+.118,alpine)
   for(let i=0;i<3;i++){
      const u=(i-1)*.937
      g.bevel(u,1.301,d*.5,.878,1.796,.133,.026,tone(alpine,1+i*.05))
      for(let k=0;k<8;k++)g.pitch([u,.564+k*.063,.91],-.39,()=>g.box(0,0,0,.611,.024,.079,shade))
      for(let k of [-1,1])g.rod([u-.426,1.228+.592*k,.88],[u-.426,1.372+.592*k,.88],.038,dark,9,true)
      g.box(u+.316,1.347,.917,.068,.22,.061,zinc)
      if(!i)enamelPlate(g,[u,1.728,.885],'current',.604,.017,zinc)
      dielectric(g,[u,h+.364,0],.122)
      g.rod([u,h+.346,0],[u,h+.446,0],.13,shade,12,true)
      const pin=[u,h+.569,0],q=spans[3][i],tip=[q[0]-x,q[1]-y,q[2]-z]
      const high=[2.417,4.293,i*.188-.268]
      tube(g,[pin,[u,2.938,0],[2.228,3.24,.186*(i-1)],high,[2.417,6.71,.186*(i-1)],tip],.034,tar,.181,7,3)
   }
   // Cooling fins are left open to the prevailing breeze.
   for(let i=-14;i<=14;i++){
     g.box(i*.086,1.386,-d*.5-.072,.044,1.374,.162,shade)
   }
 })
}
export function border(g,localHeight){
 g.batch('fencing',{noBake:true,siding:true,utility:true},()=>stock(g,localHeight))
 g.batch('service',{noBake:true,siding:true,utility:true},()=>feeders(g,localHeight))
}
