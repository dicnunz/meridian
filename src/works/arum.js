// Flowers are built around their actual growing points, from the
// measured soil height to the last folded tip. A bract can turn
// through the light, so both sides carry a continuous vein frame.
import {PI,TAU,X,Y,Z,add,norm,mul,plus,sub,cross,radial,blend,pseudo} from './casting.js'
import {corollas} from './spring.js'
import {M,colour,tone} from './material.js'
import {troughs,earthenware,hoops} from './beds.js'

const {sin,cos,abs,pow,sqrt,max,min}=Math
const stem=colour(M.cork,0x566428),spike=colour(M.cork,0x967a3a)
const calyx=colour(M.cork,0x756928),pod=colour(M.cork,0x93a74d)
const blooms=a=>a.map(c=>colour(M.bract,c))
const white=blooms([0xfff9ee,0xfffef0,0xf3f2e3,0xf8ecd7,0xffeedc])
const scarlet=blooms([0xe64f38,0xb43121,0xd74c39,0xad3025,0xdf513e])
const coral=blooms([0xffae78,0xf76d46,0xf59169,0xed5839,0xff946c])
const pollen=blooms([0xe3b02e,0xffcb4f,0xf2bb44,0xf7b45d])
const vanilla=blooms([0xe9d59a,0xd9c88b,0xffdf94])
const violet=blooms([0xcd7297,0xe990ab,0xfbb4c1,0xc26bb1,0xe683a1])
const spin=t=>radial(X,Z,t)
const offset=(p,q,r,y=0)=>plus(plus(p,spin(q),r),Y,y)

// Shared derivatives at the edges of each cell. Along the outer
// contour use one-sided derivatives so adjacent triangles agree.
function ribbon(g,fn,mat,m,n,u0=0){
 const a=[]
 for(let j=0;j<=n;j++){
   const r=[]
   for(let i=0;i<=m;i++)r.push(fn(2*i/m-1,j/n))
   a.push(r)
 }
 const v=a.map((row,j)=>row.map((p,i)=>{
    const u=sub(row[min(i+1,m)],row[max(i-1,0)])
    const v=sub(a[min(j+1,n)][i],a[max(j-1,0)][i])
    return {p,n:norm(cross(u,v)),st:[u0+i/m,j/n]}
 }))
 for(let j=0;j<n;j++)for(let i=0;i<m;i++){
   const a=v[j][i],b=v[j][i+1],c=v[j+1][i+1],d=v[j+1][i]
   g.face(a.p,b.p,c.p,d.p,mat,[a.n,b.n,c.n,d.n],[a.st,b.st,c.st,d.st])
 }
}

// A spadix bends towards one side, well clear of the folded sheath.
// This is not a solid cylinder. Its scales occur in two opposing
// spirals and the pale, unopened florets collect near the tip.
function spadix(g,o,b,a,c,size,cream,mat){
 const h=size*(cream?.627:.491)
 const wire=t=>plus(plus(plus(o,b,h*t),c,h*(.093+.429*t+.307*t*t)),a,h*(.044*t+.073*t*t))
 const r=(cream?.064:.044)*size
 const p=wire(.07)
 g.rod(plus(o,b,-size*.013),p,r*.694,cream?pod:calyx,9)
 const tangent=norm(sub(wire(1),wire(0)))
 const x=norm(cross(a,tangent)),y=cross(tangent,x)
 const body=(u,t)=>{
    const f=(1.11-.38*t)*sqrt(max(.001,(1.-pow(t,14))))
    return plus(wire(.049+.951*t),radial(x,y,PI*u),r*f)
 }
 ribbon(g,body,mat,10,8,2)
}

function flowers(g,beds,survey){
 let serial=0
 const rng=pseudo(490037)
 const between=(a,b)=>a+(b-a)*rng()
 const pick=list=>list[Math.floor(rng()*list.length)]
 function stalk(p,angle,d,h,w){
   const b=offset(p,angle,.076*d,-.017)
   const side=between(-.193,.246),bias=between(-.303,.147)
   const incline=between(.047,.247)
   const points=[],width=[]
   for(let i=0;i<9;i++){
     const t=i/8,s=sin(t*PI)
     points.push(offset(b,angle+side*s,d*(t+.074*s+bias*(2*t-1)*s),h*(t+incline*s)))
     width.push(w*(1.167-.481*t+.067*s))
   }
   g.sweep(points,width,tone(stem,between(.838,1.147)),6)
   return points.at(-1)
 }
 function lily(p,q,h,d,size,hues){
   const cream=hues===white
   const end=stalk(p,q,d,h,size*.033)
   const axis=norm(plus(Y,spin(q),.592*d/h))
   g.lathe(end,axis,[[-.017,.029],[-.01,.036],[-.003,.051],[.009,.055],
     [.043,.049],[.062,.032],[.069,0]].map(([u,r])=>[u*size,r*size]),pod,10)
   const forward=spin(q+between(-.872,.672))
   const side=cross(Y,forward)
   const bend=between(-.356,.103),twist=between(-.293,.273)
   const b=norm(add(plus(Y,side,twist),mul(forward,bend)))
   const a=norm(cross(b,forward)),c=cross(a,b)
   const skew=between(-.08,.135)
   const w=cream?between(.198,.276):between(.37,.473)
   const flare=between(.154,.36)
   const phase=between(-PI,PI)
   const roll=between(-.261,.182)
   const skin=(u,t)=>{
     const f=abs(u)
     const v=t*t,base=1.-t,edge=pow(f,2.27)
     const width=cream?.073*base+.014+pow(sin(PI*pow(t,.89)),.801)
         :.608*base**4+.013+.879*pow(sin(PI*pow(t,.681)),1.114)
     const lobe=(cream?.043:.178)*pow(base,2.893)*pow(sin(f*2.191),1.365)
     const out=(u*width*w+skew*v+(.052+.071*skew)*sin(PI*t))
     const up=t-lobe+(cream?.047:.067)*f**4*(1.-v)+.019*sin(24.*f+phase)*f*width
     const curl=.079*width*abs(u)+edge*(flare*.704+.134*t)*base*base
     const rib=.011*cos(phase+31.*t-4.*f)*f*width
     const back=curl+v*(roll-.321*base)+.126*v*v+rib+.07*sin(15.*t+phase)*edge*width
     return plus(plus(plus(end,b,size*up),a,size*out),c,size*back)
   }
   ribbon(g,skin,pick(hues),14,17)
   spadix(g,end,b,a,c,size,cream,pick(cream?vanilla:pollen))
 }
 function vinca(p,q,h,d,size){
   const end=stalk(p,q,d,h,size*.057)
   const aim=norm(add(spin(q+between(-.437,.552)),mul(Y,between(.214,1.526))))
   const side=norm(cross(Y,aim)),up=cross(aim,side)
   const core=plus(end,aim,size*.397)
   g.rod(end,core,size*.117,calyx,8,false,size*.138)
   const mat=pick(violet)
   const start=between(0,TAU)
   for(let i=0;i<5;i++){
     const phase=start+i*TAU/5
     const b=radial(side,up,phase),a=radial(side,up,phase-PI*.5)
     const lift=between(.188,.33)
     const vein=(u,t)=>{
       const limb=t+.089-.177*t*u*u
       const width=.017+sqrt(max(.0,t))*(.638-.166*t*t)
       const roll=lift*t+.094*u*t+.173*u*u*t+.105*sin(t*5.213+phase)*t
       return plus(plus(plus(core,b,size*limb),a,size*(u*width+t*t*.227)),aim,size*roll)
     }
     ribbon(g,vein,tone(mat,between(.962,1.038)),5,5,4)
   }
   g.rod(core,plus(core,aim,size*.079),size*.134,spike,8,true,size*.104)
 }
 function fiddle(p,q,h,d,r){
    const end=stalk(p,q,d,h,r*.068)
    const t=spin(q)
    const path=[],width=[]
    const turns=between(1.278,1.653)
    for(let i=0;i<=18;i++){
       const u=i/18,a=TAU*u*turns,f=(1.-.776*u)*r
       const point=plus(plus(end,t,r-f*cos(a)),Y,f*sin(a))
       path.push(point)
       width.push(r*(.07+.081*u-.038*u*u))
    }
    g.sweep(path,width,tone(pod,between(.791,1.04)),6)
    for(let i=5;i<15;i+=2){
       const dir=norm(sub(path[i],plus(end,t,r)))
       g.rod(path[i],plus(path[i],dir,r*.148),r*.127,calyx,5,true,r*.011)
    }
 }
 function cluster(p,r,h,kind,n,origin=PI){
   const s=between(-1.713,1.287)
   for(let i=0;i<n;i++){
     const tag=serial++
     const [rotate=0,rise=0,reach=0]=beds[tag]||[]
     const start=g.current.count
     const turn=origin+1.437*sin(s+i*2.397)+rotate*.001
     const spread=r*between(.328,.873)+reach*.001
     const height=h*between(.794,1.243)+rise*.001
     if(kind==='fern')fiddle(p,turn,height,spread,between(.036,.066))
     else if(kind==='vinca')vinca(p,turn,height,spread,between(.024,.052))
     else lily(p,turn,height,spread,between(.151,.246)*min(1.,h/.646),kind)
     if(survey)survey(tag,p,turn,spread,height,start,g.current.count)
   }
 }
 for(let [i,type,n,height] of [
    [0,'fern',5,.72],[2,white,4,.894],[3,scarlet,3,.671],[4,'fern',4,.722],
    [5,coral,3,.527],[7,'vinca',6,.556],[8,white,4,.921],[9,'fern',6,.583],[10,coral,3,.461]
 ]){
   const [x,z,r,h]=earthenware[i]
   cluster([x,h*.891,z],r*1.241,height,type,n)
 }
 for(let [i,type,n,height] of [
    [0,'vinca',9,.37],[1,scarlet,6,.563],[2,'vinca',6,.396],[3,white,5,.716],
    [4,coral,3,.318],[5,'vinca',9,.387],[6,scarlet,5,.877],[7,'fern',3,.576]
 ]){
    const [,,x,y,z,r]=hoops[i]
    cluster([x,y,z],r*1.114,height,type,n,PI+.397*sin(i))
 }
 for(let [i,[x,z,L,y,d]] of troughs.entries()){
    const row=[coral,'fern',scarlet,white,'fern',white][i]
    const m=Math.round(L/.937)
    for(let j=0;j<m;j++){
       const p=[x-.066,y,z+L*((j+between(.363,.558))/m-.5)]
       cluster(p,d*.592,d*(.787+.293*rng()),j%3===2?'vinca':row,j%3===2?5:3)
    }
 }
}
export function bloom(g,beds=corollas,survey=null){
 g.batch('runners',{noBake:true},()=>flowers(g,beds,survey))
}
