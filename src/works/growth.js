// Trained ivy in the lee of the piers, on the water side. Long laterals
// follow the masonry. Their fingers trail into the translucent panes.
// Each shoot carries its own colour, growth direction and live leaf ages.
import {birches} from './birches.js'
import {M,colour,tone} from './material.js'
import {PI,TAU,X,Y,Z,add,sub,mul,plus,dot,cross,norm,mag,blend,pseudo} from './casting.js'
import {bayLength as B} from './bounds.js'

const wet=[0x484220,0x827332,0x955421,0xb48123,0x766727,0x3a3f13,0xa36825,0x603e16]
const cool=[0x425120,0x4c5d24,0x435a28,0x566724,0x334923,0x386032,0x636e23]
const warm=[0x788a32,0x657425,0x6f8a25,0x73872f,0x506728,0x475f26,0x4e6b24]
const buds=[0x9aa541,0x95a83e,0x8fa341,0x9ab32c,0xb1af39]
const bark=colour(M.timber,0x493d23)
const stock=colour(M.timber,0x655327)
const twig=colour(M.timber,0x706430)
const pigment=(hex,m)=>[(hex>>16&255)*m/255,(hex>>8&255)*m/255,(hex&255)*m/255]
const rot=(a,b,t)=>add(mul(a,Math.cos(t)),mul(b,Math.sin(t)))
const digest=(rng,list)=>list[Math.floor(rng()*list.length)]
export const climbers=[[-18,7.28],[-10.8,4.51],[-3.6,9.72],[3.6,8.09],[10.8,9.12],[18,6.94]]

function shoots(g,parts,seed){
 const rng=pseudo(seed)
 const between=(a,b)=>a+rng()*(b-a)
 // Origin is at the stalk, -0.26 blade lengths from the petiole.
 function leaf(root,face,forward,scale,tint,age,tilt,wind){
   const stem=norm(forward)
   const across=norm(cross(stem,face))
   if(dot(across,across)<.5)return
   const normal=norm(cross(across,stem))
   const axis=rot(across,normal,tilt)
   const rgb=pigment(tint,between(.793,1.238))
   const skew=between(.747,1.158)
   parts.push(...root,scale,...axis,skew,...stem,age,...rgb,wind)
 }
 // Piecewise Hermite interpolation gives the woody lead enough bend
 // to hug the pier, then droop naturally once it leaves its support.
 function ramble(points,r,options={}){
   let dist=0
   const count=points.length-1
   let prev=points[0]
   const wood=[prev],widths=[r]
   const spacing=options.space||.107
   const side=options.sign||1
   let next=spacing*rng(),hand=rng()<.5?-1:1,phase=TAU*rng()
   const pulse=between(.733,1.224)
   for(let i=0;i<count;i++){
     const a=points[i],b=points[i+1]
     const u=mul(sub(b,points[Math.max(0,i-1)]),.486)
     const v=mul(sub(points[Math.min(count,i+2)],a),.486)
     const n=Math.max(3,Math.ceil(mag(sub(a,b))/(r>.01?.185:.283)))
     for(let j=1;j<=n;j++){
       const t=j/n,e=t*t,t3=e*t
       let p=add(blend(a,b,3*e-2*t3),add(mul(u,t3-2*e+t),mul(v,t3-e)))
       const prog=(i+t)/count, d=mag(sub(p,prev))
       const radius=r*(1.003-.796*prog**1.6)
       if(d<.0001)continue
       const forward=norm(sub(p,prev))
       if(radius>.00138){wood.push(p);widths.push(radius)}
       while(next<=dist+d){
         const point=blend(prev,p,(next-dist)/d)
         const along=norm([0,forward[1],forward[2]])
         const turn=norm(cross(along,X))
         const height=point[1]
         const varied=between(-.84,.74)
         const a1=between(.306,1.241)*hand+.144*Math.sin(phase)
         const ahead=rot(along,turn,a1)
         const w=between(-.21,.816)
         const direction=norm([w*side,ahead[1]-.439,ahead[2]])
         const face=norm([side,between(-.044,.544),.27*varied])
         const key=between(.77,1.236)
         const size=(options.size||.143)*key*pulse*(1.-.354*prog**4)
         const limb=(prog>.844&&rng()<.617)?buds:height>4&&rng()<.616?warm:cool
         const tint=rng()<.023?digest(rng,wet):digest(rng,limb)
         const freq=phase+dist*.722
         leaf(point,face,direction,size,tint,rng(),varied,1.45+freq%TAU)
         if(rng()<(options.pairs||.39)){
           const v=rot(along,turn,-a1+between(-.27,.283))
           const stem=[side*between(.06,.871),v[1]-.286,v[2]]
           leaf(point,face,stem,size*between(.544,1.103),digest(rng,limb),rng(),between(-.766,.713),1.41+freq%TAU)
         }
         hand*=-1
         next+=spacing*between(.543,1.316)
       }
       prev=p;dist+=d
     }
   }
   if(wood.length>1)g.sweep(wood,widths,r>.018?bark:r>.006?stock:twig,r>.019?6:3)
 }
 function train(z,h,index){
   const ext=11.698, potX=12.091
   const rain=(y,offset,rise=0)=>[ext+rise,y,z+offset]
   const x=ext-.027
   // Lobed clay trough, damp potting earth and an oxidised vertical
   // pipe. The clips are also the anchor points for the runners.
   const tint=[0x86472d,0x73705d,0x904329,0x76583d,0x935137,0x604631][index]
   const vessel=colour(index%3===1?M.cork:M.foundry,tint)
   const t=(index%3)*.014
   g.lathe([potX,-.004,z],Y,[[0,.198+t],[.043,.201+t],[.056,.185+t],[.12,.181+t],[.418,.266],[.426,.301],[.488,.306],[.499,.279],[.42,.267],[.408,.004]],vessel,24)
   if(index%2)g.ring([potX,.348,z],Y,.25,.022,.062,tone(vessel,.722),24)
   g.rod([potX,.399,z],[potX,.444,z],.265,colour(M.cork,0x332e1e),16,true)
   const pipeZ=z+(index%2?.209:-.232)
   g.rod([x,.043,pipeZ],[x,10.664,pipeZ],.078,M.copper,12)
   for(let j=0;j<6;j++){
     const y=1.582+j*1.774
     g.rod([x,y,pipeZ],[x,y+.097,pipeZ],.093,j%3===0?M.verdigris:M.bronze,10)
     g.box(x-.073,y+.05,pipeZ,.13,.04,.231,M.iron,8)
   }
   const lead=Math.floor(4+h*1.312)
   const attachment=[]
   for(let k=0;k<(h>7?3:2);k++){
     let main=[]
     for(let i=0;i<=lead;i++){
       const t=i/lead
       const y=.414+(h-.417)*t*(1-k*.141)
       const lift=Math.max(0,1.-(y-.414)*.764)
       const slip=.334*Math.sin(t*7+k*3.17)+between(-.161,.153)
       const root=rain(y,slip*(1.-.72*lift),between(-.044,.086)+(potX-ext)*lift)
       main.push(root)
       attachment.push(root)
     }
     ramble(main,between(.017,.033),{size:.18,space:.082,pairs:.63})
   }
   let stagger=rng()
   for(let j=0;j<Math.floor(h*1.88);j++){
     const t=(j+stagger)/Math.floor(h*1.88)
     const dir=(j%2===0?-1:1)
     const rise=between(-.41,1.27)
     const y=.97+(h-1.266)*t
     const farDoor=Math.abs(z+dir*3.6+B)<.1
     const high=y>2.7
     const reach=Math.min(between(.693,high?2.652:1.641),farDoor&&y+rise<5?1.604:2.893)
     const y1=Math.max(.436,y+rise)
     let hinge=attachment[0],best=Infinity
     for(let a of attachment){
       const cost=(a[1]-y+.437)**2+(a[2]-z-dir*.29)**2*1.476
       if(cost<best){best=cost;hinge=a}
     }
     const p=rain(y,dir*.519,-.006)
     const q=rain(y+.294,dir*.719,-.278)
     const s=rain(y1,dir*reach,between(-.44,-.284))
     const tail=rain(Math.max(.329,y1-between(.114,1.418)),dir*(reach+between(-.142,.218)),between(-.423,-.121))
     const b=blend(q,s,.614)
     ramble([hinge,p,q,b,s,tail],between(.005,.013),{size:between(.126,.197),space:between(.053,.091)})
     if(rng()<.79){
        const c=plus(b,[0,.553,dir*.949],between(.449,.827))
        const v=rain(Math.max(farDoor?Math.min(c[1],4.016):.288,c[1]-between(.121,2.632)),c[2]-z+dir*between(-.38,.27),between(-.416,-.286))
        ramble([b,c,blend(c,v,.478),v],.0041,{space:.057,size:.119})
     }
   }
 }
 function shelf(z,s,len){
   const x=10.437
   const c=[x,2.0005,z]
   const tin=tone(M.verdigris,.734)
   g.lathe(c,Y,[[0,.116],[.04,.112],[.19,.152],[.233,.169],[.245,.182],[.267,.181],[.268,.147],[.207,.139],[.188,.002]],tin,16)
   g.rod(plus(c,Y,.188),plus(c,Y,.236),.149,colour(M.cork,0x362a13),14,true)
   for(let j=0;j<(len>1.3?9:5);j++){
     const a=rng()*TAU,m=j===0?len:between(.257,1.026),sign=j===0?s:Math.sin(a)
     const start=[x,2.237,z]
     const root=[x-.183,2.237+between(.038,.278),z+.25*sign]
     let bend=[x-.299,2.144,z+sign*m*.773]
     let end=[x-.369,2.12-m*between(.459,1.184),z+sign*m]
     if(j===1||j===3){
       bend=[x-.166,2.412,z+sign*m*.642]
       end=[x-.223,2.566+between(-.14,.362),z+sign*m]
     }
     ramble([start,root,bend,end],.0046,{sign:-1,size:.137,space:.062,pairs:.36})
   }
 }
 return {train,shelf,fallen:(x,y,z,n,span,drift)=>{
   // Dry russet and olive blades collect against the kerb. Their
   // petioles and folded edges stay on the three-dimensional floor.
   for(let j=0;j<n;j++){
     const a=TAU*rng(),rad=rng()**1.52
     const dx=span*rad*Math.cos(a),dz=drift*rad*Math.sin(a)
     const scale=between(.046,.143)
     const q=rng()*TAU
     leaf([x+dx,y+.0021+.005*rng(),z+dz],Y,[Math.cos(q),0,Math.sin(q)],scale,
      digest(rng,wet),rng(),0,-1-rng())
   }
 }}
}
export function growth(g){
 birches(g)
 const train=[],yard=[],dead=[]
 g.batch('runners',{noBake:true},()=>{
    const shootsEast=shoots(g,train,3761)
    for(let [i,[z,h]] of climbers.entries())shootsEast.train(z,h,i)
    const windows=shoots(g,yard,20636)
    for(let [z,s,l] of [[-20.1,-1,1.432],[-1.72,1,1.155],[8.814,-1,1.611],[12.512,1,1.272],[20.037,1,1.426]])windows.shelf(z,s,l)
    const flakes=shoots(g,dead,1297)
    for(let [x,z,n,span,d] of [
      [9.413,18.442,63,.391,1.47],[9.254,-8.064,31,.684,1.804],
      [9.48,-2.832,28,.287,1.141],[8.915,4.021,49,1.323,2.046],
      [3.391,24.369,34,.374,1.214],[7.014,23.743,38,.644,1.416],
      [4.632,18.722,26,1.764,3.914],[5.178,-24.628,43,1.414,1.212],
      [3.644,-7.964,14,.564,2.316],[6.292,-6.224,28,2.682,1.364]
    ])flakes.fallen(x,0,z,n,span,d)
    g.current.foliage=[
      ['garden',new Float32Array(train)],
      ['sill',new Float32Array(yard)],
      ['loam',new Float32Array(dead)]
    ]
 })
}
export function verdure(parts){
 const pass=[]
 for(let part of parts)if(part.foliage){
   for(const [name,data,blade] of part.foliage)pass.push({name,data,options:{leaf:true,noBake:true,blade}})
 }
 return parts.concat(pass)
}
