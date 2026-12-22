import {M,colour,tone} from './material.js'
import {X,Y,Z,TAU,PI,O,plus,add,blend,radial,pseudo} from './casting.js'
import {tube,nut} from './fittings.js'
import {electric} from './addresses.js'
import {bearings,bayLength as B,length as L} from './bounds.js'
const shade=colour(M.cladding,0x1c4840)
const rubber=colour(M.rubber,0x251e17)
const copper=colour(M.copper,0x7a512b)
const night=M.globe
const white=colour(M.globe,0xffeabc)
const pair=[-1,1]
function bell(g,scale,bulb,cover=true){
 const n=scale>.8?24:16
 const profile=(a)=>a.map(([x,y,f])=>[x*scale,y*scale,f])
 // Bell-shaped spun enamel. The inner porcelain throws light onto the
 // interior of the lip. No separate unlit backing or floating sprite.
 g.lathe(O,Y,profile([[.047,.119],[.074,.172],[.039,.249],[-.002,.377],[-.019,.405],
   [-.01,.417,M.brass],[.012,.419,M.brass],[.026,.382,shade],[.144,.196,shade],
   [.22,.138,shade],[.241,.118,shade],[.268,.114,M.iron],[.289,.077,M.bronze],
   [.338,.075,M.iron],[.362,.017,M.iron]]),M.ivory,n)
 g.lathe(O,Y,profile([[-.181,0],[-.154,.086],[-.087,.138],[-.018,.151],
   [.034,.151],[.084,.117],[.109,.076],[.169,.065,M.steel]]),bulb,12)
 if(cover){
   g.ring([0,-.041*scale,0],Y,.171*scale,.018*scale,.021*scale,M.bronze,16)
   for(let j=0;j<3;j++){
     const a=TAU*j/6
     const n=radial(X,Z,a)
     const pos=t=>add([0,.022*scale,0],radial(n,Y,-t,.202*scale))
     const list=Array.from({length:7},(_,i)=>pos(i*PI/6))
     g.sweep(list,.0076*scale,M.iron,5)
   }
 }
}
function overhead(g,x,y,z,bulb){
 const s=Math.sign(x)
 const hanger=s*9.284
 const top=9.782
 g.place([x,y,z],()=>bell(g,1,bulb))
 g.rod([x,y+.336,z],[x,top,z],.03,M.iron,10)
 for(let h of [y+.487,top-.111])g.rod([x,h,z],[x,h+.075,z],.045,M.bronze,10,true)
 const dz=hanger-x
 g.box(hanger,9.891,z,.336,.183,.297,M.iron)
 g.box(x+dz*.5,top,z,Math.abs(dz)+.371,.148,.147,M.green)
 g.box(x+dz*.5,top-.083,z,Math.abs(dz)+.364,.022,.217,M.coal)
 g.box(hanger,top-.418,z,.156,.835,.158,M.green)
 g.girder([hanger,top-.831,z],[x+.166*s,top-.087,z],.083,.067,M.iron,Z)
 g.girder([hanger-.263*s,top-.725,z],[hanger-.451*s,top-.103,z],.04,.058,M.bronze,Z)
 if(s>0){
   for(let i=1;i<=4;i++){
     const t=i/5,a=x+t*dz
     g.girder([a,top-.053,z],[a,top-.052-t*.775,z],.044,.052,M.green,Z)
     g.girder([a,top-.069,z],[a+dz/5,top-.052-(t+.2)*.775,z],.034,.032,M.green,Z)
   }
 }
 const sag=Array.from({length:11},(_,j)=>{
    const t=j*.1
    return [x+dz*t,y+.406+t*(top-y-.552)-.49*Math.sin(PI*t),z+.105*Math.sin(PI*t)]
 })
 g.sweep(sag,.011,rubber,6)
}
function wallLamp(g,h,scale,bulb){
 // The backing wall is in the XY plane at negative Z.
 const base=[0,.294,-h]
 g.rod(base,[0,.294,-h+.067],.194*scale,M.iron,14,true)
 g.rod([0,.294,-h+.041],[0,.294,-h+.091],.147*scale,M.bronze,12,true)
 tube(g,[[0,.294,-h+.058],[0,.294,-h+.203],[0,.538,-h+.203],[0,.538,0],[0,.307*scale,0]],
   .028,M.iron,.151,9,4)
 g.girder([0,.348,-h+.061],[0,.513,-.164],.029,.029,M.bronze,X)
 bell(g,scale,bulb)
}
function bench(g,z){
 const pt=[-2.624,2.415,z+3.566]
 g.place(pt,()=>{
   g.bevel(0,.078,0,1.932,.069,.177,.011,M.green)
   g.box(0,.016,.075,1.938,.112,.038,M.iron)
   g.box(0,.048,-.077,1.914,.052,.034,M.ivory)
   for(let s of pair){
     g.box(s*.938,.011,0,.046,.128,.16,M.coal)
     g.box(s*.832,.089,-.257,.067,.048,.679,M.green)
     g.girder([s*.832,.019,-.376],[s*.832,.068,-.015],.026,.027,M.iron,X)
     g.rod([s*.881,0,0],[s*.931,0,0],.041,M.brass,9,true)
   }
   // Slender mercury lamp spans the four readings.
   g.rod([-.887,0,0],[.887,0,0],.0264,white,12)
   g.rod([.814,.097,-.426],[.814,.028,-.426],.021,M.copper,8)
 })
}
// Armoured porcelain strip lights in the return. Leave the surface of
// the water clear of the brass cage even at the highest crest.
const milk=colour(M.globe,0x97c4d4)
function trenchLight(g,x,y,z){
 g.place([x,y,z],()=>{
    g.bevel(-.094,0,0,.055,.137,.394,.011,shade)
    g.bevel(-.058,0,0,.031,.12,.341,.008,M.iron)
    g.lathe(O,Z,[[-.129,0],[-.123,.033],[-.098,.047],[.098,.047],
      [.123,.033],[.129,0]],milk,14)
    for(let sign of pair){
      const cap=.145*sign
      g.rod([0,0,cap-.034],[0,0,cap+.034],.063,shade,12,true)
      g.ring([0,0,.113*sign],Z,.061,.006,.02,M.bronze,12)
      g.rod([0,0,.179*sign],[0,0,.185*sign],.037,M.iron,8,true)
      g.ring([0,0,.056*sign],Z,.055,.004,.009,M.brass,12)
      nut(g,[.005,.001,.185*sign],[0,0,sign],.013,M.bronze)
    }
    for(let j of [-2,-1,0,1,2]){
       const v=j*.662,a=Math.cos(v)*.058,b=Math.sin(v)*.058
       g.rod([a,b,-.109],[a,b,.109],.0038,M.bronze,6)
    }
 })
}
export function circuits(g){
 g.batch('lighting',{sampling:.519},()=>{
  for(let {kind,x,y,z,kelvin} of electric){
    const bulb=kelvin==='soft'?white:night
    if(kind==='drain')trenchLight(g,x,y,z)
    if(kind==='pendant')overhead(g,x,y,z,bulb)
    if(kind==='shop'||kind==='office'||kind==='rise'){
      const top=kind==='rise'?7.137:3.922
      const scale=kind==='rise'?.662:.724
      g.place([x,y,z],()=>bell(g,scale,bulb))
      g.rod([x,y+.214,z],[x,top,z],.018,M.zinc,9)
      g.rod([x,top-.076,z],[x,top+.011,z],.075,M.green,10,true)
      g.rod([x,top-.082,z],[x,top-.056,z],.047,M.bronze,9,true)
      const side=kind==='rise'?1:-1
      const h=kind==='rise'?7.055:3.884
      tube(g,[[x,y+.263,z],[x+.143*side,y+.417,z],[x+.032*side,h-.103,z],[x+.033*side,h,z],
        [x+.829*side,h,z]],.013,M.rubber,.073,6,4)
    }
    if(kind==='gate')g.yaw([x,y,z],-PI*.5,()=>wallLamp(g,.529,.614,bulb))
    if(kind==='bay'){
      const s=Math.sign(x)
      g.yaw([x,y,z],-s*PI*.5,()=>{
        wallLamp(g,.669,.572,bulb)
        tube(g,[[0,.311,-.631],[.206,.311,-.631],[.206,s>0?1.553:.64,-.631],[.206,s>0?1.553:.64,-.737]],.018,M.zinc,.101,8,3)
      })
    }
    if(kind==='door')g.yaw([x,y,z],z<0?PI:0,()=>wallLamp(g,.515,.771,bulb))
  }
  for(let z of bearings)bench(g,z)
 })
 g.batch('feeder',{lowLight:true},()=>{
   for(let side of pair){
     const x=side*9.284
     for(let b=0;b<2;b++){
       const y=9.591+b*.131
       g.rod([x,y,-24.855],[x,y,24.865],b?.037:.052,b?copper:M.zinc,10)
       for(let k=-3;k<=3;k++)g.rod([x,y,k*B-.451],[x,y,k*B-.277],b?.057:.071,M.iron,8,true)
     }
     for(let i=-3;i<=3;i++){
       const z=i*B
       g.bevel(x-.062*side,9.654,z+.213,.354,.321,.279,.034,M.green)
       g.rod([x-.211*side,9.644,z+.213],[x-.258*side,9.644,z+.213],.086,M.bronze,10,true)
     }
   }
 })
}
