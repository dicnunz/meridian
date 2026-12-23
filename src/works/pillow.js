// Split bearings, cast standards, lubrication feed and sight glasses.
// The brass extends through both halves of each cap. The steel spindle
// sits inside one continuous bore, with space for an oil film.
import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,plus} from './casting.js'
import {nut,tube} from './fittings.js'
import {panel} from './indicators.js'
import {shaftHeight as H} from './crank.js'

const pair=[-1,1]
const ash=colour(M.iron,0x282f32)
const shoe=colour(M.steel,0x585558)
const bronze=colour(M.bronze,0x99734c)
const band=colour(M.brass,0xd3a461)
const felt=colour(M.soot,0x281c15)

function die(g,shape,c){
 let prior
 for(let [y,x,z,r,m=c] of shape){
    const edge=[[x,z-r],[x,-z+r],[x-r,-z],[-x+r,-z],[-x,-z+r],[-x,z-r],[-x+r,z],[x-r,z]]
    const row=edge.map(([u,v])=>[u,y,v])
    if(prior)for(let k=0;k<8;k++){
      const j=(k+1)%8
      g.face(prior[k],prior[j],row[j],row[k],m)
    }
    prior=row
 }
}
function standard(g,c,m){
 const darker=tone(c,.697)
 die(g,[
   [.641,.582,.756,.109],[.707,.582,.756,.109,ash],
   [.716,.568,.735,.108,shoe],[.774,.568,.735,.108,c],
   [.791,.554,.721,.102,darker],[.811,.476,.615,.107,darker],
   [.862,.433,.572,.104],[.912,.419,.558,.071],
   [1.109,.408,.543,.069],[2.544,.344,.51,.059],[2.684,.358,.523,.064],
   [2.761,.396,.591,.066],[2.812,.452,.688,.057],[2.816,.482,.781,.054],
   [2.848,.496,.806,.061,darker],[2.952,.496,.806,.061,darker]
 ],c)
 // Tension ribs and the separate keyed keeper in each corner.
 for(let s of pair)for(let t of pair){
   g.girder([s*.328,.814,t*.537],[s*.285,2.76,t*.486],.072,.083,c,X,.011)
   const p=[s*.466,.794,t*.607]
   g.lathe(p,Y,[[-.014,.073],[.006,.073],[.011,.062],[.011,.042]],shoe,10)
   nut(g,plus(p,Y,.011),Y,.048,M.iron)
   g.rod(plus(p,Y,.038),plus(p,Y,.059),.024,shoe,8,true)
 }
 for(let t of pair){
   g.girder([0,.816,t*.571],[0,2.759,t*.511],.113,.066,darker,X,.013)
   g.bevel(0,1.179,t*.558,.252,.329,.089,.025,darker)
   g.rod([0,1.179,t*.59],[0,1.179,t*.622],.101,c,12,true)
   nut(g,[0,1.179,t*.622],[0,0,t],.071,M.bronze,true)
 }
 if(m===0)g.yaw([.39,2.294,0],PI*.5,()=>{
    g.bevel(0,0,-.017,.292,.311,.078,.016,darker)
    panel(g,[0,0,.019],'oil',.241,bronze)
 })
}
// A machined step supports the cap. Bronze lower bush and upper
// strap both clear the old steel shaft at the foot of every facet.
function cap(g,c){
 const a=[0,H,0]
 const dark=tone(c,.708)
 g.bevel(0,3.022,0,1.089,.15,1.914,.022,c,32)
 g.lathe(a,X,[[-.534,.194],[-.534,.219,ash],[-.539,.226],[-.539,.282,band],
   [-.526,.297],[-.493,.307],[-.492,.369],[-.458,.391],[.458,.391],[.492,.372],
   [.493,.307],[.526,.297],[.539,.287],[.539,.232,band],[.532,.223],
   [.532,.194,ash],[-.534,.194,bronze]],bronze,36)
 g.lathe(a,X,[[-.473,.364],[-.473,.46],[-.459,.486],[-.393,.49],[-.382,.458,dark],
   [.382,.458],[.395,.493,dark],[.459,.493],[.473,.466],[.473,.364]],c,32)
 for(let s of pair){
    // The strap ribs and keeper are interrupted at the split so
    // the top half can physically lift away from the bed.
    const p=s*.256
    g.lathe([p,H,0],X,[[-.048,.451],[-.041,.506],[-.03,.519],[.03,.519],
      [.041,.506],[.048,.451]],dark,18,[0,0,-1],0,PI)
    const side=s*.652
    g.bevel(0,H-.114,side,.994,.241,.518,.027,c)
    g.bevel(0,H+.049,side,.998,.093,.515,.017,c)
    g.box(0,H+.004,side,1.007,.012,.521,bronze)
    g.bevel(0,H+.132,side,.61,.076,.424,.031,dark)
    g.girder([0,H+.379,s*.227],[0,H+.119,s*.768],.231,.137,c,X,.019)
    for(let k of pair){
       const at=[k*.366,H+.096,side]
       g.lathe(at,Y,[[-.032,.086],[.019,.086],[.023,.079],[.023,.052]],shoe,14)
       g.lathe(at,Y,[[.022,.077],[.088,.077],[.1,.064],[.1,.043]],bronze,6)
       g.lathe(at,Y,[[.093,.043],[.132,.043],[.139,.036],[.139,0]],shoe,12)
       g.ring(plus(at,Y,.113),Y,.043,.004,.008,felt,12)
    }
    // Shallow cheeks tie the spigot casting to the transverse flange.
    g.box(0,H-.184,s*.388,.856,.093,.195,c)
 }
}
function grease(g,index,m,mat){
 // The keeper never fills quite to the rim. A thin slot below the
 // tank shows the drop rate and the seats use a flared glass lip.
 const seed=index*5+m*11
 const h=4.117
 const B=[0,h,0]
 const level=.111+.014*((seed*3)%7)
 const enamel=colour(M.enamel,index===2?0x361f13:seed%3?0x80411c:0x905527)
 g.lathe(B,Y,[[-.394,.147],[-.316,.147],[-.292,.112],[-.268,.092],
    [-.259,.076,bronze],[-.219,.071],[-.204,.099],[-.167,.101],
    [-.153,.091],[-.153,.054],[-.137,.041,shoe],[-.126,.018,felt]],mat,18)
 g.lathe(B,Y,[[-.068,.013],[-.048,.013],[-.041,.072],[-.034,.089],
    [-.004,.114],[.012,.114],[.012,.083],[.028,.077]],M.brass,16)
 // Top-off tank and upper cover.
 g.lathe(B,Y,[[.012,.077],[level-.012,.078],[level-.003,.08],[level,.081],[level-.005,0]],enamel,20)
 g.lathe(B,Y,[[.231,.076],[.231,.118],[.258,.118],[.262,.093],
    [.274,.093],[.276,.112,band],[.286,.112],[.294,.103],[.312,.069],
    [.323,.047],[.348,.046],[.354,.032],[.354,0]],bronze,20)
 // The jet regulator runs through the lid, the needle and jam nut
 // are independent. Short keys on its head show the last adjustment.
 g.rod(plus(B,Y,.311),plus(B,Y,.402),.015,shoe,9)
 nut(g,plus(B,Y,.35),Y,.024,M.brass)
 const A=[0,h+.391,0]
 g.yaw(A,seed*.673,()=>{
   g.bevel(0,0,0,.113,.023,.026,.005,band)
   g.rod([-.046,-.017,0],[-.046,.022,0],.017,band,8,true)
 })
 for(let u of pair){
    g.rod([u*.092,h-.211,0],[u*.092,h+.237,0],.009,bronze,7)
    nut(g,[u*.092,h+.258,0],Y,.014,shoe)
 }
 // The graduated glass is rendered after its contents and the steel.
 g.batch('oilglass',{transparent:true,glass:true},()=>{
    const glass=colour(M.enamel,0xb3bea6)
    g.lathe(B,Y,[[-.168,.069],[-.131,.057],[-.057,.058],[-.033,.076]],glass,16)
    g.lathe(B,Y,[[.006,.093],[.038,.09],[.217,.09],[.242,.094]],glass,20)
 })
}
function feed(g,m,mat){
 // The copper return follows a distinct radius and has a compression
 // union ahead of the upper tapping. Clips keep it off the hot strap.
 const z=m===1?-1:1
 const h=3.354
 g.rod([0,h,z*.728],[0,h,z*1.011],.064,bronze,12,true)
 g.rod([0,h,z*.942],[0,h,z*1.038],.051,M.brass,6,true)
 tube(g,[[0,h,z*.957],[0,h,z*1.135],[0,2.793,z*1.135],[0,2.793,z*1.639],
  [0,2.214,z*1.639],[0,2.214,z*2.29]],.027,M.copper,.139,10,5)
 for(let [y,w] of [[3.167,1.135],[2.479,1.639]]){
   g.lathe([0,y,z*w],Y,[[-.054,.028],[-.046,.046],[.046,.046],[.054,.027]],M.brass,6)
 }
 const p=[0,2.216,z*2.113]
 g.lathe(p,Z,[[-.092,.029],[-.052,.063],[.053,.063],[.085,.029]],bronze,10)
 g.rod(p,[0,2.216,z*2.319],.049,mat,10)
}
export function pillow(g,x,mat,index,m){
 g.place([x,0,0],()=>{
   standard(g,mat,m)
   cap(g,mat)
   grease(g,index,m,mat)
   feed(g,m,mat)
 })
}
