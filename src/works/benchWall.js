// The west shop. Measurements below are taken from the inside face
// of the plaster, along the bench towards the quay. The open doors,
// sill heads and clear through aisle remain on the existing drawing.
import {trouble} from './addresses.js'
import {PI,TAU,X,Y,Z,O,plus,pseudo} from './casting.js'
import {tube,nut} from './fittings.js'
import {labelUV} from './folio.js'
import {stamp,plateUV} from './legend.js'
import {M,colour,tone} from './material.js'
import {annex} from './walkways.js'

const {sin,cos}=Math
const oak=colour(M.teak,0x785037),birch=colour(M.teak,0xb88352)
const edge=colour(M.green,0x3a5248),red=colour(M.enamel,0x902e21)
const yellow=colour(M.enamel,0xd09036),tape=colour(M.paper,0xc19154)
const slate=colour(M.iron,0x373939),rubber=colour(M.rubber,0x302623)
const ivory=colour(M.ivory,0xe5d1ab),card=colour(M.letterpress,0xf6ebda)
const nearBlack=colour(M.tar,0x171a18)
const wall=annex.west+.219
const pair=[-1,1]
export const swingLight=[trouble.x,trouble.y,trouble.z]
// Glass shade suspended from a steel arm. The flex reaches the
// switch on the wall, bows under the arm and wraps over its end.
function cage(g){
 g.place([-trouble.z,0,0],()=>{
    g.bevel(0,2.937,.036,.146,.543,.086,.014,slate,2)
    for(let dy of [2.721,3.123])for(let dx of [-.047,.047])
        nut(g,[dx,dy,.084],Z,.014,M.steel)
    g.rod([0,2.967,.073],[0,2.967,1.478],.026,M.iron,12,true)
    g.rod([0,2.742,.059],[0,2.955,.821],.013,M.iron,8)
    for(let k of [.121,.835,1.353,1.445]){
       g.ring([0,2.967,k],Z,.028,.018,.042,k>1.4?M.brass:slate,11)
    }
    tube(g,[[.069,3.385,.083],[.069,2.979,.085],[.069,2.944,.208]],.013,rubber,.032,8,5)
    const path=[]
    for(let i=0;i<=25;i++){
       const t=i/25
       path.push([.069-.085*t,2.944-.302*4*t*(1-t),.208+1.147*t])
    }
    for(let i=0;i<=19;i++){
       let t=(.31+i/16)*TAU
       path.push([.037*cos(t),2.967+.037*sin(t),1.356+.05*i/19])
    }
    path.push([.009,2.807,1.397],[0,2.635,1.397],[0,2.525,1.397])
    g.sweep(path,.009,rubber,7)
    g.place([0,trouble.y,trouble.x-wall],()=>{
       g.lathe(O,Y,[[-.095,0],[-.087,.036],[-.052,.067],[.007,.077],[.042,.063],[.099,.029]],
         M.globe,23)
       g.lathe(O,Y,[[.083,0],[.083,.045],[.111,.048],[.138,.046,M.brass],
         [.151,.043],[.194,.042],[.199,.031],[.267,.024],[.281,.012],[.281,0]],rubber,17)
       for(let i=0;i<6;i++)g.ring([0,.197+.012*i,0],Y,.028,.007,.006,slate,13)
       // Lined reflector with a rolled lip. The two sheets meet at
       // the turned rim, leaving a pale underside in the reflection.
       g.lathe(O,Y,[[.084,.039],[.062,.096],[.016,.168],[.009,.174,M.brass],
         [.004,.169,ivory],[.016,.153,ivory],[.066,.072,ivory],[.079,.042,ivory]],edge,31)
       g.ring([0,.029,0],Y,.144,.005,.008,slate,31)
       for(let j=0;j<8;j++){
         const c=cos(TAU*j/8),s=sin(TAU*j/8)
         const p=(r,y)=>[c*r,y,s*r]
         tube(g,[p(.105,.038),p(.104,-.087),p(.057,-.136),p(.009,-.136)],.0042,slate,.029,6,4)
       }
       g.ring([0,-.059,0],Y,.103,.005,.006,slate,24)
       g.ring([0,-.135,0],Y,.046,.005,.006,M.bronze,18)
    })
 })
}

function supply(g){
 // The original workshop feed follows the cornice, then drops in
 // threaded lengths at the main door, bench and pattern trolley.
 for(let i=0;i<3;i++){
   const y=3.494+i*.071,c=[M.copper,slate,edge][i]
   const start=1.432-.059*i,end=20.013+.061*i
   tube(g,[[start,1.332+i*.198,.192],[start,y,.192],[end,y,.192],[end,.91,.192]],.018,c,.118,9,5)
   for(let j=0;j<6;j++){
      const p=[1.94+3.418*j+i*.122,y,.192]
      g.rod(plus(p,X,-.037),plus(p,X,.037),.024,tone(c,1.24),11)
   }
 }
 for(let t of [1.628,3.119,5.15,7.214,9.448,11.968,13.344,16.331,19.011]){
    g.bevel(t,3.568,.22,.042,.268,.012,.004,M.zinc,2)
    for(let i of [-1,1]){
       g.rod([t,3.564+i*.111,.0],[t,3.564+i*.111,.214],.013,M.bronze,8)
       nut(g,[t,3.564+i*.111,.225],Z,.014,M.iron)
    }
 }
 for(let [x,y,minY] of [[1.421,3.527,1.149],[7.297,3.534,1.181],[13.015,3.534,2.067],[18.699,3.538,1.092]]){
    g.rod([x,y,.094],[x,minY,.092],.016,slate,10)
    g.bevel(x,y,.099,.151,.172,.189,.026,slate)
    g.bevel(x,y,.206,.163,.168,.019,.005,M.zinc)
    for(let s of pair)nut(g,[x+.051*s,y+s*.047,.217],Z,.012,M.brass)
    g.box(x,minY,.057,.146,.226,.109,slate)
    g.bevel(x,minY,.119,.162,.227,.026,.007,M.ivory)
    g.lathe([x,minY,.129],Z,[[0,.057],[.018,.056],[.049,.029],[.051,0]],nearBlack,15)
    g.roll([x,minY,.186],.42,()=>g.bevel(0,0,0,.022,.082,.027,.005,ivory))
    for(let i of [.196,.412,.666,.849]){
       const b=minY+(y-minY)*i
       g.box(x,b,.113,.084,.021,.014,M.zinc)
       for(let s of pair)g.rod([x+.032*s,b,-.028],[x+.032*s,b,.129],.007,M.iron,6,true)
    }
 }
 // Exit-side switch leads do not pass through the open doorway.
 g.box(1.417,1.482,.152,.24,.428,.171,slate)
 g.bevel(1.417,1.482,.249,.255,.432,.025,.009,edge)
 g.bevel(1.417,1.516,.267,.201,.184,.012,.003,ivory)
 stamp(g,[1.417,1.516,.274],[.181,0,0],[0,.171,0],'danger')
 for(let s of pair)nut(g,[1.417+s*.089,1.294,.263],Z,.014,M.brass)
}

// Thin stock curls away from the wall below the tacks. Interleave two
// generations of pinned chits with a few older corners under them.
function notice(g,key,w,h,rng,fastened=true){
 const n=6
 const paper=labelUV(key)
 const colour=tone(card,.884+rng()*.176)
 const a=rng()*.017,b=rng()*.028
 function p(u,v){
   return [w*(u-.5),h*(.5-v),.0012+a*v*v+b*v*v*v*u*u]
 }
 const uv=(u,v)=>[paper[0][0]+u*(paper[1][0]-paper[0][0]),paper[2][1]+v*(paper[0][1]-paper[2][1])]
 for(let j=0;j<n;j++){
    const t=j/n,s=(j+1)/n
    g.face(p(0,s),p(1,s),p(1,t),p(0,t),colour,null,[uv(0,s),uv(1,s),uv(1,t),uv(0,t)])
 }
 for(let i of pair){
   const x=w*.411*i,y=h*.397
   if(!fastened)g.roll([x,y,.006],rng()-.5,()=>g.box(0,0,0,.063,.017,.001,tape))
   else g.lathe([x,y,.001],Z,[[0,.005],[.006,.006],[.009,.009],[.012,.007],[.013,0]],rng()>.49?red:M.steel,9)
 }
}
function board(g){
 const random=pseudo(33975)
 g.place([12.419,1.826,.071],()=>{
   g.bevel(0,0,-.039,.784,1.141,.093,.018,oak)
   g.box(0,0,.009,.726,1.094,.017,M.cork,2)
   for(let s of pair){
     g.bevel(.378*s,0,.011,.038,1.123,.044,.004,birch)
     g.bevel(0,.551*s,.011,.724,.037,.044,.004,birch)
     nut(g,[.378*s,.521,.034],Z,.008,M.zinc)
   }
   g.roll([.152,.121,.021],-.083,()=>notice(g,'permit',.341,.19,random))
   g.roll([-.156,.227,.022],.029,()=>notice(g,'paper',.319,.449,random))
   g.roll([.13,-.112,.023],.062,()=>notice(g,'notes',.302,.178,random))
   g.roll([-.198,-.152,.028],-.101,()=>notice(g,'picture',.22,.136,random))
   g.bevel(0,-.521,.057,.759,.023,.133,.004,oak)
   for(let i=0;i<5;i++){
      const x=(i-2)*.139,y=-.297
      g.box(x,y,.039,.118,.076,.017,ivory)
      stamp(g,[x,y,.048],[.057,0,0],[0,.057,0],'stock'+i)
      g.rod([x,y-.071,.009],[x,y-.046,.117],.006,slate,8,true)
      if(i===3)continue
      g.ring([x,y-.082,.091],Z,.015,.006,.01,M.steel,12)
      const mat=i===1?red:i===4?yellow:edge
      g.roll([x,y-.126,.091],random()*.082,()=>{
         g.bevel(0,0,0,.061,.069,.011,.004,mat)
         g.plane([0,0,.006],[.046,0,0],[0,.046,0],M.chart,
             // The numbered rounds are enamel key seals.
             plateUV('number'+(i+1)))
      })
   }
 })
}

// Variegated spider plant from the warm sill. Pointed leaves curve
// down in daylight. The longest runner carries a second young plant.
function spider(g,x,radius,seed,glaze){
 const rng=pseudo(seed)
 g.place([x,1.2545,.033],()=>{
    const r=radius,h=1.77*r
    g.lathe(O,Y,[[0,0],[.002,r*.969],[.022,r],[.026,r*.984,M.ivory],[.026,r*.69],
      [.033,r*.72],[h*.778,r*.921],[h*.794,r],[h*.966,r*1.025],[h,r],[h,r*.901,ivory],
      [h*.944,r*.884],[h*.832,r*.872],[h*.841,0,M.potting]],glaze,19)
    g.ring([0,h*.743,0],Y,r*.922,.005,.007,ivory,19)
    const leaf=[0x696c26,0x879333,0x366037,0x4f7237,0x6f872a]
    const root=[0,h*.85,.0]
    function plant(o,k,size){
      for(let j=0;j<k;j++){
        const a=j*2.39996+rng()*.309
        const reach=.11+.89*(j+.5)/k
        const w=size*(.026+rng()*.026)
        const height=size*(.84-rng()*.246)
        const curving=1.234*reach*(.734+.446*rng())
        const mat=colour(M.bract,leaf[Math.floor(leaf.length*rng())])
        const wax=tone(mat,.836+1.02*rng())
        const bias=.837*(rng()-.5)
        const n=k<16?7:12
        const p=(t,s)=>{
           const b=a+bias*t
           const width=w*(.372+.874*sin(PI*t))*(1-t**3)
           const y=height*(t+.278*sin(PI*t))-size*curving*t*t
           const d=size*reach*(.062+.716*t*(1+.198*sin(t*PI)))
           const x=o[0]+d*cos(b)+s*width*sin(b)
           const z=o[2]+d*sin(b)-s*width*cos(b)
           return [x,o[1]+y+Math.abs(s)*width*(.396+.346*cos(3.*t+b)),z]
        }
        for(let i=0;i<n;i++){
          const u=i/n,v=(i+1)/n
          const hem=i===n-1&&j%7===0
          for(let s of pair){
            const l=s<0?0:.5,b=l+.5
            const L=s<0?s:0,R=s<0?0:s
            const tint=hem?colour(M.bract,0x93522b):s<0?mat:wax
            g.face(p(u,L),p(u,R),p(v,R),p(v,L),tint,null,
              [[l,u],[b,u],[b,v],[l,v]])
          }
        }
      }
    }
    plant(root,31,3.068*r)
    if(r>.089){
       const path=[]
       for(let j=0;j<18;j++){
         const t=j/17
         path.push([-.274*t-.083*sin(PI*t),root[1]+.369*t-.933*t*t,.048+.307*t+.056*sin(PI*t)])
       }
       g.sweep(path,.003,colour(M.cork,0x899846),6)
       plant(path.at(-1),12,.149)
    }
 })
}
function grease(g,x,y,z,r,h,mat,tag,angle=0){
  g.yaw([x,y,z],angle,()=>{
    g.lathe(O,Y,[[0,r*.96],[.006,r,M.steel],[.012,r*.966],[h*.17,r*.965],
      [h*.185,r*.965,ivory],[h*.203,r*.967,ivory],[h*.216,r*.974],
      [h*.813,r*.974],[h*.831,r*.972,ivory],[h*.849,r*.975,ivory],
      [h-.012,r*.98],[h-.01,r,M.steel],[h,r,M.zinc],[h,0,M.iron]],mat,18)
    g.ring([0,h+.001,0],Y,r*.862,.004,.004,M.steel,18)
    // Offset filler plug, knurled shoulder and snapped wire handle.
    g.lathe([r*.437,h,0],Y,[[0,r*.281],[.013,r*.268],[.017,r*.274],[.02,0]],slate,11)
    if(tag){
      const d=r*.689
      g.box(0,h*.51,.968*r,d,.91*d,.009,M.paper)
      stamp(g,[0,h*.51,.978*r+.0047],[.89*d,0,0],[0,.88*d,0],tag)
    }
  })
}
function smalls(g){
 const r=pseudo(6776915)
 // A set of graduated drills backed against the bench fence.
 const drills=(x,z,width)=>{
    g.yaw([x,.867,z],-.051,()=>{
      g.bevel(0,.036,0,width,.072,.096,.008,oak)
      g.box(0,.046,.049,width*.982,.02,.003,M.brass)
      for(let k=0;k<13;k++){
         const x=width*(k-6)/14,radius=.0029+.00063*k,h=.141+.00936*k
         g.ring([x,.072,0],Y,radius,.0016,.002,M.iron,9)
         if(k===6||k===11||k===3)continue
         g.rod([x,.071,0],[x,h,0],radius,M.zinc,9)
         g.rod([x,h,0],[x,h+.007,0],radius,M.steel,8,false,0)
         if(k<7)continue
         const path=[]
         for(let i=0;i<26;i++)path.push([x+.844*radius*sin(i*.971),h-.108+.0042*i,.844*radius*cos(i*.971)])
         g.sweep(path,.002,M.steel,4)
      }
    })
 }
 drills(8.493,.443,.341)
 // The unused half of the lower rack holds rolled drawings and
 // lengths of brass stock. Front ends stop just short of the frame.
 g.box(7.715,.209,.804,1.37,.03,.739,oak)
 for(let x of [7.141,8.264]){
   g.box(x,.183,.833,.048,.022,.745,slate)
   for(let s of pair){
     g.box(x,.163,.839+s*.365,.043,.043,.087,slate)
     nut(g,[x,.19,.846+s*.403],Y,.012,M.steel)
   }
 }
 for(let k=0;k<6;k++){
    const l=.376+r()*.233,h=.025+.029*r()
    const p=[7.176+k*.136,.225+h,.632+r()*.113]
    const metal=k%3===2
    g.lathe(p,Z,[[0,h],[l,h],[l+.001,h-.004,metal?M.brass:ivory],
      [l-.191,h-.004,metal?M.bronze:M.cork],[l-.194,0,nearBlack]],metal?M.copper:M.paper,14)
    if(!metal&&k%2)g.ring(plus(p,Z,l*.63),Z,h,.002,.022,tape,14)
 }
 const key=[red,edge,ivory]
 for(let j=0;j<5;j++){
    const rad=.066+.021*r()
    grease(g,7.196+j*.181,.224,.541,rad,.224+.093*r(),key[j%3],j%2?'oil':null,(r()-.5)*.39)
 }
 // Old sample jars, a stirring brush and dried enamel on a rag.
 grease(g,6.332,1.255,.039,.069,.216,red,'oil',.207)
 grease(g,6.104,1.255,.023,.049,.127,ivory,'stock2',-.411)
 grease(g,9.152,1.255,-.014,.074,.197,edge,'stock1',.016)
 grease(g,10.04,1.255,-.019,.066,.211,yellow,'stock3',-.612)
 grease(g,10.259,1.255,.044,.047,.139,red,null)
 g.place([9.841,.867,.932],()=>{
   const paint=colour(M.ivory,0xcee2d1)
   g.lathe(O,Y,[[0,.039],[.121,.048],[.124,.039,edge],[.038,.032],[.019,0]],paint,15)
   const handle=Array.from({length:11},(_,k)=>[.043+.031*sin(PI*k/10),.069+.032*cos(PI*k/10),0])
   g.sweep(handle,.005,paint,6)
   for(let i=0;i<6;i++){
      const x=.094*(r()-.5),z=.096*(r()-.5)
      const end=[2.14*x,.204+r()*.106,z*1.92]
      g.rod([-.38*x,.034,-.139*z],end,.0065,i%2?yellow:oak,6)
      g.lathe(end,Y,[[0,.008],[.031,.008],[.031,.012,M.cork],[.067,.011,M.cork],[.068,0,M.bronze]],M.steel,7)
   }
 })
}
function seals(g){
  const rng=pseudo(3207617)
  // A botanical plate and a postcard held by old packing tape.
  for(const [x,y,t,key,w,h] of [[4.251,2.002,-.083,'trees',.193,.268],[5.959,1.45,.041,'tide',.238,.132],
         [10.976,1.899,.034,'qualityCard',.171,.123]]){
      g.roll([x,y,-.2826],t,()=>notice(g,key,w,h,rng,false))
  }
  // One pace of duckboard for the boots, hinging the inner edge of
  // the threshold. It drains into a shallow black pan.
  g.yaw([2.12,.003,.531],-.048,()=>{
     g.box(0,-.001,0,.607,.004,.472,nearBlack,32)
     for(let s of pair){
       g.box(.302*s,.009,0,.017,.024,.487,slate)
       g.box(0,.009,s*.237,.5869,.023,.012,M.iron)
     }
     for(let j=0;j<18;j++){
       const u=(j-8.5)*.032
       g.box(u,.00061,.0,.025,.0015,.447,tone(M.rubber,1.3+.4*rng()),32)
     }
  })
  // Folded leather belt and heavy gloves over the end peg.
  const A=[1.715,2.052,.215]
  const bend=[]
  for(let j=0;j<=20;j++){
    const t=j/20,q=PI*t
    bend.push([A[0]+.048*cos(q),1.751+.323*sin(q),A[2]-.017*sin(q)])
  }
  g.sweep(bend,.009,tone(M.belting,.813),7)
  for(let s of pair){
     g.roll([A[0]+.048*s,1.754,.215],s*.124,()=>g.yaw([0,0,0],s*.23,()=>gauntlet(g,s)))
  }
}
// Two leather gauntlets. From the opening of the rolled cuff to the
// four knuckles the last widens, taking a shallow set towards the palm.
// Opposing thumbs have their own last, sewn over the side seam.
function gauntlet(g,side){
 const leather=colour(M.belting,side<0?0x8c512a:0x9c6437)
 const hem=colour(M.twill,0xc49264)
 const welt=colour(M.belting,0x51311e)
 const pad=colour(M.twill,0x65412d)
 function form(rows,mat,sides=12,crease=.0){
    const ring=(a,j)=>{
       const [h,c,z,w,r]=a,t=TAU*j/sides
       const ripple=1+crease*sin(5*t+h*76.3)
       const x=c+ripple*w*cos(t)
       return [x,-h,ripple*r*sin(t)+z]
    }
    const normal=(a,k)=>{
       let nx=cos(k*TAU/sides)*Math.max(.001,a[4]),nz=sin(k*TAU/sides)*Math.max(.001,a[3])
       const r=Math.hypot(nx,nz)||1
       return [nx/r,0,nz/r]
    }
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i]
      for(let j=0;j<sides;j++){
        const ns=Math.abs(a[0]-b[0])>.005?[normal(a,j),normal(a,j+1),normal(b,j+1),normal(b,j)]:null
        g.face(ring(a,j),ring(a,j+1),ring(b,j+1),ring(b,j),b[5]||mat,ns)
      }
    }
 }
 form([[.006,0,0,0,0],[.004,0,0,.038,.027,rubber],[0,0,0,.044,.029,rubber],
   [-.002,0,0,.047,.033,hem],[.004,0,0,.049,.034,welt],[.008,0,0,.046,.033,hem],
   [.047,-.002*side,0,.039,.029,pad],[.051,0,0,.039,.028,hem],
   [.057,0,-.001,.037,.026,welt],[.064,.004*side,-.001,.033,.019],
   [.071,.006*side,.001,.039,.025],[.076,.007*side,.001,.037,.022,welt],
   [.089,.007*side,.002,.043,.023],[.103,.006*side,.004,.046,.024],
   [.13,.004*side,.008,.048,.022],[.154,.006*side,.011,.047,.017],
   [.162,.004*side,.011,.043,.014],[.166,0,.011,0,0]],leather,16,.048)
 for(let j=0;j<4;j++){
    const x=side*(.039-.022*j),bend=(x-.006*side)*.28
    const reach=[.078,.091,.084,.069][j]
    const y=.142+.005*j
    const finger=t=>{
      const a=t===1?0:.0117*(1-.14*t)*(t>.91?.734:1)*(t>.438&&t<.458?.88:1)
      return [y+reach*t,x+bend*t*t,.011+.033*t*t+.009*t,a,a*(1.09-.107*t)]
    }
    form([0,.133,.381,.447,.486,.64,.763,.886,.968,1].map(finger),tone(leather,.958+.027*j),9)
    g.sweep([.091,.259,.389,.555,.734,.847,.906].map(t=>{
       const [h,x,z,w]=finger(t)
       return [x+side*w*.878,-h,z-w*.412]
    }),.00093,hem,4)
 }
 form([[.089,.029*side,.002,0,0],[.111,.044*side,.013,.017,.02],[.127,.052*side,.017,.018,.018],
    [.139,.061*side,.022,.015,.017],[.147,.063*side,.028,.014,.015],
    [.157,.063*side,.036,.014,.014],[.166,.061*side,.042,.009,.012],
    [.169,.059*side,.044,0,0]],leather,10)
 g.bevel(0,-.031,.031,.041,.018,.008,.004,leather)
 g.rod([0,-.031,.035],[0,-.031,.039],.005,M.brass,9,true)
 for(let d of pair)g.rod([.014*d,-.028,.035],[.014*d,-.034,.035],.0013,hem,5)
}
// Socket on the timber back stop. Its lip meets the plug moulding
// of the scanned drill. The raised leg carries the cable below the bench.
export const plug=[9.288,1.243,.53]
function receptacle(g){
 g.yaw(plug,-.069,()=>{
   g.bevel(0,-.365,-.071,.177,.02,.132,.006,slate)
   for(let s of pair)nut(g,[.059*s,-.354,-.07],Y,.012,M.bronze)
   g.rod([0,-.354,-.069],[0,-.068,-.069],.022,M.iron,12)
   for(let i of [-.351,-.314,-.121,-.1]){
     g.ring([0,i,-.069],Y,.022,.007,.015,M.bronze,13)
   }
   g.bevel(0,0,-.067,.118,.174,.098,.013,edge)
   g.bevel(0,0,-.017,.124,.172,.012,.005,slate)
   for(let s of pair)nut(g,[0,.064*s,-.012],Z,.007,M.brass)
   g.lathe([0,0,-.012],Z,[[0,.046],[.005,.048],[.012,.043],[.013,.032],
     [.012,.03,nearBlack],[.009,.026,nearBlack],[.011,0,rubber]],ivory,21)
 })
}
export function benchWall(g){
  g.yaw([wall,0,0],PI*.5,()=>{
     g.batch('conductors',{sampling:.818},()=>supply(g))
     g.batch('maintenance',{sampling:1.213},()=>{
       receptacle(g)
       seals(g)
       spider(g,3.772,.103,318039,colour(M.enamel,0x387175))
       spider(g,9.641,.066,88291,colour(M.enamel,0xac5433))
       smalls(g)
     })
     g.batch('troubleLight',{sampling:1.734},()=>{
       board(g)
       cage(g)
     })
  })
}
