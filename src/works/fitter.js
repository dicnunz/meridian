// The inspection light is clamped to the upstand behind the drill.
// Both its reflector and the illumination use the same axis and pivot.
import {X,Y,Z,PI,TAU,add,sub,plus,norm,mul,blend,radial,normalBasis} from './casting.js'
import {M,tone,colour} from './material.js'
import {nut,tube} from './fittings.js'
const sides=[-1,1]
const bronze=tone(M.bronze,1.027)
const teal=colour(M.green,0x1d413d)
const cast=colour(M.iron,0x373031)
const cord=colour(M.rubber,0x211b17)
const milk=colour(M.ivory,0xecdbb6)
const bright=colour(M.steel,0xc2bfac)
const cherry=colour(M.flywheel,0x8a3221)
const lamp=colour(M.globe,0xffe7b5)
const root=[-17.041,.9995,-8.133]
function spring(g,a,b,n,r,t){
 const v=norm(sub(b,a))
 const [A,B]=normalBasis(v)
 const spiral=[]
 for(let j=0;j<=n*7;j++){
    const s=j/(n*7)
    spiral.push(plus(blend(a,b,s),radial(A,B,s*TAU*n),r))
 }
 g.sweep(spiral,t,M.zinc,5)
}
export function shade(g,source){
 const {x,y,z,axis}=source
 const light=[x,y,z]
 const pin=plus(light,axis,.204)
 const first=plus(root,Y,.189)
 const knee=[root[0]+.174,1.704,root[2]-.007]
 const swivel=(p,r=.033)=>{
   g.lathe(p,Z,[[-.057,.014],[-.054,.023],[-.043,.022],[-.042,r],
      [-.032,r],[.029,r],[.038,r-.005],[.046,.019,M.brass],[.057,.017],
      [.058,0,M.brass]],teal,16)
   for(let s of sides)nut(g,plus(p,Z,.055*s),mul(Z,s),.0123,bronze,true)
 }
 g.place(root,()=>{
   for(let s of sides){
     g.bevel(.026*s,-.047,0,.014,.113,.082,.003,teal)
     g.rod([.031*s,-.069,0],[.067*s,-.069,0],.011,M.zinc,9,true)
     nut(g,[.066*s,-.069,0],mul(X,s),.014,M.brass)
   }
   g.bevel(0,.012,0,.087,.024,.117,.003,teal,32)
   g.lathe([0,0,0],Y,[[.023,.037],[.044,.037],[.061,.029],[.072,.029,bronze],
      [.078,.018,bright],[.148,.018,bright],[.164,.024],[.19,.021]],cast,14)
 })
 for(const p of [first,knee,pin])swivel(p)
 for(let s of sides){
   const arm=(a,b,w,h)=>{
      let here=plus(a,Z,s*w),there=plus(b,Z,s*w)
      g.girder(here,there,.009,h,teal,Z,.0027)
      for(let p of [here,there])nut(g,plus(p,Z,.006*s),mul(Z,s),.009,bronze)
   }
   arm(first,knee,.028,.029)
   arm(knee,pin,.041,.027)
   const a=plus(plus(first,X,.082),Z,s*.032),b=plus(blend(first,knee,.583),Z,s*.032)
   g.girder(plus(first,Z,s*.032),a,.011,.022,cast,Z,.002)
   g.rod(plus(a,Z,-.012),plus(a,Z,.012),.008,M.brass,9,true)
   spring(g,plus(a,Y,.006),b,22,.0097,.0019)
 }
 const socket=plus(light,axis,.193)
 // Enamel outside, a rolled lip, with a pale inner reflector.
 g.lathe(light,axis,[[-.041,.118],[-.046,.119],[-.048,.123],[-.045,.128,bronze],
   [-.038,.128,bronze],[-.035,.124],[.048,.106],[.074,.091],[.086,.067],
   [.112,.053],[.119,.037],[.122,.035,M.coal],[.16,.034],[.165,.027,bronze],
   [.191,.022,cast],[.193,0]],teal,33)
 g.lathe(light,axis,[[.101,.028],[.092,.052],[.079,.069],[.06,.094],[.043,.1],
    [-.039,.117],[-.043,.12]],milk,30)
 g.lathe(light,axis,[[-.031,0],[-.026,.018],[-.009,.031],[.012,.035],
   [.026,.032],[.058,.016],[.081,.016,milk],[.085,.028,milk],[.107,.029,milk]],lamp,18)
 g.ring(plus(light,axis,.138),axis,.035,.005,.013,M.brass,16)
 const tip=plus(plus(socket,Z,-.051),Y,-.042)
 g.rod(plus(socket,Y,-.043),tip,.008,bronze,12)
 g.rod(tip,plus(tip,Z,-.02),.011,cherry,10,true)
 const flex=[plus(socket,Z,.029),plus(pin,Z,.073),plus(plus(pin,Y,.062),Z,.096)]
 for(let j=1;j<=18;j++){
    const f=j/18
    flex.push(plus(plus(blend(pin,knee,f),Y,.059-.072*Math.sin(PI*f)),Z,.094-.037*f))
 }
 flex.push(add(knee,[-.071,.057,.058]),add(knee,[-.107,-.019,.074]))
 for(let j=1;j<=12;j++)flex.push(add(blend(knee,first,j/12),[-.107+.065*j/12,0,.074]))
 flex.push(add(root,[-.052,.114,.073]),add(root,[-.087,.078,.083]),
   add(root,[-.128,.042,.108]),add(root,[-.194,.059,.11]),add(root,[-.243,.061,.116]))
 g.sweep(flex,.0052,cord,8)
 g.place(add(root,[-.291,.062,.117]),()=>{
   g.bevel(-.021,0,0,.105,.101,.136,.005,cast)
   g.rod([.029,0,0],[.054,0,0],.027,cord,11,true)
   for(let t of sides)nut(g,[.031,0,.054*t],X,.0055,bronze)
 })
}

// Rolled enamel reflector over the pegboard. The ballast sits outside
// the reflector with two clips to the insulated feed trunk.
export function strip(g,lamps){
 const {x,y,z,axis}=lamps[1],p=[x,y,z],o=plus(p,axis,.107)
 const shade=colour(M.green,0x30544d)
 const opal=colour(M.globe,0xfff3d7)
 const edge=1.746
 const lateral=[-axis[1],axis[0],0]
 const shell=(a,b,r,t,m)=>g.ring(p,Z,r,t,.972,m,28,a,b,axis)
 shell(-edge,edge,.099,.006,shade)
 shell(-edge+.004,edge-.004,.095,.0026,milk)
 g.lathe(p,Z,[[-.434,.014],[-.427,.014],[-.421,.021],[-.412,.022],[.412,.022],
   [.421,.021],[.427,.014],[.435,.014]],opal,12)
 g.girder(plus(o,Z,-.382),plus(o,Z,.382),.053,.076,cast,axis,.005)
 for(let s of sides){
   const a=plus(o,Z,s*.276)
   const b=[-12.042,3.349,z+s*.276]
   const post=[a[0],b[1]-.076,b[2]]
   g.rod(a,post,.012,M.zinc,9)
   g.girder([post[0]-.036,post[1],post[2]],[b[0]+.016,post[1],b[2]],.029,.054,cast,Y,.003)
   g.rod([b[0],post[1],b[2]],b,.022,cast,9)
   g.ring(plus(b,Y,.1),Z,.099,.015,.062,cast,18)
   nut(g,plus(post,Y,.012),Y,.024,bronze)
   nut(g,plus(a,axis,.018),axis,.023,bronze)
   const end=mul(Z,s)
   g.lathe(p,end,[[.418,.013],[.421,.024],[.439,.025],[.44,.031,milk],[.459,.032,milk],
     [.461,.027],[.473,.026],[.473,0]],M.bronze,12)
   g.lathe(p,end,[[.474,0],[.474,.098],[.485,.101],[.488,.094],
      [.488,.039],[.491,.034,bronze],[.491,0]],shade,22,axis,-edge,edge)
   nut(g,plus(p,end,.489),end,.009,bronze)
   const lip=plus(p,radial(axis,lateral,edge*s),.099)
   g.rod(plus(lip,Z,-.489),plus(lip,Z,.489),.0067,bronze,8,true)
   g.box(x,y+.052,z+.454*s,.025,.074,.018,cast,48)
 }
 tube(g,[plus(o,Y,.013),plus(o,Y,.214),[o[0]+.041,2.826,z-.248],
   [o[0]+.043,3.198,z-.244],[-12.057,3.247,z-.244],[-12.042,3.42,z-.244]],.0081,cord,.057,7,3)
 const pull=[o[0]-.079,y+.102,z+.352]
 g.rod(plus(p,Z,.352),pull,.009,cast,7,true)
 g.rod(pull,plus(pull,Y,-.22),.0019,cord,5)
 g.lathe(pull,Y,[[-.262,0],[-.26,.011],[-.232,.0099],[-.218,.005]],cherry,9)
}
