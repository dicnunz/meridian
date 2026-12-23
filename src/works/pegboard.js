// An apprentice's tool set. All hanging tools are dimensioned to the
// centres of the actual hooks. The shadow pass sees the handles, jaws,
// pins and teeth independently of the recessed holes in the panel.
import {M,colour,tone} from './material.js'
import {stamp} from './legend.js'
import {X,Y,Z,PI,TAU,plus,sub,mul,norm,add,pseudo,radial} from './casting.js'
import {nut,tube} from './fittings.js'
const both=[-1,1]
const poplar=colour(M.teak,0x9e653a)
const iron=colour(M.iron,0x2c2924)
const black=colour(M.rubber,0x141615)
const inlay=colour(M.cork,0x171914)
const mint=colour(M.green,0x315b51)
const red=colour(M.flywheel,0xae3c1f)
const ochre=colour(M.warn,0xad7327)
const chrome=colour(M.steel,0xd4d0bf)
const pewter=colour(M.coal,0x77726a)
const nickel=colour(M.zinc,0x959285)
const rim=colour(M.bronze,0x886a3e)
const pad=.034,cols=45,rows=30,w=cols*pad,h=rows*pad
const xAt=a=>(a-(cols-1)*.5)*pad
const yAt=a=>(a-(rows-1)*.5)*pad
const point=(i,j,z)=>[xAt(i),yAt(j),z]
function peg(g,i,j,length=.047,r=.0033){
 const v=point(i,j,.002)
 g.lathe(v,Z,[[-.006,r],[.001,r*1.04],[.002,r*2.7],[.004,r*2.57],
    [.005,r*1.33],[length-.005,r]],nickel,10)
 g.sweep([point(i,j,length-.004),point(i,j,length+.0001),point(i,j+.118,length+.004),
    point(i,j+.372,length+.004)],[r,r,r*1.03,r*1.04],nickel,7)
 g.rod(point(i,j+.369,length+.004),point(i,j+.471,length+.004),r*1.334,black,8,true)
}
function backing(g){
 const lumber=colour(M.teak,0x77462b)
 g.bevel(0,0,-.025,w+.02,h+.021,.05,.004,lumber,1)
 g.plane([0,0,0],[w,0,0],[0,h,0],M.rack,[[0,0],[w,0],[w,h],[0,h]])
 for(let s of both){
   g.bevel(0,s*(.5*h+.021),-.017,w+.095,.044,.067,.0034,mint)
   g.bevel(s*(.5*w+.021),0,-.017,.044,h-.003,.067,.0034,lumber)
   g.box(0,s*(h*.5+.003),.0044,w,.004,.017,rim,2)
   g.box(s*(w*.5+.003),0,.0044,.004,h,.017,rim,2)
   for(let x of [-.736,-.323,0,.323,.736])nut(g,[x,s*(.5*h+.021),.016],Z,.007,chrome)
 }
 // The large return at the foot of the column stands farther out
 // than the brickwork above. Two unequal sets of spacers meet it.
 for(let y of [-.39,.319])for(let x of [-.298,.298]){
   g.bevel(x,y,-.064,.092,.093,.028,.005,iron)
   g.rod([x,y,-.075],[x,y,y<0?-.163:-.315],.018,iron,10,true)
   nut(g,[x,y,0],Z,.011,rim,true)
 }
}
function ringEnd(g,r,t,material){
 const b=.002
 g.lathe([0,0,0],Z,[[-t,r*.63],[-t,r-b],[-t+b,r],[t-b,r],[t,r-b],
  [t,.645*r],[t-.001,r*.587],[-t+.001,.587*r,iron],[-t,r*.63]],material,24)
}
function jaws(g,r,t,material){
 const cuts=[]
 // Coordinates of the opening, from one flat to the other.
 for(let i=0;i<=20;i++){
   const q=-PI*.209+(1+.418)*PI*i/20
   const x=Math.cos(q),y=Math.sin(q)
   const i0=[x*.594,Math.min(.55,y*.697)]
   const outer=[x,y]
   if(i===0||i===20){
     i0[0]=.531*(i===0?1:-1);i0[1]=-.689
     outer[0]=i0[0]*1.34;outer[1]=-.728
   }else if(i<6||i>14)i0[0]=.508*(i<6?1:-1)
   cuts.push([outer,i0])
 }
 for(let j=0;j<20;j++){
   const pt=(i,inset,z)=>[r*cuts[i][inset][0],r*cuts[i][inset][1],z*t]
   const face=(d,i,ds=[0,1])=>ds.map(v=>pt(i,v,d))
   for(let d of both){
     const q=[...face(d,j),...face(d,j+1,[1,0])]
     g.face(...(d===1?q.reverse():q),material)
   }
   for(let k of [0,1]){
      const q=[pt(j,k,-1),pt(j+1,k,-1),pt(j+1,k,1),pt(j,k,1)]
      g.face(...(k?q.reverse():q),k?chrome:material)
   }
   if(!j||j===19){
      const i=j===19?20:0
      const q=[...face(-1,i),...face(1,i,[1,0])]
      g.face(...(j?q:q.reverse()),material)
   }
 }
}
function spanners(g){
 for(let i=0;i<8;i++){
   const k=2+2*i,sz=1-i*.073
   const r=.0216*sz,t=.0052*sz,l=.319*sz
   const bright=tone(i===2||i===7?nickel:chrome,1.-(i%3)*.091)
   const c=point(k,26,.026)
   c[1]-=r*.587-.0033
   peg(g,k,26,.041)
   g.roll(c,.017*Math.sin(i*9.87),()=>{
     ringEnd(g,r,t,bright)
     const bottom=-l+.018*sz
     g.bevel(0,(bottom-r*.767)*.5,0,r*.966,-bottom-r*.767,t*1.42,t*.47,bright)
     g.bevel(0,-l*.452,t*.688,r*.598,l*.461,.0014,.00061,pewter)
     for(let j of [-1,1])g.rod([r*.291*j,-l*.613,t*.769],[r*.291*j,-l*.292,t*.769],.00092,chrome,6)
     g.roll([.001*sz,-l,0],.213,()=>jaws(g,r*1.216,t,bright))
   })
 }
}
// Jointed pliers. A rivet goes through both cheeks. The two handles
// have different bends and meet only at the hinge.
function pliers(g,i,j,angle,grip){
 peg(g,i-1,j,.055);peg(g,i+1,j,.055)
 g.roll(point(i,j-1.371,.033),angle,()=>{
    for(let s of both){
       g.place([0,0,.0048*s],()=>{
          tube(g,[[0,0,0],[s*.023,.031,0],[s*.031,.074,0],[s*.041,.126,-s*.006]],
             .0069,pewter,.016,9)
          g.sweep([[s*.025,.043,0],[s*.032,.071,0],[s*.039,.112,-s*.006],[s*.041,.128,-s*.006]],
             [.012,.0104,.0116,.0113],grip,10,true)
          g.girder([0,0,0],[-s*.013,-.017,0],.009,.019,chrome,Z,.002)
          g.girder([-s*.013,-.013,0],[-s*.007,-.057,-s*.004],.009,.013,chrome,Z,.002)
          for(let t=0;t<7;t++){
             const y=-.057+.0034*t
             g.rod([-.003*s-.00047*t*s,y,-.007],[-.003*s-.00047*t*s,y,.003],.00136,pewter,5)
          }
       })
    }
    g.lathe([0,0,0],Z,[[-.012,0],[-.012,.015],[-.004,.019],[.012,.018],[.016,.014],[.016,0]],pewter,14)
    nut(g,[0,0,.015],Z,.008,chrome,true)
 })
}
function saw(g,i,j){
 for(let k of [i+1,i+7])peg(g,k,j,.052)
 g.place(point(i,j,.032),()=>{
   // A tension frame with a wing nut, brass rivets and a rusting
   // strip of saw steel at the lower edge of the bow.
   const tubeShape=[[0,-.128,0],[.004,.012,0],[.225,.012,0],[.269,-.062,0],[.282,-.121,0]]
   tube(g,tubeShape,.009,iron,.036,10)
   g.girder([.009,.012,0],[.214,.012,0],.018,.019,red,Z,.003)
   const end=[.287,-.122,0]
   const h=[[.265,-.047,0],[.325,-.041,0],[.36,-.146,0],[.325,-.152,0],[.29,-.127,0]]
   tube(g,h,.013,poplar,.018,10,4)
   g.rod([-.036,-.127,0],[.032,-.127,0],.0041,chrome,10,true)
   g.rod([-.013,-.127,0],[-.021,-.127,0],.011,chrome,6,true)
   g.rod([-.021,-.152,0],[-.021,-.103,0],.0037,rim,8,true)
   g.bevel(.139,-.129,0,.294,.016,.0021,.0009,nickel)
   for(let k=0;k<67;k++){
     const x=.007+k*.004
     g.face([x,-.136,.0004],[x+.004,-.136,.0004],[x+.0036,-.14,.0004],[x+.0036,-.14,.0004],pewter)
   }
   for(let p of [[0,-.126,0],end,[.302,-.044,0],[.339,-.146,0]]){
      g.rod(plus(p,Z,-.014),plus(p,Z,.013),.006,rim,8,true)
   }
 })
}
function rack(g){
 const x=.351,y=yAt(11)
 const colours=[red,poplar,black,ochre,mint,red,iron]
 g.place([x,y,0],()=>{
   // Two rails hold the drivers by the flared shoulder. Gaps in the
   // rails expose the square and round shanks from either side.
   for(let z of [.012,.047])g.bevel(0,0,z,.614,.019,.019,.002,rim)
   for(let a of [-.299,.299,0])g.box(a,0,.027,.011,.024,.054,iron)
   for(let [i,mat] of colours.entries()){
      const a=(-3+i)*.084+.033
      const t=.141-.01*i
      const r=.014+.003*Math.sin(1.56+i*.883)
      g.lathe([a,.0069,.029],Y,[[-t,.0019],[-t+.014,.0033],[-.034,.0038],[-.021,.004],
       [-.01,.0066,chrome],[.004,.0078,rim],[.008,.0147,mat],[.019,.0158,mat],
       [.026,r*.714,mat],[.034,r,mat],[.103-i*.004,r,mat],[.112-i*.004,r*.733,mat],
       [.114-i*.004,0,mat]],nickel,10)
      g.girder([a,.008-t,.029],[a,-t-.009,.029],.008,.002,chrome,X,.0006)
   }
 })
}
function clubs(g){
 for(let i=0;i<3;i++){
   const x=4+6*i
   for(let j of [-1,1])peg(g,x+j,14,.063)
   const w=.029-i*.0021
   g.roll(point(x,14,.038),i===1?-.056:.012,()=>{
      g.lathe([0,0,0],Y,[[-.338,0],[-.337,.014],[-.329,.019],[-.294,.018],
        [-.164,.014],[-.069,.017],[-.064,.018,rim],[.024,.015],[.052,.014],[.053,0]],i?poplar:mint,12)
      if(i===1){
        g.lathe([0,.034,0],X,[[-.072,0],[-.072,w],[-.069,w+.004],[-.045,w+.004,black],
           [-.043,w-.003],[.041,w-.003],[.043,w+.004],[.059,w+.004,black],[.059,0,black]],poplar,14)
      }else{
        g.bevel(.014,.023,0,.09,.038,.041,.004,iron)
        g.lathe([0,.023,0],X,[[-.078,0],[-.074,.014],[-.059,.017],[-.057,.016],
          [-.052,.013],[-.044,.011],[-.031,.014],[-.024,.016]],chrome,12)
        if(i===0)g.rod([.052,.023,0],[.073,.023,0],.018,pewter,10,true,.006)
        else g.lathe([.064,.023,0],X,[[-.011,.011],[-.005,.016],[.002,.017],[.013,.013],[.019,0]],nickel,10)
      }
   })
 }
}
export function panel(g){
 g.yaw([-11.875,1.775,-3.692],-PI*.5,()=>{
   backing(g)
   spanners(g)
   pliers(g,20,24,-.021,mint)
   pliers(g,24,24,.014,red)
   saw(g,31,25)
   rack(g);clubs(g)
 })
}
