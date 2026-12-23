// Painted wood slats in pressed brass cheeks. The second shade is pulled
// almost to the head box. Cords on the two ladders have stretched by
// different amounts. Slats keep the correct pitch between the tapes.
import {M,tone,colour} from './material.js'
import {X,Y,PI,pseudo} from './casting.js'
import {plank} from './fittings.js'
const both=[-1,1]
const moss=colour(M.paint,0x3c6256)
const straw=colour(M.cork,0xcab37b)
const canvas=colour(M.paper,0xe2cfaa)
const oak=colour(M.teak,0x81441e)
const iron=colour(M.iron,0x313934)
const trim=tone(M.brass,.85)
function blade(g,w,material){
 const edge=.033
 const knots=[[-edge,-.0016],[-edge,.0018],[-.015,.0042],[.012,.0044],[edge,.0014],[edge,-.0018],[.012,.0007],[-.013,.0005]]
 const v=(i,s)=>[s*w*.5,knots[i][1],knots[i][0]]
 for(let i=0;i<8;i++){
    const j=(i+1)%8,a=v(i,-1),b=v(j,-1),c=v(j,1),d=v(i,1)
    g.face(a,b,c,d,material)
 }
 for(let s of both){
   for(let i=1;i<=3;i++){
     const q=[v(i,s),v(i+1,s),v(8-i,s),v((9-i)%8,s)]
     if(s<0)q.reverse()
     g.face(...q,material)
   }
 }
}
function pull(g,x,y0,y1){
 // Two lifted cords return on the same pulley. The bakelite bob on
 // the shorter one rests above the join in the bottom rail.
 g.rod([x-.024,y0,-.018],[x+.022,y0,-.018],.029,trim,12,true)
 g.rod([x-.051,y0,-.018],[x+.037,y0,-.018],.009,M.steel,9,true)
 for(let k=0;k<=1;k++){
   const a=x-.007+k*.015,t=y1+.227*k
   const px=a+.021-.009*k
   g.sweep([[a,y0+.028,-.037],[a,y0+.031,-.008],[a,y0+.023,.054],[a,y0+.001,.077],
            [px,y0-.31,.084],[px,t,.084]],.0027,canvas,6)
   g.lathe([px,t,.084],Y,[[-.094,0],[-.094,.013],[-.089,.016],[-.08,.016],
       [-.071,.014,trim],[-.029,.008],[-.021,.012],[-.013,.012],
       [-.009,.01,trim],[-.005,.009],[-.004,.003],[-.001,.002]],oak,10)
 }
}
function shade(g,width,n,compressed,base,tilt,roll,seed){
 const rng=pseudo(seed)
 const cap=width+.071
 plank(g,seed,()=>g.bevel(0,.017,0,cap,.082,.094,.009,moss))
 g.box(0,-.016,.046,cap-.034,.006,.008,trim)
 for(let s of both){
    const x=s*(cap/2-.03)
    g.bevel(x,.005,-.043,.029,.112,.169,.006,iron)
    g.bevel(x,.003,.019,.046,.089,.071,.005,trim)
    for(let t of both)g.rod([x,t*.029,.053],[x,t*.029,.061],.0061,M.steel,8,true)
 }
 const u=width*.381,bottom=-.093-.0516*n,dy=.0088*compressed
 const y=bottom-dy-.016
 for(let j=0;j<n+compressed;j++){
    let t=-.081-.0516*j
    if(j>=n)t=bottom+.0057-(j-n)*.0088
    const angle=j<n?tilt+.036*(rng()-.5):.018
    const tip=roll*Math.min(1,j/n)+.0014*(rng()-.5)
    const stock=tone(base,.876+.149*rng())
    g.roll([0,t,0],tip,()=>g.pitch([0,0,0],angle,()=>blade(g,width,stock)))
 }
 g.roll([0,y,0],roll,()=>{
   plank(g,23,()=>g.bevel(0,0,0,width+.008,.031,.074,.0047,base))
   for(let s of both){
     const x=s*u
     g.box(x,0,0,.023,.034,.079,trim)
     g.rod([x,0,.036],[x,0,.045],.0076,iron,8,true)
   }
 })
 for(let s of both){
   const x=s*u,b=y+roll*x
   for(let q of both){
     const z=.0345*q
     g.box(x,(b-.003)*.5,z,.0194,-b-.003,.0024,tone(straw,.917))
     g.rod([x+.007,b,z+.0017],[x+.007,-.011,z+.0017],.0016,canvas,5)
   }
   for(let j=0;j<n;j++){
     const v=-.084-.0516*j+roll*x*j/n
     g.girder([x,v+.032*Math.sin(tilt),-.035],[x,v-.032*Math.sin(tilt),.035],.008,.0036,straw,X)
   }
 }
 pull(g,-width*.5+.042,-.031,y-.524)
}
export function venetian(g){
 g.batch('watchOffice',()=>{
   g.yaw([-13.209,3.332,24.581],PI,()=>shade(g,1.861,21,12,colour(M.paint,0xc5bd9d),.548,.024,472))
   g.yaw([-15.74,3.336,24.583],PI,()=>shade(g,2.377,7,27,colour(M.paint,0x748877),.398,-.021,2067))
 })
}
