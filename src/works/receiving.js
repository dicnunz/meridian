import {PI,TAU,X,Y,Z,add,plus,pseudo} from './casting.js'
import {nut,tube} from './fittings.js'
import {M,colour,tone} from './material.js'
import {receiving,hoists,stops} from './dockplan.js'
import {enamelPlate} from './surveyplates.js'
const side=[-1,1]
const green=colour(M.green,0x204c46),dark=colour(M.iron,0x323332)
const tin=colour(M.zinc,0x666b61),zinc=tone(M.iron,1.531)
const sky=colour(M.glass,0x8fa69b),iron=tone(M.coal,.861)
const red=colour(M.flywheel,0x9d4733)
const trim=tone(M.warn,.738),bitumen=tone(M.tar,.915)
const plank=colour(M.timber,0xb8915c)
const rust=colour(M.foundry,0x8a5532)
const {half:w,run:d}=receiving
const high=x=>4.361+.169*x
const legs=[-d,0,d]
function girders(g){
 for(let a of side){
   const x=a*w,H=high(x)
   for(let z of legs){
      g.bevel(x,.127,z,.408,.264,.416,.027,M.stone,32)
      g.box(x,.286,z,.328,.056,.332,dark,32)
      for(let i of side)for(let k of side)nut(g,[x+i*.119,.312,z+k*.119],Y,.027,M.iron)
      const h=H-.344
      g.box(x,.315+h/2,z,.041,h,.171,green,48)
      for(let u of side){
         g.box(x,.315+h/2,z+u*.096,.158,h,.027,green,48)
      }
      for(let i of [0,1,2])g.box(x,.487+i*.224,z,.179,.077,.239,i===1?dark:trim,48)
      g.box(x,H-.224,z,.233,.207,.251,green)
      g.girder([x,H-.941,z],[x-.724*a,H-.18-.12*a,z],.087,.138,green,Z)
      for(let b of side){
         if(z*b>0)continue
         g.girder([x,H-1.039,z+b*.071],[x,H-.141,z+b*.876],.097,.132,dark,X)
      }
   }
   g.box(x,H-.176,0,.067,.197,2*d+.482,green,48)
   for(let b of side)g.box(x,H-.18+b*.106,0,.176,.028,2*d+.546,green)
 }
 for(let z of legs)g.girder([-w-.329,high(-w-.329)-.123,z],[w+.319,high(w+.319)-.123,z],.179,.192,green,Z)
 for(let x=-2;x<=2;x++)g.box(x,high(x)-.07,0,.062,.087,2*d+.53,tin)
 // Corrugated west wind-break, with a separate upper ventilation row.
 for(let j=0;j<48;j++){
   const z=-d+2*d*j/48
   const l=2*d/48
   const point=(k,y)=>[-w-(k===1||k===2?.137:.109),y,z+l*k/3]
   for(let k=0;k<3;k++)g.face(point(k,.239),point(k,2.798),point(k+1,2.798),point(k+1,.239),tone(tin,.819+.074*(j%3)))
 }
 for(let y of [.346,1.392,2.74])g.box(-w-.031,y,0,.131,.081,2*d,iron,3)
 for(let j=0;j<4;j++)g.roll([-w-.046,2.932+j*.183,0],-.512,()=>g.box(0,0,0,.292,.038,2*d,green,3))
 // Raised seams stop next to two runs of ribbed wired glass.
 for(let k=0;k<24;k++){
   const a=(k-12)*.363,b=a+.361
   const p=(x,z,bias=0)=>[x,high(x)+bias,z]
   const glass=k===5||k===6||k===17||k===18
   for(let j=0;j<2;j++){
     const x=j?0:-2.461,r=x+2.461
     const panel=()=>g.face(p(x,a),p(x,b),p(r,b),p(r,a),glass?sky:tin)
     if(glass)g.batch('leaded',panel)
     else panel()
   }
   g.girder(p(-2.461,a,.026),p(2.461,a,.026),.028,.067,dark,Z)
 }
 for(let a of side){
   const x=a*2.46
   g.box(x,high(x)-.057,0,.074,.161,8.721,green)
   g.girder([-2.491,high(-2.491)-.073,4.357*a],[2.491,high(2.491)-.073,4.357*a],.092,.183,green,Z)
 }
 g.box(-2.587,high(-2.49)-.134,0,.207,.031,8.693,tin)
 for(let x of [-2.487,-2.678])g.box(x,high(-2.49)-.081,0,.019,.119,8.673,zinc,48)
 tube(g,[[-2.591,3.871,3.618],[-2.591,3.517,3.618],[-2.318,3.12,3.739],[-2.318,.309,3.739],[-2.339,.166,3.739]],
   .053,tin,.171,11,4)
 g.yaw([w+.101,1.971,0],PI*.5,()=>{
   g.box(0,0,-.021,.109,1.041,.055,iron)
   enamelPlate(g,[0,0,0],'van',.747,.024)
 })
}
function illuminate(g){
 for(let p of hoists)g.place(p,()=>{
   g.rod([0,.151,0],[0,1.042,0],.021,iron,9)
   g.lathe([0,0,0],Y,[[-.033,.336],[-.023,.355],[-.006,.366],[.019,.314],[.142,.15],[.183,.138],
     [.211,.076],[.286,.071],[.292,.053],[.309,0]],green,24)
   g.lathe([0,0,0],Y,[[-.096,0],[-.093,.054],[-.061,.084],[.001,.11],[.119,.078],[.14,0]],M.globe,20)
   g.ring([0,-.044,0],Y,.355,.022,.041,tin,20)
   for(let j=0;j<8;j++){
     g.yaw([0,0,0],j*TAU/8,()=>{
       g.girder([0,.011,.148],[0,-.127,.113],.014,.02,dark,X)
       g.rod([0,-.118,.111],[0,-.131,.019],.008,dark,5)
     })
   }
 })
}
function ironware(g){
 for(let [x,z] of stops)g.place([x,-.027,z],()=>{
   g.lathe([0,0,0],Y,[[0,.149],[.079,.149],[.098,.121],[.168,.108],[.212,.099],[.646,.094],
    [.781,.094,trim],[.814,.094],[.842,.119],[.892,.119],[.91,.096],[.911,.066],
    [.937,.041],[.947,0]],dark,14)
   for(let s of side)nut(g,[.119*s,.081,0],Y,.017,zinc)
 })
}

// Replacement intake sections. The pipe bores are open, with a cast
// packing ring and the bolts backed out ready to receive the seals.
function rack(g){
 const rng=pseudo(98832)
 for(let z of [-3.339,-1.271,.819]){
   for(let x of [-1.863,-.05]){
     g.box(x,1.348,z,.102,2.736,.122,green,32)
     g.box(x,.036,z,.205,.117,.197,dark,32)
     g.box(x,2.707,z,.132,.051,.16,zinc)
     for(let k=0;k<4;k++)g.rod([x,.594+k*.616,z-.069],[x,.594+k*.616,z+.069],.027,dark,6,true)
   }
   for(let j=0;j<4;j++){
     g.box(-.961,.122+.631*j,z,1.883,.124,.148,tin)
     for(let i of [-1,0,1,2]){
       g.box(-1.239+.537*i,.226+j*.631,z,.071,.108,.139,plank)
     }
   }
 }
 for(let k=0;k<4;k++)for(let j=-1;j<=1;j++){
   if(j===1&&k===3)continue
   const x=-.953+.537*j,y=.396+.631*k
   const length=4.778+.184*(rng()-.5)
   const a=-1.199-length*.5,b=a+length
   const outside=tone([green,red,dark,zinc][(j+3*k+1)%4],.721+rng()*.298)
   g.lathe([x,y,0],Z,[[a,.204],[a,.221],[a+.041,.221],[a+.097,.213],
       [b-.124,.213],[b-.078,.222],[b,.222],[b,.187],[a,.187,bitumen],[a,.204,tin]],outside,16)
   for(let edge of side){
     const z=edge>0?b-.087:a+.063
     g.ring([x,y,z],Z,.233,.037,.046,tin,16)
     g.ring([x,y,z+.071*edge],Z,.23,.019,.026,rust,16)
     for(let u=0;u<6;u++){
       const angle=u*TAU/6+k
       const X=x+.242*Math.cos(angle),Y=y+.242*Math.sin(angle)
       g.rod([X,Y,z-.031],[X,Y,z+.031],.013,iron,6,true)
     }
   }
 }
}
function reel(g){
 const wood=tone(plank,.846),rim=tone(M.copper,1.115),core=colour(M.cork,0x4a3d31)
 g.place([-1.022,.812,2.153],()=>{
   const radius=.658
   for(let s of side){
      g.box(0,-.758,s*.426,1.606,.136,.161,plank)
      for(let k of side){
        // Chocks tangent to the outside of the iron binding, sawn
        // flush to the pallet deck below.
        const incline=x=>(x*Math.sin(.608)-.668)/Math.cos(.608)
        const at=(a,b,edge)=>[a*k,b,s*.43+.083*edge]
        for(let edge of side)g.face(at(.241,-.69,edge),at(.541,-.69,edge),at(.541,incline(.541),edge),at(.241,incline(.241),edge),wood)
        for(let x of [.241,.541])g.face(at(x,-.69,-1),at(x,-.69,1),at(x,incline(x),1),at(x,incline(x),-1),wood)
        g.face(at(.241,incline(.241),1),at(.541,incline(.541),1),at(.541,incline(.541),-1),at(.241,incline(.241),-1),wood)
      }
      const z=s*.441
      g.lathe([0,0,z],Z,[[-.062,.122],[-.062,radius],[.061,radius],[.061,.122],[-.062,.122]],wood,32)
      g.ring([0,0,z],Z,radius,.021,.126,rust,32)
      g.ring([0,0,z+.054*s],Z,.192,.073,.029,iron,18)
      for(let j=0;j<8;j++){
         const a=j*TAU/8
         nut(g,[.314*Math.cos(a),.314*Math.sin(a),z+s*.063],[0,0,s],.031,tin)
      }
   }
   g.ring([0,0,0],Z,.324,.394,.831,core,20)
   for(let k=0;k<15;k++)g.ring([0,0,(k-7)*.051],Z,.543,.052,.049,k%3?bitumen:iron,32)
   // One tail coils down from the drum and is tied into the pallet.
   const tail=[]
   for(let i=0;i<=60;i++){
     const f=i/60,a=.5+(3.5*PI-.5)*f
     const h=.582+.038*Math.pow(f,12)
     tail.push([h*Math.cos(a),h*Math.sin(a),-.344+f*.619])
   }
   g.sweep(tail,.029,bitumen,8)
   const tip=tail.at(-1)
   g.rod(tip,plus(tip,Y,-.076),.027,rim,10,true)
 })
}
function pallet(g){
 const a=.897,b=2.979
 g.place([a,0,b],()=>{
   for(let x of [-.68,0,.68])g.box(x,.047,0,.116,.124,1.173,plank)
   for(let i=0;i<7;i++)g.box(0,.131,(i-3)*.176,1.524,.049,.158,plank)
   for(let j of [-1,1]){
     const tint=j>0?red:green
     const o=[j*.362,.154,.047*j]
     g.lathe(o,Y,[[0,.298],[.086,.298],[.093,.304],[.106,.304],[.113,.297],[.271,.297],
        [.295,.309],[.323,.309],[.341,.297],[.534,.297],[.547,.308],[.583,.308],[.597,.296],
        [.816,.296],[.821,.308],[.858,.308],[.858,.286],[.837,.282],[.837,0]],tint,24)
     for(let y of [.025,.844])g.ring(plus(o,Y,y),Y,.31,.019,.024,iron,24)
     g.ring(plus(o,Y,.428),Y,.298,.006,.111,tone(M.ivory,.761),24)
     g.rod(add(o,[.167,.837,.09]),add(o,[.167,.863,.09]),.053,dark,9,true)
     nut(g,add(o,[.167,.86,.09]),Y,.038,tin)
   }
   for(let z of [-.177,.229]){
     g.box(0,.463,z,.132,.704,.129,tone(plank,.833))
     g.box(0,1.048,z,1.406,.061,.087,plank)
     g.box(0,1.086,z,1.437,.014,.042,bitumen)
     for(let i of side)g.box(.716*i,.596,z,.011,.981,.041,bitumen)
   }
 })
}
export function stores(g){
 const home=run=>()=>g.place([receiving.x,0,receiving.z],()=>run(g))
 g.batch('dispatch',{sampling:.53},home(girders))
 g.batch('pipework',{sampling:.462},home(rack))
 g.batch('consignment',{sampling:.471},()=>{
   home(reel)()
   home(pallet)()
   ironware(g)
   illuminate(g)
 })
}
