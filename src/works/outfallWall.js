// Masonry, cast tie plates and the water table of the lake elevation.
// +Z faces the operating hall. All heights from the working floor.
import {M,colour,tone} from './material.js'
import {Y,Z,plus,pseudo,PI,TAU} from './casting.js'
import {tube,nut} from './fittings.js'
import {length as L} from './bounds.js'
import {harborLetters} from './castType.js'
import {front} from './portico.js'

const sides=[-1,1],facing=[0,0,-1]
const claret=colour(M.spall,0x873e2d)
const burnt=colour(M.masonry,0x743123)
const flint=tone(M.stone,.737)
const cream=colour(M.keystone,0xbfb59c)
const salt=tone(M.keystone,.934)
const tin=colour(M.zinc,0x627677)
const green=colour(M.verdigris,0x316258)
const cuivre=colour(M.copper,0x914e2b)
const brass=colour(M.brass,0xab7d4a)
const bronze=tone(M.bronze,.797)
const frame=tone(M.green,.741)
const greenware=colour(M.enamel,0x215558)
const shade=tone(M.iron,.629)
const {sin,cos}=Math

function frieze(g,a,b,side,rng){
 const x=(a+b)*.5,len=b-a
 const mask=(side>0?2:1)
 // The lower courses are battered and stepped. The projecting stone
 // cap runs under the raised ceramic string course.
 g.box(x,.433,side*.346,len-.017,.883,.117,flint,32|mask)
 g.box(x,.117,side*.398,len+.019,.241,.187,salt,32|mask)
 for(let row=0;row<2;row++){
   const n=Math.round(len/(.877+.069*row))
   for(let i=0;i<n;i++){
      const u=a+len*(i+.5)/n,h=.407+.314*row
      g.box(u,h,side*(.414+.0037*rng()),len/n-.008,.307,.062,
        tone(row===0?flint:salt,.827+.244*rng()),mask)
   }
 }
 g.box(x,.887,side*.404,len+.011,.122,.227,salt,mask)
 g.box(x,.959,side*.421,len+.024,.036,.199,side>0?greenware:green,mask)
 if(side<0)return

 // A twin wave in porcelain and copper. Small differences at the
 // joints throw a travelling highlight as the camera moves.
 const count=Math.round(len/.391)
 g.box(x,1.054,.349,len-.011,.208,.116,frame,2)
 g.box(x,1.163,.402,len+.023,.059,.171,greenware,2)
 g.box(x,1.197,.409,len+.041,.021,.137,brass,2)
 for(let j=0;j<count;j++){
   const step=len/count,u=a+step*(j+.5),d=.428+.0038*rng()
   g.box(u,1.056,d-.017,step-.005,.155,.034,tone(greenware,.731+.349*rng()),2)
   for(const dir of sides){
     const p=(k,h)=>{
        const t=k/9
        return [u+(t-.5)*(step-.008),1.055+dir*.043*cos(PI*t)+h,d+(dir>0?.0027:.0049)]
     }
     for(let k=0;k<9;k++){
       g.face(p(k,-.0064),p(k+1,-.0064),p(k+1,.0064),p(k,.0064),dir>0?brass:cream)
     }
   }
   if(!(j%3))g.rod([u,1.055,d],[u,1.055,d+.012],.023,brass,9,true)
 }
}

function tieStar(g,x,h,s){
 // Six-point tension anchor and the square nut that takes the load.
 const axis=[0,0,s],origin=[x,h,s*.374]
 g.place(origin,()=>{
   g.rod([0,0,-s*.079],[0,0,s*.048],.103,shade,12,true)
   g.ring([0,0,-s*.025],axis,.192,.024,.087,shade,24)
   for(let i=0;i<6;i++){
     const a=PI*(i+.5)/3,u=cos(a),v=sin(a)
     const x=.296*u,y=.296*v
     const a1=[x,y,-s*.026],a2=[.024*u,.024*v,s*.015]
     g.girder(a1,a2,.084,.045,shade,Z)
     g.rod(plus(a1,Z,-s*.017),plus(a1,Z,s*.048),.043,shade,8,true)
   }
   g.box(0,0,s*.077,.124,.124,.078,bronze)
   g.rod([0,0,.107*s],[0,0,.146*s],.043,tin,9,true)
 })
}

function eaves(g,s){
 // Short returns under the cornice follow the actual roof slope.
 const p=u=>[s*u,11.012+.425*(10.8-u),-.407]
 g.girder(p(3.572),p(10.351),.218,.18,cream,Z)
 g.girder(plus(p(3.556),Y,-.149),plus(p(10.42),Y,-.149),.259,.082,claret,Z)
 for(let k=0;k<20;k++){
    const x=3.753+.333*k
    const pt=plus(p(x),Y,-.256)
    g.box(...pt,.164,.212,.225,k%4?burnt:salt,1)
 }
 for(let x of [8.599,4.899]){
   const start=x<6?4.812:1.557
   const stop=p(x)[1]-.316
   const h=stop-start
   g.box(x*s,(stop+start)*.5,-.337,.374,h,.128,claret,1)
   for(let y of [start,stop]){
     g.bevel(x*s,y,-.372,.519,.167,.218,.014,salt,1)
     g.box(x*s,y+.108,-.403,.531,.067,.242,cream,1)
   }
   for(let t of sides)g.box((x+.137*t)*s,(stop+start)*.5,-.395,.055,h-.213,.048,burnt,49)
 }
 for(let h of [5.191,10.671]){
    const u=6.749*s
    g.box(u,h,-.353,3.506,.107,.143,flint,13)
    g.box(u,h+.057,-.368,3.514,.042,.176,salt,13)
    g.box(u,h+.096,-.366,3.516,.039,.186,green,13)
 }
 for(let j=0;j<13;j++){
   const x=s*(5.397+j*.224)
   g.box(x,10.421,-.338,.174,.366,.143,j%2?claret:salt,1)
 }
 for(let dir of sides)for(let h of [5.853,9.859])tieStar(g,s*(6.768+dir*1.293),h,-1)
}

function leader(g,s){
 // Half round beaten copper rainhead and swan neck. A removable
 // cleaning shoe empties into a grated catchpit.
 const x=8.6*s,z=-.553
 const bend=[x,11.248,z]
 const neck=[s*8.773,11.651,-.817]
 tube(g,[[x,.184,z-.263],[x,.184,z],bend,neck,[s*8.773,11.951,-.817]],.081,green,.131,14)
 g.lathe(bend,Y,[[-.711,.073],[-.687,.114],[-.624,.114],[-.609,.102],[-.599,.092],
    [-.528,.093],[-.303,.197],[-.227,.198],[-.214,.218,cuivre],
    [-.184,.219,cuivre],[-.173,.174],[-.299,.174],[-.541,.076]],green,21)
 g.box(x,10.803,-.465,.394,.463,.159,green,1)
 for(const y of [.528,1.238,2.658,4.373,6.081,7.981,9.902,11.202]){
   g.ring([x,y,z],Y,.087,.026,.073,cuivre,16)
   g.box(x,y,z+.071,.293,.051,.19,shade)
   for(const t of sides)nut(g,[x+.117*t,y,z-.024],facing,.019,bronze)
 }
 g.ring([x,.184,z-.259],Z,.082,.021,.05,bronze,13)
 g.rod([x,.184,z-.257],[x,.184,z-.264],.077,M.soot,14,true)
 g.box(x,.003,-.891,.427,.031,.383,shade,32)
 for(let i=-5;i<=5;i++)g.box(x+i*.037,.026,-.891,.02,.017,.332,tin,32)
}

function header(g){
 // The projecting doorway is lap-jointed into a row of rusticated
 // quoins. A dropped key above the transom hides the splice in the cap.
 const rng=pseudo(9671)
 for(const face of sides)for(const s of sides){
   const u=front+2.143*s
   const mat=face>0?frame:salt
   const dz=face>0?.679:-.481
   // Reveal strips, a separate rusticated block at the foot of each
   // jamb and a half-round cast fillet on the inside.
   for(let j=0;j<6;j++){
     const w=j%2?.45:.516
     g.box(u+.083*s,1.048+j*.402,face*(.377+.017*rng()),
       w,.39,.161,tone(salt,.847+.174*rng()),face>0?2:1)
   }
   g.bevel(u+.01*s,.429,face*.526,.493,.861,.312,.026,flint,32)
   g.box(u,.213,face*.517,.518,.391,.347,flint,32)
   g.bevel(u,.879,face*.526,.496,.117,.346,.012,salt)
   g.bevel(u,3.278,face*.513,.502,.137,.371,.015,cream)
   g.box(u,3.196,face*.528,.443,.05,.315,mat)
   if(face>0){
     for(let j of sides){
       const x=u+.087*j
       g.rod([x,.931,dz-.004],[x,3.194,dz-.004],.038,tone(M.bridge,.726),10)
       for(let h of [.958,3.171,2.682])g.ring([x,h,dz-.004],Y,.04,.013,.027,brass,10)
     }
   }
   for(let i=0;i<7;i++){
     const x=front+s*(.51+i*.275)
     g.box(x,3.489,face*.561,.266,.277,.127,tone(salt,.711+rng()*.313),face>0?2:1)
   }
 }
 for(const face of sides){
    g.box(front,3.657,face*.501,4.81,.129,.317,salt)
    g.bevel(front,3.741,face*.526,4.894,.089,.371,.01,cream)
    g.box(front,3.802,face*.512,4.882,.041,.412,face>0?frame:green)
 }
 g.bevel(front,3.524,-.597,.635,.392,.204,.019,flint)
 g.rod([front,3.516,-.682],[front,3.516,-.744],.164,bronze,26,true)
 g.ring([front,3.516,-.738],Z,.157,.022,.041,brass,26)
 // A small ventilator grille on the key block.
 for(let k=-3;k<=3;k++){
   const x=.034*k
   g.box(front+x,3.516,-.744,.019,2*Math.sqrt(.128**2-x*x),.014,frame)
 }
 g.box(front,3.524,.628,.826,.321,.123,shade)
 for(const s of sides){
   g.rod([front+s*.387,3.536,.626],[front+s*.387,3.536,.721],.03,bronze,10,true)
   g.box(front+s*.378,3.509,.681,.048,.221,.049,frame)
 }
}

function crest(g){
 const h=14.373
 // At the monitor the masonry is thinner by 74.5 millimetres.
 const a=[0,h+1.753,-.364]
 g.bevel(0,h+.011,-.332,7.489,.193,.277,.023,salt,1)
 g.box(0,h+.126,-.372,7.551,.088,.308,green,1)
 for(const s of sides){
   g.girder(a,[s*3.676,h+1.128,-.364],.286+.005*s,.217,cream,Z)
   g.girder([s*.037,h+1.613,-.36],[s*3.673,h+.958,-.36],.218+.006*s,.089,claret,Z)
   g.box(s*3.467,h+.481,-.289,.271,1.999,.186,claret,1)
   for(let i=0;i<6;i++){
     const x=s*(.979+.371*i)
     g.box(x,h+.606,-.257,.164,.593,.138,i%2?salt:burnt,1)
   }
 }
 // Radial cast iron finisher with a copper centre and raised rosette.
 const pt=[0,h+.807,-.278]
 g.rod(plus(pt,Z,.111),plus(pt,Z,-.084),.777,salt,40,true)
 g.rod(pt,plus(pt,Z,-.135),.664,frame,40,true)
 g.ring(plus(pt,Z,-.128),Z,.676,.056,.091,green,42)
 g.ring(plus(pt,Z,-.139),Z,.593,.033,.102,bronze,38)
 for(let i=0;i<16;i++){
   const a=TAU*i/16
   const p=r=>[r*cos(a),pt[1]+r*sin(a),-.423]
   g.girder(p(.103),p(i%2?.41:.567),.054,.049,brass,Z)
 }
 g.rod(plus(pt,Z,-.128),plus(pt,Z,-.186),.224,cuivre,19,true)
 nut(g,plus(pt,Z,-.184),facing,.13,brass)
}

function interior(g,s){
 // Banding under the fan and the tie plates inside the gable.
 const x=6.754*s
 for(const a of [-1,1]){
   tieStar(g,x+a*1.357,5.263,1)
   tieStar(g,x+a*1.311,10.774,1)
 }
 for(let y of [4.88,10.338]){
   g.box(x,y,.343,3.951,.149,.112,claret,2)
   g.box(x,y+.077,.379,4.034,.046,.141,salt,2)
 }
 for(let y of [6.356,9.999]){
   g.box(x,y,.357,1.139,.117,.132,flint,2)
   g.box(x,y-.071,.392,1.284,.033,.202,bronze,2)
 }
 for(let i=-4;i<=4;i++){
   const x0=x+.127*i
   g.box(x0,6.179,.341,.102,.14,.12,i%2?claret:flint,2)
 }
 // Surface wiring reaches both switch housings by way of the lintel.
 const a=s*8.735
 tube(g,[[a,10.661,.401],[a,8.22,.412],[a,4.224,.427],
  [a-s*.627,4.224,.427],[a-s*.627,1.637,.427]],.024,shade,.147,8)
 for(let h of [5.034,7.053,8.271,9.441]){
   g.rod([a,h,.321],[a,h,.461],.049,flint,8,true)
   g.ring([a,h,.419],Y,.033,.015,.067,bronze,8)
 }
 g.bevel(a-s*.627,1.466,.423,.361,.444,.188,.021,frame)
 g.bevel(a-s*.627,1.471,.512,.319,.394,.054,.008,tin)
 g.box(a-s*.627,1.474,.547,.225,.221,.033,shade)
 for(const t of sides){
   g.rod([a-s*.627+t*.051,1.477,.561],[a-s*.627+t*.051,1.477,.601],
      .036,t>0?M.green:M.flywheel,10,true)
 }
}
export function crestWall(g){
 const random=pseudo(7224)
 g.batch('northWall',{sampling:.689},()=>{
    g.place([0,0,-L],()=>{
      for(const s of sides){
        eaves(g,s)
        leader(g,s)
        frieze(g,-9.421,2.361,s,random)
        frieze(g,7.091,9.388,s,random)
        interior(g,s)
      }
      harborLetters(g)
      header(g)
      crest(g)
    })
 })
}
