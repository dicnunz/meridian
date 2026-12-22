// South elevation. The three fan grilles share one dressed lintel,
// drained by a copper weathering. A wired-glass canopy keeps the
// unloading lane dry. It hangs from the brickwork on four diagonal rods.
import {M,colour,tone} from './material.js'
import {PI,TAU,X,Y,Z,plus,norm,sub,pseudo} from './casting.js'
import {nut,tube} from './fittings.js'
import {length as L} from './bounds.js'
import {enamelPlate} from './surveyplates.js'
import {gauge} from './indicators.js'
const both=[-1,1]
const frame=colour(M.green,0x1d433c),rust=tone(M.bronze,.772)
const white=tone(M.keystone,1.128)
const gild=tone(M.brass,.821)
const copper=colour(M.verdigris,0x477263)
const red=colour(M.spall,0xa65540)
const black=colour(M.coal,0x262a28)
const stud=colour(M.iron,0x38464a)

function medallion(g){
 const y=12.513,r=1.514
 g.place([0,y,.314],()=>{
   g.rod([0,0,-.061],[0,0,.217],1.847,M.stone,64,true)
   g.ring([0,0,.134],Z,1.823,.113,.235,copper,72)
   g.ring([0,0,.229],Z,1.722,.115,.157,white,64)
   const count=36,step=TAU/count
   for(let j=0;j<count;j++){
      const key=!(j%9)
      const outer=key?2.196:2.068
      const out=key?.342:.206
      const brick=key?white:j%3===0?red:M.masonry
      const p=(k,depth,r)=>[Math.sin(k)*r,Math.cos(k)*r,depth]
      const a=step*(j-.486),b=step*(j+.486)
      for(let h of [a,b])g.face(p(h,0,1.865),p(h,0,outer),p(h,out,outer),p(h,out,1.865),brick)
      g.face(p(a,out,outer),p(a,0,outer),p(b,0,outer),p(b,out,outer),brick)
      g.face(p(a,out,1.865),p(b,out,1.865),p(b,out,outer),p(a,out,outer),brick)
   }
   gauge(g,0,0,.185,r,4,copper)
   for(let j=0;j<12;j++){
     const a=j*TAU/12
     nut(g,[1.591*Math.cos(a),1.591*Math.sin(a),.258],Z,.046,rust)
   }
 })
}

function masonry(g){
 const random=pseudo(63886)
 for(let f of both){
   const x=f*8.945
   g.bevel(x,.409,.394,.79,.837,.249,.018,M.stone,34)
   g.box(x,6.299,.404,.547,10.983,.192,M.masonry,34)
   for(let y of [.886,5.352,9.998,11.499]){
      g.bevel(x,y,.431,.747,.253,.26,.021,M.keystone)
      g.box(x,y+.145,.466,.78,.039,.291,white)
   }
   for(let y of [1.11,1.37,1.63])g.box(x,y,.507,.652,.209,.073,M.keystone)
   const p=u=>[u*f,11.119+.425*(10.8-u),.405]
   g.girder(p(3.623),p(10.673),.229,.24,white,Z)
   g.girder(plus(p(3.632),Y,-.211),plus(p(10.662),Y,-.211),.173,.116,red,Z)
   for(let k=0;k<19;k++){
     const a=p(3.861+k*.373)
     g.box(a[0],a[1]-.426,.412,.19,.275,.203,M.keystone)
   }
   for(let y of [6.572,9.903]){
      g.box(7.286*f,y,.359,2.553,.128,.109,M.keystone,12)
   }
 }
 // A stone plinth protects the lower courses from standing water.
 for(let [a,b] of [[-9.798,.955],[8.471,9.872]]){
   const x=.5*(a+b)
   g.box(x,.407,.35,b-a,.851,.122,M.stone,34)
   g.box(x,.859,.398,b-a,.083,.182,M.keystone,12)
 }
 for(let j=0;j<3;j++){
   const x=(j-1)*4.13
   for(let sign of both){
     const u=x+sign*1.832
     g.box(u,8.23,.348,.283,3.321,.101,M.spall,34)
     for(let i=0;i<7;i++)g.box(u,6.781+i*.474,.423,i%2?.393:.286,.173,.158,M.keystone,2)
   }
   for(let i=-6;i<=6;i++){
     const mat=i===0?white:tone(i%3===0?M.spall:M.masonry,.78+random()*.43)
     g.box(x+.274*i,10.108,.392,.27,.374+(i===0?.136:0),i==0?.397:.231,mat,2)
   }
   g.bevel(x,6.456,.429,3.939,.164,.338,.026,white,2)
 }
 for(let h of [9.929,10.343]){
    g.box(0,h,.437,12.114,.102,.291,M.keystone,2)
    g.box(0,h+.061,.474,12.171,.032,.36,copper,2)
 }
 g.box(0,6.292,.364,11.901,.132,.116,M.keystone,2)
 for(let x of [-3.576,3.576]){
    g.box(x,15.038,.388,.211,1.624,.212,red,2)
    g.box(x,14.389,.431,.343,.241,.323,white,2)
 }
 for(let sign of both)g.girder([sign*3.571,15.713,.398],[.032*sign,16.375,.398],.166,.147,white,Z)
 g.bevel(0,16.34,.454,.264,.262,.257,.017,M.keystone,2)
 // Brass bearings for the original iron feeder cable.
 for(let x of [-8.137,-7.372,-6.607]){
    g.box(x,8.513,.338,.402,.713,.158,M.iron,2)
    g.rod([x,8.513,.393],[x,8.513,.813],.091,black,12,true)
    for(let k=0;k<4;k++){
      const z=.465+k*.082
      g.lathe([x,8.513,z],Z,[[0,.083],[.011,.172],[.045,.172],[.067,.091]],M.ivory,11)
    }
 }
 // A glazed civic panel and stone hood beside the goods entrance.
 const x=-7.156
 g.bevel(x,2.697,.379,2.83,2.83,.171,.031,M.stone,2)
 g.bevel(x,2.697,.471,2.65,2.65,.061,.013,M.bronze,2)
 enamelPlate(g,[x,2.697,.502],'shore',2.57,.032,black)
 g.bevel(x,4.158,.466,3.093,.173,.326,.019,white,2)
 g.box(x,4.279,.448,3.19,.069,.392,copper,2)
 for(let a of [-1,1])g.box(x+1.273*a,1.196,.382,.229,.214,.214,M.keystone,2)
 medallion(g)
}
function brace(g,x){
 const point=[x,6.96,.651],tip=[x,4.861,3.162]
 g.box(x,6.992,.52,.179,.597,.269,black)
 for(let k of both)nut(g,[x,6.992+k*.212,.646],Z,.034,rust)
 const axis=norm(sub(tip,point))
 g.rod(point,tip,.03,M.zinc,10,true)
 g.rod(plus(point,axis,.098),plus(point,axis,.256),.053,copper,9,true)
 g.rod(plus(point,axis,2.294),plus(point,axis,2.676),.052,rust,9,true)
 for(let p of [point,tip]){
    g.rod(plus(p,X,-.078),plus(p,X,.078),.091,black,12,true)
    for(let side of both)nut(g,plus(p,X,side*.074),[side,0,0],.049,M.bronze)
 }
}
function canopy(g){
 g.place([4.73,0,0],()=>{
   for(let side of both){
     brace(g,side*3.513)
     const x=3.514*side
     g.box(x,4.881,1.86,.156,.138,2.967,frame)
     g.box(x,4.795,1.86,.192,.04,2.967,black)
     g.box(x,4.226,.493,.136,1.233,.263,frame,2)
     g.girder([x,3.704,.527],[x,4.823,1.91],.098,.107,frame,X)
     const p=t=>[x,4.687-.59*Math.cos(t),.777+.59*Math.sin(t)]
     const sweep=[]
     for(let i=0;i<=20;i++)sweep.push(p(PI*.5*i/20))
     g.sweep(sweep,.032,M.bronze,8)
     for(let h of [3.716,4.534]){
       g.box(x,h,.53,.213,.207,.256,M.iron)
       for(let k of both)nut(g,[x+k*.073,h,.656],Z,.028,rust)
     }
   }
   const width=7.697,dx=width/12
   // Fall to a gutter with a rolled bead and an elbow at the east end.
   const back=.336,front=3.274
   for(let i=0;i<=12;i++){
      const x=(i-6)*dx
      g.girder([x,5.102,back],[x,4.93,front],.064,.078,frame,X)
      if(i<12)g.batch('leaded',()=>{
         g.face([x,5.112,back],[x,4.94,front],[x+dx,4.94,front],[x+dx,5.112,back],
          colour(M.glass,i%4===1?0xc1c8af:0xa2b8a9))
      })
   }
   for(let p of [1.439,2.34])g.box(0,4.903+(front-p)*.059,p,width,.074,.044,frame)
   g.box(0,4.854,front,width+.303,.167,.155,frame)
   g.box(0,4.878,front+.087,width+.377,.034,.03,gild)
   g.box(0,4.972,front+.041,width+.317,.071,.203,copper)
   g.rod([-4.017,5.021,front+.129],[4.017,5.021,front+.129],.022,copper,8,true)
   tube(g,[[3.953,5.013,front],[3.953,4.716,front],[4.028,4.705,.819],[4.321,4.429,.63],[4.321,.254,.63],[4.321,.124,.711]],
     .061,copper,.168,11)
   for(let h of [.307,1.833,3.32])g.rod([4.321,h,.63],[4.321,h+.074,.63],.083,M.bronze,10,true)
 })
}
export function civic(g){
 g.batch('dressing',{sampling:.721},()=>g.place([0,0,L],()=>masonry(g)))
 g.batch('porte',{sampling:.698},()=>g.place([0,0,L],()=>canopy(g)))
}
