// The fitted furniture on the lake promenade. One bench has had its
// slats replaced with teak, the older one still carries green paint.
import {M,colour,tone} from './material.js'
import {X,Y,Z,TAU,PI,plus,pseudo} from './casting.js'
import {tube,nut,plank} from './fittings.js'
import {blanket} from './textile.js'
import {blanket as cover} from './folds.js'
import {labelUV} from './folio.js'
import {seats} from './portico.js'

const both=[-1,1]
const iron=colour(M.green,0x1e3c3c)
const patina=colour(M.green,0x356362)
const bare=tone(M.iron,.718)
const sheen=tone(M.steel,.761)
const bronze=colour(M.bronze,0x936742)
const brass=colour(M.brass,0xb38953)
const roundel=colour(M.cream,0xb9af97)
const walnut=colour(M.teak,0x693622)
const dark=colour(M.paint,0x325249)

function pedestal(g,x,s){
 const axis=[s,0,0]
 const point=(y,z)=>[x,y,z]
 const p=(y,z)=>[x+s*.024,y,z]
 for(const sign of both){
   const a=.212*sign
   const ankle=point(.069,a)
   g.bevel(x,.033,a,.112,.076,.123,.011,bare,32)
   g.box(x,.011,a,.151,.029,.177,bare,32)
   for(let d of both)nut(g,[x+.053*d,.022,a],Y,.014,sheen)
   g.lathe(ankle,Y,[[0,.049],[.013,.054],[.029,.054,bronze],[.037,.043],
       [.076,.038],[.085,.037],[.097,.025]],iron,11)
   g.sweep([point(.161,a),point(.221,a*.834),point(.268,a*.52),point(.302,a*.3),
    point(.364,a*.673),point(.399,a)],.027,iron,8)
   g.ring(point(.333,a*.312),X,.052,.019,.039,patina,15)
 }
 g.ring(point(.202,0),X,.083,.022,.045,patina,19)
 for(let a of both){
   g.sweep([point(.224,.119*a),point(.191,.138*a),point(.147,.127*a),
      point(.124,.096*a),point(.132,.074*a),point(.15,.071*a)],.013,iron,7)
 }
 g.rod(point(.262,-.063),point(.262,.063),.018,bronze,8)
 g.girder(point(.392,-.262),point(.392,.245),.065,.043,iron,X,.007)
 // Chamfered and scrolled return, forged as a single strip.
 const base=point(.407,.234),top=point(.984,.337)
 g.sweep([point(.379,.159),point(.383,.219),point(.422,.251),
    point(.68,.293),point(.971,.337)],.028,iron,10)
 g.ring(point(.958,.312),X,.048,.019,.037,iron,18)
 g.ring(point(.89,.329),Y,.035,.014,.027,bronze,9)
 const profile=[point(.464,-.198),point(.583,-.196),point(.631,-.178),
      point(.65,-.147),point(.664,-.043),point(.652,.143),point(.655,.256)]
 g.sweep(profile,.021,iron,10)
 const t=point(.57,-.099)
 g.ring(t,X,.081,.017,.026,patina,20)
 for(let i=0;i<4;i++){
    const a=.83+PI*.5*i
    const end=point(.57+.087*Math.sin(a),-.099+.087*Math.cos(a))
    g.rod(t,end,.011,patina,7)
 }
 g.rod(plus(t,X,-.021),plus(t,X,.021),.037,bronze,14,true)
 nut(g,p(.57,-.099),axis,.024,brass)
 g.sweep([point(.481,-.105),point(.487,.028),point(.52,.103),
     point(.59,.136),point(.645,.154)],.017,iron,8)
 g.sweep(profile.slice(3,6).map((q,i)=>plus(q,Y,i===1?.023:.029)),.033,walnut,10,true)
 for(const f of [base,top]){
    g.rod(plus(f,X,-.039),plus(f,X,.039),.042,iron,11,true)
    nut(g,plus(f,X,s*.038),axis,.023,brass,true)
 }
}

function waiting(g,w,k){
 const rng=pseudo(k?374:2124)
 const stock=k?tone(dark,.862):colour(M.teak,0x693821)
 const x=w*.5-.161
 for(const side of both)pedestal(g,x*side,side)
 for(let z of [-.115,.125])g.box(0,.383,z,x*2,.058,.04,iron,12)
 g.rod([-x,.209,.004],[x,.209,.004],.027,iron,10)
 for(let a of both)for(let s of both){
   g.rod([a*x,.202,.004],[a*(x-.529),.375,.105*s],.013,patina,8)
 }
 for(let i=0;i<6;i++){
   const z=.09*i-.225
   const timber=tone(stock,.836+.233*rng())
   plank(g,27*k+i,()=>g.bevel(0,.431,z,w,.043,.083,.006,timber))
   for(let s of both)g.rod([x*s,.448,z],[x*s,.454,z],.009,bronze,8,true)
 }
 g.pitch([0,.526,.214],.147,()=>{
    for(let i=0;i<5;i++){
      const y=.093*i
      const timber=tone(k&&i===1?walnut:stock,.779+.298*rng())
      plank(g,27*k+i+7,()=>g.bevel(0,y,0,w,.083,.044,.007,timber))
      for(let s of both)g.rod([x*s,y,.064],[x*s,y,-.025],.01,brass,8,true)
    }
    // A worn foundry tag from the same works as the window frames.
    const label=k?.714:0
    g.bevel(label,.276,-.026,.264,.061,.013,.004,bronze)
    g.box(label,.276,-.033,.19,.039,.005,iron)
    for(let s of both)g.rod([label+.113*s,.276,-.032],[label+.113*s,.276,-.036],.007,brass,8,true)
    for(let i=-1;i<=1;i++){
       g.ring([label+.052*i,.276,-.035],Z,.012,.004,.006,roundel,9)
    }
 })
}

const china=colour(M.ivory,0xe4dcbe)
const oxblood=colour(M.enamel,0x912b27)
const pewter=tone(M.steel,.876)
const tea=colour(M.enamel,0x563722)
const cork=colour(M.cork,0x714826)
const up=[0,0,0]

function vacuum(g){
 g.lathe(up,Y,[[0,0],[0,.046],[.003,.05],[.017,.05],[.019,.046],
    [.026,.046],[.028,.048,brass],[.259,.048,oxblood],[.264,.048],[.27,.044],
    [.279,.041],[.287,.03],[.293,.024],[.307,.024],[.309,.017],[.278,.017]],pewter,24)
 for(let i of [.036,.052,.235,.246])g.ring([0,i,0],Y,.0482,.0012,i===.036?.006:.003,china,24)
 g.lathe(up,Y,[[.284,.015],[.309,.018],[.311,.024],[.331,.023],
    [.335,.019],[.335,.015],[.337,.013,oxblood],[.337,0,oxblood]],cork,20)
 tube(g,[[.039,.065,0],[.081,.065,0],[.081,.222,0],[.039,.222,0]],.006,pewter,.013,10)
 g.lathe([.081,.083,0],Y,[[0,.006],[.009,.011],[.109,.011],[.12,.006]],bare,11)
 for(let j=0;j<6;j++){
   g.ring([.081,.112+.012*j,0],Y,.011,.003,.0052,tone(M.rubber,1.399),10)
 }
 for(const h of [.068,.219]){
   g.ring([0,h,0],Y,.048,.0028,.017,brass,24)
   g.box(.049,h,0,.009,.021,.028,bronze)
 }
}
function enamelCup(g){
 g.lathe(up,Y,[[0,0],[0,.029],[.005,.035],[.012,.039],
   [.079,.046],[.084,.048,oxblood],[.087,.047,oxblood],[.088,.044,oxblood],
   [.083,.043],[.013,.034],[.012,0]],china,20)
 g.ring([0,.011,0],Y,.039,.002,.004,pewter,20)
 g.ring([0,.068,0],Y,.045,.002,.002,oxblood,20)
 g.lathe(up,Y,[[.053,.043],[.052,.04],[.052,.032],[.052,.0]],tea,20)
 g.ring([0,.057,0],Y,.042,.001,.002,cork,20)
 g.sweep([[.039,.068,0],[.055,.072,0],[.067,.071,0],[.074,.064,0],
  [.076,.05,0],[.07,.034,0],[.058,.023,0],[.035,.019,0]],.005,china,10)
}

function gazette(g){
 // The outermost sheet rises sharply at the turned corner. The column
 // of type and its rules wrap continuously over the ridge.
 const [[u,v],,[r,t]]=labelUV('paper',4)
 const blush=colour(M.letterpress,0xf7f2e5)
 const offset=(a,b)=>{
   const bow=.0035*Math.sin(9.33*a+4.98*b)*Math.sin(6.31*b-8.31*a)
   const curl=Math.max(0,1-b-1.26*a-.61),roll=Math.max(0,b-.749)
   return [(a-.5)*.364+curl**2*.219,.013+bow+.116*curl**2+.187*roll**2,
    (.5-b)*.258-.242*curl**2+.093*roll**2]
 }
 const vec=(i,j,k=0)=>{
    const q=offset(i/20,j/14)
    q[1]-=k
    return q
 }
 const uv=(i,j)=>[r-(r-u)*i/20,t-(t-v)*.526*(j/14)]
 for(let i=0;i<20;i++)for(let j=0;j<14;j++){
    const points=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]]
    g.face(...points.map(p=>vec(...p)),blush,null,points.map(p=>uv(...p)))
    function edge(a,b){
      const p=vec(...a),q=vec(...b)
      const base=q=>[q[0],.0059,q[2]]
      g.face(p,q,base(q),base(p),M.paper)
    }
    if(!j)edge(points[1],points[0])
    if(j===13)edge(points[3],points[2])
    if(!i)edge(points[0],points[3])
    if(i===19)edge(points[2],points[1])
 }
 for(let i=0;i<3;i++)g.yaw([-.0026*i,.0012+.0022*i,.0031*i],-.026+i*.014,()=>{
    g.box(0,0,0,.362,.0022,.251,i===1?M.paper:china)
 })
}
function lunch(g){
 g.yaw([-.426,.453,-.036],.614,()=>vacuum(g))
 g.yaw([-.558,.453,-.139],-2.481,()=>enamelCup(g))
 g.yaw([-.048,.454,-.054],-.185,()=>gazette(g))
}

export function landing(g){
 g.batch('landing',{sampling:.703},()=>{
    for(const [i,[x,z,w]] of seats.entries()){
       g.place([x,0,z],()=>{
          waiting(g,w,i)
          if(!i)lunch(g)
          else g.batch('wrap',{sampling:1.17},()=>blanket(g,cover,colour(M.drill,0x734233)))
       })
    }
 })
}
