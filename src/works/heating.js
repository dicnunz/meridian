// Tapped cast-iron sections bolted through two horizontal headers. The
// outside two feet carry the weight. Condensate leaves at floor level,
// clear of the bookcase and of the rim of the tea cabinet.
import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,plus,mul,norm,pseudo} from './casting.js'
import {nut,tube,valve} from './fittings.js'
const zink=colour(M.zinc,0x433e34)
const bronze=colour(M.bronze,0x957550)
const lead=colour(M.grate,0x393638)
const both=[-1,1]
const upper=.754,lower=.193
export function radiator(g,count,dye,seed){
 const pitch=.087
 const half=pitch*(count-1)/2
 const rng=pseudo(seed)
 const hot=colour(M.coal,dye)
 const trim=tone(hot,1.16)
 for(let y of [lower,upper]){
   g.rod([-half-.056,y,0],[half+.056,y,0],.039,lead,14,true)
   for(let i of both){
      g.lathe([i*half,y,0],mul(X,i),[[.031,.051],[.039,.054],[.043,.05],
        [.043,.032],[.056,.032,zink],[.058,.027,bronze],[.058,0,zink]],trim,14)
      if(i===(y===lower?1:-1))nut(g,[i*(half+.058),y,0],mul(X,i),.024,bronze)
   }
 }
 for(let i=0;i<count;i++){
    const x=pitch*i-half
    const metal=tone(hot,.911+.147*rng())
    const foot=i===0||i===count-1
    const path=[],radii=[]
    // The large shoulders curve around the top and bottom feed.
    // Narrow the section at mid-height for air circulation.
    for(const s of both){
      const height=s<0?lower:upper
      for(let j=0;j<=8;j++){
        const a=j*PI/8
        path.push([x,height+s*.066*Math.sin(a),s*.069*Math.cos(a)])
        radii.push(.0317+.0029*Math.cos(2*a))
      }
      for(let j=1;j<=3;j++){
        path.push([x,height-s*(j===1?.077:j===2?(upper-lower)*.5:upper-lower-.077),-.069*s])
        radii.push(j===2?.0232:.0267)
      }
      if(foot){
         g.lathe([x,0,s*.068],Y,[[0,.041],[.011,.041],[.014,.035],[.017,.031],
          [.048,.023],[.065,.021],[.131,.024],[.178,.032]],metal,11)
      }
      g.rod([x,height,0],[x,height,.071],.026,metal,9)
    }
    path.push(path[0]);radii.push(radii[0])
    g.sweep(path,radii,metal,10)
    for(let y of [lower,upper]){
       g.lathe([x,y,0],X,[[-.034,.038],[-.032,.055],[-.026,.063],
        [.023,.063],[.029,.057],[.034,.04]],metal,13)
    }
    // Applied bead on the front of every piece.
    g.sweep([[x,.243,.098],[x,.271,.097],[x,.472,.093],[x,.677,.097],[x,.708,.098]],.0031,trim,6)
 }
 for(let s of both){
   const x=s*(half+.143)
   const y=s>0?upper:lower
   tube(g,[[x,0,0],[x,y,0],[s*(half+.052),y,0]],.018,bronze,.055,12)
   g.lathe([x,0,0],Y,[[0,.067],[.007,.066],[.012,.05],[.02,.028],[.026,.024],[.026,.017]],zink,14)
   for(let side of both)nut(g,[x,.009,.052*side],Y,.0066,bronze)
   for(let [v,r] of [[y-.104,.027],[.049,.024]])g.rod([x,v-.008,0],[x,v+.008,0],r,zink,8,true)
   g.rod([s*(half+.061),y,0],[s*(half+.085),y,0],.026,bronze,6,true)
   if(s<0)continue
   // Packed stem, oval valve body and separate hex gland.
   g.lathe([x,.644,0],Y,[[-.084,.018],[-.078,.026],[-.061,.026],[-.053,.022],
     [-.039,.021],[-.026,.035],[-.011,.041],[.014,.039],[.03,.028],[.037,.019]],bronze,13)
   const dir=norm([0,.248,1])
   const p=[x,.644,0]
   g.lathe(p,dir,[[.012,.022],[.042,.021],[.046,.014],[.063,.014],
     [.064,.008],[.097,.008,M.steel]],bronze,13)
   g.rod(plus(p,dir,.047),plus(p,dir,.059),.018,M.brass,6,true)
   valve(g,plus(p,dir,.098),dir,.055,M.flywheel,4)
 }
}
export function heating(g){
 g.yaw([-17.087,.003,21.638],PI*.5,()=>radiator(g,12,0x77685a,317))
}
