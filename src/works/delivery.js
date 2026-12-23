import { M,tone,colour } from './material.js'
import { TAU,PI,plus,X,Y,Z,radial,add,mul } from './casting.js'
import { flange,tube,nut,valve } from './fittings.js'
import { shaftHeight,throwRadius,rodLength,rodSeats,reliefPosition } from './crank.js'
import { bearings } from './bounds.js'
// Delivery line downstream from the reciprocating plungers. The outlet
// and its water simulation use the very same mouth and bore.
export const delivery={x:1.107,z:3.277,y:.168,bore:.112, jacket:.146}
const pair=[-1,1]
const working=colour(M.green,0x28413e),iron=colour(M.iron,0x323738)
const rust=colour(M.foundry,0x704537)
const axis=-7.398,spring=6.458,dia=.242
function pumps(g,n,i){
 const x=rodSeats[i],X0=x+.392,z=1.173,r=i?.408:.354
 const y=shaftHeight+throwRadius+rodLength
 const black=tone(M.green,.641),mat=i?M.green:colour(M.green,0x2b5352)
 const seat=[X0,.644,z]
 g.lathe(seat,Y,[
   [0,1.393],[.098,1.393],[.122,1.313],[.193,1.263],[.264,1.094],
   [.321,1.094],[.407,.983],[1.213,.983],[1.258,1.18],[1.324,1.18],
   [1.329,1.17,M.brass],[1.399,1.162],[1.446,1.019],[1.468,.653],
   [1.504,.461,M.bronze],[1.586,.461,M.bronze],[1.615,.317,M.brass],[1.618,.079/r,M.rubber],[1.479,.079/r,M.bronze],
  ].map(([h,rr,f])=>[h,rr*r,f]),mat,20)
 for(let j=0;j<10;j++){
   const a=j*TAU/10
   const s=[X0+r*1.051*Math.cos(a),2.038,z+r*1.051*Math.sin(a)]
   nut(g,s,Y,.039,M.iron)
   if(j%2)g.rod([s[0],1.056,s[2]],[s[0],1.952,s[2]],.025,black,7)
 }
 g.batch(i?'rodB':'rodA',{animated:true},()=>{
   // A stepped dog clears the vertical guides on either side of the
   // crosshead. Both plungers remain seated over the entire stroke.
   g.bevel(x+.315,y,.012,.304,.217,.167,.031,mat)
   g.box(X0,y+.002,z*.527,.149,.196,z+.127,mat)
   g.rod([X0,y-.166,z],[X0,y+.161,z],.137,M.bronze,12,true)
   nut(g,[X0,y+.16,z],Y,.081,M.steel)
   g.lathe([X0,y,z],Y,[[-4.809,.076],[-.408,.076],[-.376,.109,M.brass],
     [-.257,.109,M.bronze],[-.229,.081,M.iron],[-.127,.081,M.iron]],M.steel,12)
 })
 // Each valve case has a suction line from below and a pressure outlet.
 const sx=X0-.324,oz=z+.742
 tube(g,[[sx,.514,oz],[sx,1.176,oz],[sx,1.176,z]],.134,M.iron,.227,12,5)
 tube(g,[[X0,1.48,z+.232],[X0,1.48,2.019],[X0,.904,2.019],[X0,.904,delivery.z]],.117,M.copper,.217,12,5)
 flange(g,[X0,1.48,z+.564],Z,.117,black,5,M.bronze,12)
 flange(g,[X0,.904,2.532],Z,.117,mat,5,M.iron,12)
}
function petcock(g,x,y,z,n){
 const mat=n===2?rust:M.green
 g.lathe([x,y,z],Y,[[.053,.113],[.173,.143],[.194,.157],[.217,.161],[.244,.117],
   [.283,.089],[.319,.082,M.brass],[.348,.082,M.brass],[.362,.043],[.519,.035,M.steel]],
   mat,14)
 valve(g,[x,y+.521,z],Y,.178,n===2?M.warn:M.flywheel)
 // A serviceable needle and screwed retaining bush take the bleed
 // away from the spindle. The vapour and the hiss use the rim itself
 // for their common origin, including the angle of the initial jet.
 const mouth=[...reliefPosition,z]
 const nozzle=[.99604,-.08891,0]
 g.lathe(mouth,nozzle,[[-.142,.031],[-.112,.042],[-.098,.042],[-.097,.039,M.brass],
   [-.087,.039],[-.078,.032],[-.056,.032],[-.049,.039],[-.022,.039],[-.021,.036,M.iron],
   [-.018,.038],[-.011,.038],[-.009,.041,M.brass],[-.002,.041,M.brass],[.0,.039,M.brass],
   [0,.025,M.brass],[-.004,.023,M.copper],[-.052,.023,M.soot],[-.052,0,M.soot]],M.bronze,20)
 g.lathe(mouth,nozzle,[[-.08,.03],[-.078,.046],[-.058,.046],[-.056,.036]],M.brass,6)
 for(let k=0;k<4;k++){
    const a=-.042+.0054*k
    g.ring(plus(mouth,nozzle,a),nozzle,.0396,.0018,.0021,k===1?M.iron:M.copper,18)
 }
 if(n===2)g.lathe(mouth,nozzle,[[.0001,.01],[.0001,.03],[.014,.03],[.016,0]],M.iron,8)
}
function outlet(g,n){
 const a=delivery,y=.905
 const start=-6.272
 tube(g,[[start,.625,a.z],[start,y,a.z],[a.x,y,a.z],[a.x,a.y+.131,a.z]],a.jacket,M.copper,.294,16,7)
 flange(g,[-5.649,y,a.z],X,a.jacket,working,6,M.brass)
 flange(g,[-3.898,y,a.z],X,a.jacket,M.bronze,6)
 flange(g,[-.957,y,a.z],X,a.jacket,working,6,M.brass)
 flange(g,[.632,y,a.z],X,a.jacket,iron,6)
 for(let x of [-5.22,-2.716,-1.474,.361]){
   g.ring([x,y,a.z],X,.154,.027,.113,M.iron,16)
   if(x<0){
     g.box(x,.653,a.z,.103,.208,.096,M.iron)
     g.box(x,.579,a.z,.194,.031,.167,iron)
   }else{
     g.box(x,.387,a.z,.085,.782,.093,M.green)
     g.box(x,.058,a.z,.219,.114,.207,M.iron)
     g.rod([x,.257,a.z],[x,.653,a.z],.067,M.green,12)
     for(let s of pair)nut(g,[x+s*.071,.114,a.z],Y,.022,M.bronze)
   }
 }
 petcock(g,-.213,y,a.z,n)
 const p=[a.x,a.y,a.z]
 g.lathe(p,Y,[[.164,0],[.163,a.bore,M.soot],[.015,a.bore],[-.006,.12],[-.006,.162],[.007,.179,M.brass],[.073,.179,M.bronze],
   [.081,.145,M.brass],[.167,.147]],working,22)
 if(n===2){
   g.lathe(p,Y,[[-.046,0],[-.046,.127],[-.017,.178],[-.002,.178]],iron,18)
   nut(g,[a.x,a.y-.043,a.z],[0,-1,0],.046,M.iron)
 }
}
function header(g){
 const z=-17.278
 g.rod([axis,spring,z],[axis,spring,15.417],dia,working,22)
 g.lathe([axis,spring,z],Z,[[-.162,0],[-.151,.197],[-.074,dia],[-.042,.311],[0,.311],[.058,dia]],M.iron,16)
 tube(g,[[axis,spring,15.414],[axis,spring,16.241],[-6.071,spring,16.241],[-6.071,.556,16.241]],dia,working,.386,16,6)
 for(const z of [-12.693,-9.61,-2.61,3.913,10.339,15.312])
    flange(g,[axis,spring,z],Z,dia,z>0?M.green:M.bronze,6,M.iron,14)
 for(let c of bearings){
    for(let s of pair){
      const z=c+s*2.424
      if(z>16.8)continue
      g.ring([axis,spring,z],Z,.251,.028,.141,iron,18)
      g.box(axis,6.878,z,.113,.415,.124,M.iron)
      g.box(-7.116,6.912,z,.719,.134,.171,M.green)
    }
    const p=c-1.723
    g.rod([axis,spring,p],[-3.356,spring,p],.172,working,18)
    for(let x of [-6.832,-4.745])flange(g,[x,spring,p],X,.172,M.iron,5,M.bronze,14)
    for(let x of [-5.392,-2.665]){
      tube(g,[[x,8.333,c-.316],[x,8.333,p],[x,spring,p],[x-.973,spring,p]],.169,M.copper,.281,14,6)
      // Cap the butt joint into the larger distribution header.
      g.ring([x-.897,spring,p],X,.172,.048,.161,M.bronze,14)
      g.ring([x,6.883,p],Y,.172,.034,.081,M.brass,18)
    }
 }
}
export function plumb(g){
  g.batch('delivery',{sampling:.587},()=>{
    header(g)
    for(let [i,z] of bearings.entries()){
      g.place([0,0,z],()=>{
        pumps(g,i,0);pumps(g,i,1);outlet(g,i)
      })
    }
  })
}
