// Fit an enamel subscriber disc and a black handset into the old red
// clock case. Co-ordinates up to the last placement are in the scanned
// case frame. The finger wheel has a continuous rim and ten actual bores.
import {ShapeUtils,Vector2} from 'three'
import {M,colour,tone} from './material.js'
import {X,Y,Z,O,PI,TAU} from './casting.js'
import {nut,tube} from './fittings.js'
import {cord} from './preserver.js'
import {plateUV} from './legend.js'

const red=colour(M.flywheel,0x922d21)
const bakelite=colour(M.enamel,0x211e1b)
const brass=colour(M.brass,0xc59356)
const bronze=colour(M.bronze,0x936036)
const ring=colour(M.iron,0x524134)
const {sin,cos}=Math
const both=[-1,1]
export const circle=(r,n,cx=0,cy=0,start=0)=>{
 const p=[]
 for(let j=0;j<n;j++){
   const theta=TAU*j/n+start
   p.push(new Vector2(cx+r*cos(theta),cy+r*sin(theta)))
 }
 return p
}
export function perforated(g,contour,holes,height,skin,side=skin){
 // Keep all vertices shared between the cheek and the inner walls.
 // Opposite contour winding turns the normal into the bore.
 const rows=[contour,...holes]
 rows.forEach((r,i)=>{if(ShapeUtils.isClockWise(r)!==(i>0))r.reverse()})
 const points=rows.flat()
 const at=(u,h)=>[u.x,u.y,h]
 const a=i=>at(points[i],0),b=i=>at(points[i],height)
 for(const [i,j,k] of ShapeUtils.triangulateShape(contour,holes)){
    g.face(b(i),b(j),b(k),b(i),skin)
    g.face(a(i),a(k),a(j),a(i),side)
 }
 for(const row of rows){
    for(let i=0;i<row.length;i++){
       const p=row[i],q=row[(i+1)%row.length]
       g.face(at(p,0),at(q,0),at(q,height),at(p,height),side)
    }
 }
}
function mark(g,name,r,z){
 const [[left,bottom],,[right,top]]=plateUV(name,2)
 const u=(left+right)/2,v=(bottom+top)/2
 function at(t){return [r*cos(t),r*sin(t),z]}
 function uv(t){return [u+(right-u)*cos(t),v+(top-v)*sin(t)]}
 const steps=name==='exchange'?28:12
 const p=[0,0,z]
 for(let j=0;j<steps;j++){
   const a=TAU*j/steps,b=TAU*(j+1)/steps
   g.face(p,at(a),at(b),p,M.chart,null,[[u,v],uv(a),uv(b),[u,v]])
 }
}
function rotary(g){
 const bone=colour(M.ivory,0xdfd2b6)
 g.lathe(O,Z,[[0,.069],[.002,.073],[.008,.073],[.011,.069],
    [.011,.064,brass],[.008,.063],[.007,0,bone]],bakelite,36)
 g.ring([0,0,.0082],Z,.065,.0027,.0043,bronze,43)
 const knots=[]
 for(let j=0;j<10;j++){
   const a=(j+2)*PI/6
   const x=.048*cos(a),y=.048*sin(a)
   knots.push(circle(.01081,16,x,y))
   g.place([x,y,0],()=>mark(g,'number'+((j+1)%10),.0114,.0079))
 }
 g.place([0,0,.013],()=>perforated(g,circle(.0621,56),[...knots,circle(.031,32)],.0036,ring,brass))
 for(let j=0;j<10;j++){
    const a=(j+2)*PI/6
    const x=.048*cos(a),y=.048*sin(a)
    g.ring([x,y,.01651],Z,.01162,.0009,.00086,brass,16)
 }
 g.ring([0,0,.0164],Z,.061,.0016,.0019,brass,54)
 g.ring([0,0,.0166],Z,.0335,.0026,.0011,bronze,38)
 g.lathe(O,Z,[[.0071,.027],[.017,.029],[.022,.027],[.022,.025],
    [.01936,.024],[.01936,0,bone]],brass,29)
 mark(g,'exchange',.02393,.02004)
 g.roll([0,0,.009],.192,()=>{
    tube(g,[[.068,-.015,-.001],[.068,-.013,.019],[.065,-.009,.022],
      [.053,-.004,.023],[.042,.008,.024]],.0031,M.steel,.004,7)
    g.rod([.068,-.015,0],[.068,-.015,.004],.0056,brass,8,true)
 })
 for(let j=0;j<3;j++){
    const a=(-4+j*21)*PI/180
    nut(g,[.049*cos(a),.049*sin(a),.0167],Z,.0025,brass)
 }
}
function receiver(g){
 const x=-.247,mid=.271
 // Two spindles on a cast cheek fixed separately to the masonry.
 g.bevel(x,mid,-.081,.12,.302,.036,.009,red,2)
 for(let t of both){
    g.bevel(x,mid+t*.12,-.056,.089,.031,.026,.006,bakelite)
    g.girder([x,mid+t*.12,-.058],[x,mid+t*.094,.04],.023,.017,bronze,X,.004)
    g.bevel(x,mid+t*.094,.046,.067,.011,.041,.004,bronze)
    for(let k of both){
       g.rod([x+k*.028,mid+t*.094,.039],[x+k*.031,mid+t*.094,.099],.0059,brass,8,true)
       nut(g,[x+k*.042,mid+.078*t,-.061],Z,.007,M.steel)
    }
 }
 // The crank in the Bakelite spine leaves room for the operator's
 // knuckles. Flared cups turn back toward the wall at each end.
 g.place([x,mid,0],()=>{
   const arm=[[-.145,.048,.021],[-.13,.069,.018],[-.106,.08,.02],
     [-.072,.088,.018],[0,.092,.016],[.072,.088,.018],
     [.106,.08,.02],[.13,.069,.018],[.145,.048,.021]]
   g.sweep(arm.map(([y,z])=>[0,y,z]),arm.map(p=>p[2]),bakelite,14,true)
   for(let t of both)g.pitch([0,t*.146,.039],-.274*t,()=>{
      const bell=t===1?.037:.041
      g.lathe(O,Z,[[-.048,0],[-.048,bell*.846],[-.044,bell],
        [-.037,bell],[-.034,bell*.981,bronze],[-.031,bell*.951,bronze],
        [-.023,bell*.931],[-.006,.032],[.008,.028],[.018,.025],
        [.024,.022],[.027,0]],bakelite,17)
      g.ring([0,0,-.042],Z,bell*.986,.0028,.0032,ring,21)
      g.ring([0,0,-.047],Z,bell*.671,.0027,.0035,black,16)
      for(let j=0;j<8;j++){
        const a=j*PI*.25
        g.rod([.017*sin(a),.017*cos(a),-.047],[.017*sin(a),.017*cos(a),-.051],.0027,black,6,true)
      }
   })
   for(let s of both)g.ring([0,s*.117,.075],Y,.0185,.0032,.013,ring,12)
 })
 g.rod([x,.115,.026],[x,.064,.037],.009,black,10,true,.0065)
 const path=[
  [x,.069,.036],[-.247,.044,.054],[-.253,.018,.084],[-.261,-.004,.133],
  [-.276,-.057,.149],[-.292,-.206,.141],[-.285,-.36,.132],
  [-.263,-.481,.124],[-.227,-.551,.116],[-.166,-.584,.111],[-.116,-.576,.112],
  [-.081,-.538,.115],[-.057,-.473,.118],[-.058,-.346,.128],[-.075,-.19,.144],
  [-.092,-.102,.149],[-.123,-.008,.141],[-.173,.039,.103],
  [-.182,.057,.069],[-.179,.078,-.021],[-.191,.103,-.069]
 ]
 tube(g,path,.0047,cord(.0047,0x503e2c),.051,8,5)
 g.bevel(-.199,.111,-.077,.049,.069,.047,.006,bakelite,2)
 g.lathe([-.192,.104,-.069],Z,[[.004,.013],[.017,.014],[.022,.008]],bronze,11)
}
const black=tone(bakelite,.721)
function wires(g){
 const ceramic=colour(M.ivory,0xd7c7a2)
 // The line bends around the sign, crosses the mortar and enters a
 // junction box beneath the joist. One dark lead and one linen.
 g.bevel(.496,.946,-.061,.167,.202,.081,.018,bakelite,2)
 g.bevel(.496,.946,-.014,.146,.182,.031,.012,red,2)
 for(let s of both){
    const x=.496+s*.044
    for(let u of both)nut(g,[x,.946+u*.064,.001],Z,.0068,M.bronze)
    const b=.419+.019*s
    const path=[[.323+s*.013,.211,-.076],[.354+s*.019,.295,-.068],[b,.543,-.068],[b,.756,-.064],[x,.864,-.061]]
    for(let h of [.295,.543,.756,1.36,1.846]){
       const p=h>1?.438+s*.018:h>.32?b:.354+s*.019
       g.lathe([p,h,-.099],Z,[[0,.018],[.013,.018],[.023,.011],[.03,.013],
          [.032,.016],[.039,.016],[.041,.010],[.042,.0]],ceramic,10)
    }
    tube(g,path,.0033,s>0?brown:black,.064,6,4)
    tube(g,[[x,1.022,-.059],[x,1.107,-.061],[.438+s*.018,1.177,-.066],
     [.438+s*.018,2.317+.016*s,-.066],[-.014*s,2.341+.016*s,-.079],[-.014*s,2.344+.016*s,-.147]],
     .0036,s>0?brown:black,.068,6,5)
 }
 g.bevel(.325,.176,-.074,.081,.112,.052,.011,bakelite,2)
 nut(g,[.327,.174,-.045],Z,.017,M.brass,true)
 g.rod([.297,.174,-.052],[.292,.174,-.034],.006,M.copper,7)
 tube(g,[[.29,.173,-.034],[.266,.067,-.033],[.219,.027,-.021],
    [.184,.051,-.032],[.173,.107,-.071],[.239,.144,-.084],[.32,.175,-.077]],.006,black,.041,9)
}
const brown=colour(M.cork,0x705036)
export function telephone(g){
 g.batch('watchOffice',()=>g.yaw([-11.217,1.518,23.796],-.5*PI,()=>{
   g.accuracy(3.17,()=>g.place([.0045,.2791,.02565],()=>rotary(g)))
   receiver(g)
   wires(g)
 }))
}
