// Cast and polished parts of the four twin sets. All dimensions in
// metres, in the crank's rest frame. The web, link and fork rotate around
// separate centres. Keep real holes for the rod journals, even at TDC.
import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,mul} from './casting.js'
import {shaftHeight as H,throwRadius as eccentric,rodLength,rodSeats} from './crank.js'
import {nut} from './fittings.js'

const pair=[-1,1]
const pin=H+eccentric,block=pin+rodLength
const cold=colour(M.steel,0x676f74),iron=colour(M.iron,0x373737)
const shim=colour(M.brass,0xca985c)
const gunmetal=colour(M.bronze,0x7f5b39)
// Each post of the crank rests on a foot that reaches the bed. Set the
// axis in a single table to keep shafts, oilers and bearing caps aligned.
export const plinths=[-1.373,-4.013,-6.698]

function spindle(g,x,i,s){
 const px=x+s*.338
 // Split inside the middle bearing. The two forgings turn at exactly
 // the same angular velocity and are mounted a quarter turn apart.
 const end=i===0?(s>0?-.584:plinths[1]+.0001):(s>0?plinths[1]-.0001:-7.462)
 const axis=mul(X,s)
 const len=(end-px)*s
 const p=[px,H,0]
 g.lathe(p,axis,[[.055,.246],[.105,.246],[.121,.228,cold],[.125,.192],
                  [len,.192],[len,0,cold]],M.steel,28)

}
function cheeks(g,x,mat,i){
 g.rod([x-.408,pin,0],[x+.408,pin,0],.144,M.steel,32)
 const face=tone(mat,.81)
 for(const s of pair){
   const px=x+s*.338
   const u=mul(X,s)
   spindle(g,x,i,s)
   g.bevel(px,H+.183,0,.164,1.088,.393,.055,mat)
   g.rod([px-.096,pin,0],[px+.096,pin,0],.208,M.bronze,22,true)
   g.rod([px-.095,H,0],[px+.095,H,0],.259,iron,20,true)
   g.lathe([px,pin,0],u,[[.086,.18],[.102,.181],[.113,.157],[.116,.067],
       [.105,.059,cold],[.105,.0,M.soot]],M.steel,20)
   nut(g,[px+s*.104,pin,0],u,.042,M.bronze)
   // Broad heel and turned weight on the side opposite the pin.
   g.bevel(px,H-.316,0,.185,.394,.409,.031,face)
   g.lathe([px,H,0],X,[[-.091,.438],[-.091,.527],[-.077,.572],[.076,.572],
     [.092,.539],[.092,.437],[.071,.402],[-.074,.402],[-.091,.438]],M.iron,9,Y,PI-.575,PI+.575)
   for(let d of pair){
     const a=PI+d*.575
     const radial=k=>[0,k*Math.cos(a),k*Math.sin(a)]
     const q=(k,w)=>[px+w,H+radial(k)[1],radial(k)[2]]
     const path=[[-.091,.438],[-.091,.527],[-.077,.572],[.076,.572],[.092,.539],[.092,.437],[.071,.402],[-.074,.402]]
     for(let j=0;j<4;j++){
       const get=k=>q(path[k%8][1],path[k%8][0])
       const vs=[q(.48,0),get(2*j),get(2*j+1),get(2*j+2)]
       g.face(...(d>0?vs.reverse():vs),M.iron)
     }
   }
 }
}
// The big end receives a split brass shell. The cap studs run beside
// the journal. None of the nut heads or shoulders span the bore.
function bearing(g,x,mat){
 const c=[x,pin,0]
 g.lathe(c,X,[
   [-.23,.1455],[-.23,.175,shim],[-.211,.18,shim],[-.211,.215],
   [-.195,.227],[.195,.227],[.211,.215],[.211,.181],[.23,.176,shim],
   [.23,.1455,shim],[-.23,.1455,M.bronze]],mat,32)
 for(const v of pair){
   const z=v*.242
   g.bevel(x,pin-.029,z,.389,.129,.122,.019,tone(mat,.89))
   g.bevel(x,pin+.083,z,.391,.085,.122,.016,mat)
   g.box(x,pin+.038,z,.36,.005,.096,M.iron)
   for(const s of pair){
     const a=[x+s*.124,pin+.125,z]
     nut(g,a,Y,.043,shim,true)
     g.rod([a[0],pin-.117,z],[a[0],pin+.168,z],.024,cold,7,true)
     nut(g,[a[0],pin-.093,z],mul(Y,-1),.044,M.iron)
   }
 }
 g.lathe(c,Y,[[.154,.166],[.225,.169],[.341,.131],[.432,.088],
    [.474,.086,shim],[.487,.077],[rodLength-.315,.066],
    [rodLength-.206,.083],[rodLength-.124,.104],[rodLength-.087,.102]],M.steel,16)
 // Eye at the foot of the fork. Its pin belongs to the sliding block.
 g.lathe([x,block,0],X,[[-.121,.076],[-.121,.113],[-.108,.12],
   [-.107,.13],[-.099,.138],[.099,.138],[.107,.13],[.108,.12],
   [.121,.113],[.121,.076],[-.121,.076,M.steel]],M.bronze,26)
}
function saddle(g,x,mat){
 g.lathe([x,block,0],Y,[[.16,.138],[.228,.138],[.251,.117,M.brass],
   [.261,.079],[1.719,.079]],M.steel,22)
 g.bevel(x,block+.172,0,.457,.049,.328,.012,mat)
 g.rod([x-.236,block,0],[x+.236,block,0],.074,M.steel,20)
 for(const v of pair){
   const p=x+.18*v
   g.bevel(p,block+.025,0,.107,.298,.481,.025,mat)
   const u=mul(X,v)
   g.lathe([p,block,0],u,[[.038,.128],[.061,.126],[.076,.113,M.brass],
      [.076,.085],[.083,.074,M.steel],[.083,0,cold]],M.bronze,20)
   nut(g,[p+.081*v,block,0],u,.054,M.steel,true)
   const z=v*.251
   g.bevel(x,block,z,.576,.319,.086,.009,M.bronze)
   for(const w of pair){
     nut(g,[x+w*.189,block+.159,z],Y,.032,M.steel)
   }
 }
}
export function shaft(g,i,mat){
 const x=rodSeats[i]
 g.batch(i===0?'rotor':'return',{animated:true},()=>cheeks(g,x,mat,i))
 g.batch(i===0?'linkA':'linkB',{animated:true},()=>bearing(g,x,mat))
 g.batch(i===0?'rodA':'rodB',{animated:true},()=>saddle(g,x,mat))
}

export function guide(g,x,v,mat){
 // The contact strip stops below the full downward travel of the
 // slipper and leaves 3 mm for the film. A longer guide fouls the
 // shank of the connecting rod near quarter stroke.
 const strip=(z,w,d,y0,y1,m,r)=>g.bevel(x,(y0+y1)*.5,v*z,w,y1-y0,d,r,m)
 strip(.377,.229,.132,5.196,7.327,iron,.012)
 strip(.317,.196,.04,5.236,7.254,M.steel,.004)
 strip(.475,.266,.085,6.622,7.358,mat,.017)
 strip(.494,.103,.136,5.296,6.817,mat,.012)
 const u=mul(Z,v)
 for(let y of [5.411,5.897,6.383,6.903])nut(g,[x,y,v*.559],u,.037,M.bronze,true)
}
