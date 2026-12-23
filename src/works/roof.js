import { M,colour,tone } from './material.js'
import { PI,TAU,X,Y,Z,add,sub,mul,mag,plus,norm,blend,pseudo } from './casting.js'
import { width as W,length as L,bayLength as B } from './bounds.js'
const pitch=.425,lean=Math.atan(pitch)
const lantern=3.68
const knee=11.32+(W-lantern)*pitch
const rise=x=>11.32+(W-Math.abs(x))*pitch
const navies=tone(M.green,.856)
const iron=tone(M.iron,.758)
const sides=[-1,1]
function seat(g,p,direction){
 const x=direction*10.024
 // A cast shoe carries the two longitudinal channels of the crane track.
 g.box(x,9.959,p,.589,.376,.679,M.bridge)
 g.box(x,9.771,p,.847,.133,.793,navies)
 g.box(x,10.183,p,.88,.131,.756,M.green)
 g.girder([x,9.78,p],[x-direction*.86,10.248,p],.229,.188,iron,Z)
 for(let t of sides){
   g.box(x+direction*.164,10.627,p+t*.208,.542,.766,.079,M.green)
   g.box(x-direction*.312,10.327,p+t*.213,1.342,.156,.089,M.green)
   for(let i=0;i<4;i++){
     g.rod([x+.096*direction,10.361+i*.176,p+t*.248],
       [x+.096*direction,10.361+i*.176,p+t*.277],.044,M.bronze,8)
   }
 }
}
function plate(g,x,y,z,w,h,light){
 const c=light?M.green:iron
 for(let side of sides){
  const d=z+.133*side
  g.box(x,y,d,w,h,.05,c)
  for(const s of sides){
   for(let i=0;i<3;i++){
    const p=[x+w*.342*s,y+h*.352*(i-1),d+.024*side]
    g.rod(p,plus(p,Z,.019*side),.023,light?M.iron:M.bridge,6)
   }
  }
 }
}
function truss(g,z,index){
 const y=x=>rise(x)-.552
 const base=10.58
 const crown=x=>base+1.184*Math.cos(x*PI/20.49)
 for(const side of sides){
  seat(g,z,side)
  const p=[side*10.572,y(10.572),z],q=[0,y(0),z]
  g.girder(p,q,.256+.002*side,.223,navies,Z)
  for(let k of [-.13,.13])g.girder(plus(p,Y,k),plus(q,Y,k),.297+.002*side,.063,M.green,Z)
  const nodes=[10.272,8.562,6.852,5.142,3.43,1.715,0].map(x=>[side*x,crown(x),z])
  for(let i=0;i<6;i++){
    const a=nodes[i],b=nodes[i+1],c=[b[0],y(b[0]),z]
    g.girder(a,b,.181,.171,navies,Z)
    for(let k of [-.097,.097])g.girder(plus(a,Y,k),plus(b,Y,k),.253,.042,M.green,Z)
    if(i<5||side>0){
      g.girder(b,c,.133,i===5?.227:.118,M.green,Z)
      if(i===5)g.box(0,c[1]-.561,z,.517,1.276,.192,M.bridge)
      plate(g,b[0],b[1],z,i===5?.615:.364,i===5?.669:.346,i%2)
      if(i>0)plate(g,c[0],c[1]-.092,z,.419,.38,false)
    }
    if(i%2)g.girder(a,c,.109,.088,M.bridge,Z)
    else g.girder(b,[a[0],y(a[0]),z],.11,.09,M.bridge,Z)
  }
  // Curved lattice braces connect the wall shoe and lower chord.
  const radius=1.766
  const o=[side*(9.97-radius),base-radius,z]
  const start=side>0?0:PI/2,end=start+PI/2
  g.ring(o,Z,radius,.121,.128,M.green,13,start,end)
  for(let j=1;j<=5;j++){
    const phi=Math.PI*.5*j/6
    const p=[o[0]+side*radius*Math.cos(phi),o[1]+radius*Math.sin(phi),z]
    const l=Math.min(1/Math.cos(phi),1/Math.sin(phi))
    g.girder(p,[o[0]+side*l*radius*Math.cos(phi),o[1]+l*radius*Math.sin(phi),z],.062,.064,M.green,Z)
  }
 }
 g.rod([0,10.936,z],[0,14.932,z],.091,M.coal,10)
}
function monitor(g){
 const zLength=2*L+1.572
 for(const s of sides){
  const x=lantern*s
  g.box(x,knee,0,.443,.411,zLength,navies)
  g.box(x,knee+1.501,0,.299,.194,zLength,M.green)
  for(let i=0;i<=42;i++){
    const z=(i-21)*1.213
    if(i<42)g.batch('leaded',()=>{
      g.plane([x,knee+.816,z+.6065],[0,0,-1.213*s],[0,1.351,0],
       colour(M.glass,i%5===1?0xc9b884:0xbed3c6))
    })
    g.box(x,knee+.814,z,.186,1.277,i%6?.062:.196,navies,48)
  }
  const roof=(c,k)=>{
    g.roll([1.919*s,knee+1.924+k,0],-s*.186,()=>{
     g.box(0,0,0,4.026,.098,zLength+.695+s*.004,c)
    })
  }
  roof(M.timber,0);roof(M.verdigris,.112)
  const z=L*s
  g.box(0,knee+.797,z,7.403,1.688,.487,M.spall)
  for(let t of sides){
    const a=[0,knee+1.626,z],b=[t*3.7,knee+1.626,z],c=[0,knee+2.323,z]
    g.face(a,b,c,c,M.spall)
    g.girder(c,b,.393+.002*t,.253,M.stone,Z)
  }
 }
 g.rod([0,knee+2.413,-L-1.11],[0,knee+2.413,L+1.11],.186,M.verdigris,14,true)
 for(let i=-3;i<=3;i++){
   const z=i*B
   for(let s of sides){
     const a=[s*lantern,knee+1.449,z],b=[0,knee+2.201,z]
     g.girder(a,b,s>0?.171:.174,.148,M.green,Z)
     g.girder([s*lantern,knee,z],b,.124,.126,M.green,Z)
     g.box(s*lantern,knee+.745,z,.273,1.566,.212,M.iron)
   }
 }
}
export function roof(g){
 const random=pseudo(1679)
 g.batch('roof',()=>{
   monitor(g)
   for(let s of sides){
     // Standing seams and a slate-grey zinc apron over timber shelves.
     const x0=3.64,x1=11.734,len=(x1-x0)/Math.cos(lean),x=(x1+x0)*.5
     g.roll([x*s,rise(x),0],-s*lean,()=>{
      g.box(0,.117,0,len+.021,.182,L*2+1.478,M.verdigris)
      g.box(0,-.019,0,len,.102,L*2+1.387,M.soffit)
      for(let i=-39;i<40;i++)g.box(0,.236,i*.659,len,.062,.031,M.zinc,12)
      for(let t of sides)g.box(0,-.113,t*(L+.571),len+.047,.398,.239,M.green)
      for(let k=0;k<7;k++){
       const u=(k-3)*len/7
       g.box(u,-.152,0,.132,.201,2*L+1.178,M.teak)
       g.box(u,-.234,0,.158,.076,2*L+1.178,M.green)
      }
      for(let i=-21;i<=21;i++){
       g.box(0,-.321,B*i/6,len,.133,.105,tone(M.teak,.824+.317*random()),12)
      }
     })
     const xRail=9.284*s
     for(let t of sides)g.box(xRail,10.056+.159*t,0,.423,.076,2*L,M.green)
     g.box(xRail,10.056,0,.16,.289,2*L,M.coal)
     g.box(xRail,10.272,0,.163,.094,2*L,M.steel)
     for(let j=0;j<2;j++){
      let x=(6.88+j*1.754)*s
      g.box(x,rise(x)-.89,0,.116,.184,2*L,M.bridge)
     }
     for(let i=-3;i<=3;i++)for(let j of sides){
      let z=i*B
      g.rod([s*7.97,rise(7.97)-.985,z-3.5*j],[s*4.214,rise(4.214)-.792,z+3.492*j],.033,M.iron,7)
     }
   }
 })
 g.batch('ties',{lowLight:true},()=>{
  // Both gables bear against masonry. End ties buried in that wall
  // would run across the upper clock lights of the front rose.
  for(let i=1;i<7;i++)truss(g,B*(i-3.5),i)
  for(const s of sides)for(const u of sides)seat(g,(L-.745)*s,u)
 })
}
