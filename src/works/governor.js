import {M,colour} from './material.js'
import {X,Y,Z,PI,TAU,stride,plus} from './casting.js'
import {nut,tube} from './fittings.js'
import {belt as B,watt as W,contactAt} from './wattPlan.js'
const cold=colour(M.steel,0x787878),hide=M.belting
const dark=colour(M.iron,0x232922),upright=colour(M.green,0x253f38)
const brass=colour(M.brass,0xbf8b38)
const pair=[-1,1]

function takeoff(g,mat){
 const p=[B.x,B.lower,0],top=B.R-.0048
 g.lathe(p,X,[[-.091,.191],[-.091,.216],[-.071,.236],[-.035,.245],[.049,.245],
    [.072,.225],[.072,.191]],mat,26)
 g.lathe(p,X,[[-.097,0],[-.097,.117],[-.091,.141],[-.092,.195,M.bronze]],dark,24)
 nut(g,plus(p,X,-.096),[-1,0,0],.048,cold,true)
 g.lathe(p,X,[[-.053,.404],[-.058,.414],[-.058,top-.007],[-.05,top],
   [.05,top,cold],[.057,top-.009],[.057,.406],[.05,.397],[-.038,.397],
   [-.053,.404]],mat,56)
 for(let i=0;i<6;i++){
    g.pitch(p,i*PI/3,()=>{
      g.bevel(.0,.317,0,.063,.199,.076,.014,mat)
      nut(g,[-.087,.174,0],[-1,0,0],.019,brass,true)
    })
 }
}
function strap(g){
 // Each endpoint is shared by a cylindrical and a tangent strip. The
 // pitch path is the very same one evaluated by the moving splice.
 const ends=[B.bottom,B.bottom+B.tangent,B.L-B.tangent,B.L]
 let previous,lastAxis,last,at=0
 for(let j=0;j<4;j++){
    const steps=[46,1,26,1][j]
    for(let i=j?1:0;i<=steps;i++){
       const s=at+(ends[j]-at)*i/steps
       const [y,z,u,v]=contactAt(s)
       const pt=(xx,h)=>[B.x+xx,y+u*h,z+v*h]
       const c=[pt(-.04,-.004),pt(-.04,.004),pt(.04,.004),pt(.04,-.004)]
       const centre=[0,u,v]
       if(previous)for(let k=0;k<4;k++){
          let b=(k+1)%4
          if(k%2){
             const sign=k===1?1:-1
             const vectors=[lastAxis,centre,centre,lastAxis].map(n=>n.map(v=>v*sign))
             const lo=k===1?0:1,hi=1-lo,end=12*s/B.L
             const uv=[[last,lo],[end,lo],[end,hi],[last,hi]]
             g.face(previous[k],c[k],c[b],previous[b],hide,vectors,uv)
          }else g.face(previous[k],c[k],c[b],previous[b],M.cork)
       }
       previous=c;last=12*s/B.L;lastAxis=centre
    }
    at=ends[j]
 }
}
function box(g,mat){
 // The high-speed spindle runs in a separate tupped bronze bush. The
 // upper sill supports the right-angle gearbox from both standards.
 const x=W.x,y=B.upper,t=dark
 g.bevel(x,4.892,0,.141,.161,4.718,.014,mat)
 for(let s of pair){
    g.box(x,4.892+s*.082,0,.279,.021,4.661,t)
    g.bevel(x,4.869,2.142*s,.315,.374,.316,.028,mat)
    for(let h of [4.776,4.962])nut(g,[x-.157,h,2.087*s],[-1,0,0],.03,cold)
 }
 g.bevel(x,4.999,0,.516,.058,.497,.013,mat)
 g.bevel(x-.342,4.996,0,.252,.057,.163,.011,M.iron)
 g.girder([x,4.787,.454],[x-.419,4.99,0],.068,.069,mat,Y)
 g.bevel(x-.423,5.067,0,.13,.122,.238,.013,dark)
 g.ring([x-.423,y,0],X,.064,.069,.162,M.bronze,22)
 g.ring([x-.423,y,0],X,.085,.043,.102,mat,20)
 g.lathe([x,y,0],X,[[-.269,.03],[-.269,.067],[-.252,.083],[-.218,.083],[-.201,.096],
     [-.162,.128],[-.139,.124],[-.152,.032],[-.269,.03]],M.bronze,20)
 g.lathe([x,y,0],Y,[[-.16,.196],[-.128,.224],[-.108,.224],[-.086,.189],[.037,.189],
    [.059,.201],[.071,.201,M.brass],[.098,.193],[.118,.171],[.143,.109],
    [.152,.096],[.171,.076,M.bronze],[.177,.076,brass],[.177,.03],
    [.101,.03,t]],mat,22)
 for(let s of pair)for(let r of pair)nut(g,[x+r*.196,5.027,s*.179],Y,.027,M.iron)
 // A high copper impulse line takes the governor to the cylinder
 // cut-off. There is room underneath the inspection bridge for the
 // expansion bend before the pipe enters the jacket.
 tube(g,[[x+.132,y,0],[x+.644,y,0],[x+.644,y,-.861],
    [x+.644,7.255,-.861],[x+.644,7.255,-1.101],[x+.644,7.873,-1.101],
    [x+.783,7.873,-1.101],[x+.783,7.873,-.682]],.019,M.copper,.116,9,5)
 g.rod([x+.175,y,0],[x+.247,y,0],.042,brass,6,true)
 for(let h of [5.407,6.947])g.rod([x+.644,h,-.861],[x+.644,h+.079,-.861],.034,brass,6,true)
}
function drive(g,mat){
 const x=W.x,y=B.upper
 const p=[B.x,y,0]
 const r=B.r-.0045
 g.lathe(p,X,[[-.078,0],[-.078,.055],[-.064,.088],[-.046,.088],
   [-.045,r],[.045,r,cold],[.046,.088],[.058,.088],[.063,.066],[.065,.026]],
   mat,24)
 g.rod(p,[x-.211,y,0],.025,M.steel,16)
 nut(g,plus(p,X,-.078),[-1,0,0],.03,brass,true)
}
function clip(g){
 // Rivet heads follow the pitch line. Their outer edge rides against
 // the pressed hide. A common cross-pin joins the two plates.
 const h=B.lower+B.R
 g.rod([B.x-.034,h+.0061,0],[B.x+.034,h+.0061,0],.0026,M.steel,10,true)
 for(let side of pair){
    const t=side*.011
    g.box(B.x,h+.0054,t,.071,.0036,.012,brass)
    for(let i=-2;i<=2;i++)g.box(B.x+.014*i,h+.0059,t*.262,.0077,.0037,.0067,M.bronze)
    for(let j=-1;j<=1;j++)g.rod([B.x+.023*j,h+.007,t],[B.x+.023*j,h+.009,t],.0037,cold,7,true)
 }
}

// Sleeve and upper head have the same gudgeon centres. The crossed
// ends live in different planes, with an oil washer between them.
function head(g,top){
 const y=W.y-(top?0:2*W.arm)
 const p=[W.x,y,0]
 g.lathe(p,Y,[[-.038,.024],[-.038,.049],[-.026,.063],[.027,.063],
   [.039,.05],[.039,.024],[-.038,.024]],top?upright:brass,20)
 if(top){
    g.lathe(p,Y,[[-.828,.021],[-.069,.021],[-.065,.031],[-.055,.031],
      [-.049,.021],[.054,.021],[.058,.054],[.071,.052],[.076,.034],
      [.076,.016,brass],[.08,0,brass]],M.steel,18)
    nut(g,plus(p,Y,.081),Y,.024,M.bronze)
    g.lathe(p,Y,[[-.742,.02],[-.742,.047],[-.723,.056],[-.714,.056,M.brass],
      [-.707,.05],[-.699,.056],[-.694,.052,M.brass],[-.694,.02]],upright,18)
 }else{
    g.lathe(p,Y,[[-.079,.025],[-.079,.068],[-.069,.072],[-.058,.072],
       [-.058,.058],[-.046,.058],[-.039,.069],[-.031,.069],[-.03,.026]],cold,18)
 }
 for(let s of pair){
    const z=top?-.021:.021
    const at=W.x+s*W.pivot
    for(let v of pair)g.bevel(W.x+s*.076,y,z+v*.019,.082,.033,.009,.004,M.iron)
    g.rod([at,y,z-.026],[at,y,z+.026],.009,brass,10,true)
 }
}
function lever(g,top){
 const z=top?-.021:.021,y=W.y-W.arm
 for(let s of pair){
    const x=W.x+s*W.pivot,m=top?M.bronze:cold
    g.bevel(x,y+(top?.5:-.5)*W.arm,z,.025,W.arm-.027,.017,.005,m)
    for(const a of [y,top?W.y:W.y-2*W.arm]){
       g.ring([x,a,z],Z,.0175,.014,.021,m,14)
    }
 }
}
function weights(g){
 const y=W.y-W.arm
 for(const s of pair){
    const x=W.x+s*W.pivot
    g.rod([x,y,-.041],[x,y,.041],.009,brass,10,true)
    g.rod([x,y,-.007],[x,y,.007],.023,M.iron,14,true)
    g.rod([x,y,0],[x+s*.097,y,0],.0083,cold,10)
    const centre=[x+s*W.mass,y,0]
    const point=(a,b)=>{
        const c=Math.cos(b)
        const n=[Math.sin(a)*c,Math.sin(b),Math.cos(a)*c]
        return {n,p:plus(centre,n,W.radius)}
    }
    const w=32,h=18
    for(let i=0;i<h;i++){
      const f=(i/h-.5)*PI,k=((i+1)/h-.5)*PI
      let a=point(0,f),d=point(0,k)
      for(let j=1;j<=w;j++){
         const b=point(TAU*j/w,f),c=point(TAU*j/w,k)
         g.face(a.p,b.p,c.p,d.p,brass,[a.n,b.n,c.n,d.n])
         a=b;d=c
      }
    }
    g.ring(centre,Y,W.radius-.001,.004,.008,M.bronze,w)
    for(let j of pair)g.ring(plus(centre,Y,j*.011),Y,W.radius-.0017,.0031,.0017,M.bronze,w)
 }
}
// All components of the governor share one draw. Tag each corner at
// the mill before it is registered to one of the four engine frames.
export function regulator(g,mat){
 box(g,mat)
 strap(g)
 g.batch('return',{animated:true},()=>takeoff(g,mat))
 g.batch('governors',{animated:true},()=>{
   const part=g.current
   function group(i,fn){
      const start=part.count*4
      fn()
      for(let k=start;k<part.count*4;k++)part.data[k*stride+12]=i
   }
   group(0,()=>drive(g,mat))
   group(1,()=>clip(g))
   group(2,()=>head(g,true))
   group(3,()=>lever(g,true))
   group(4,()=>lever(g,false))
   group(5,()=>weights(g))
   group(6,()=>head(g,false))
 })
}
