// Indigo engineer's jacket. The chair profile was used to drape the
// body offline. The sleeve caps use those same shoulder points, and the
// yoke, centre seam, button fly and collar follow the settled fabric.
import {M,colour,tone} from './material.js'
import {PI,TAU,plus,mul,sub,cross,norm,blend} from './casting.js'
import {net} from './textile.js'
import {jacket} from './pattern.js'
import {deskSeat} from './floorplan.js'
const {min,max,cos,sin,exp,floor}=Math
const twill=colour(M.twill,0x355065)
const fold=colour(M.twill,0x233748)
const pale=colour(M.twill,0x495956)
const black=colour(M.cork,0x182327)
const edge=colour(M.cork,0x1c2c32)
const pickle=tone(M.bronze,.721)
const both=[-1,1]
const h=t=>min(1,max(0,t))
const soft=t=>h(t)**2*(3-2*h(t))
const squash=x=>exp(-x*x)
function seam(g,pts,width=.0018,mat=edge){
 g.sweep(pts,width,mat,5)
}
function tack(g,p,n,r=.0078){
 g.lathe(p,n,[[-.0021,.0012],[.001,.0025],[.0021,r*.97],
    [.0036,r],[.0049,r*.91],[.0051,r*.71],[.0044,r*.68],[.0043,0]],pickle,10)
 g.rod(plus(p,n,.0042),plus(p,n,.0047),r*.312,black,8,true)
}
// Evaluate between weave points for seam allowances and facing strips.
function yard(row,i,j){
 const {nx,ny}=row
 i=min(nx,max(0,i));j=min(ny,max(0,j))
 const u=floor(i),v=floor(j)
 const at=f=>blend(blend(f(u,v),f(u+1,v),i-u),blend(f(u,v+1),f(u+1,v+1),i-u),j-v)
 return [at(row.p),norm(at(row.n))]
}
function body(g,cut){
 const {p,n,nx,ny}=cut
 const uv=(i,j)=>[.538*i/nx,1.322*j/ny]
 const at=g.current.count
 g.current.options.net={nx,ny,at}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const q=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]]
   const mat=j<2||j>ny-3||j>55&&i>17&&i<20?fold:twill
   g.face(...q.map(a=>p(...a)),mat,q.map(a=>n(...a)),q.map(a=>uv(...a)))
 }
 if(g.current.count-at!==nx*ny)throw Error('Open cut in jacket body')
 function crossSeam(m,dye,r=.0018){
    seam(g,Array.from({length:nx+1},(_,i)=>plus(p(i,m),n(i,m),r*.34)),r,dye)
 }
 crossSeam(0,black,.0031)
 crossSeam(ny,black,.0031)
 crossSeam(2,pale)
 crossSeam(90,pale)
 crossSeam(41,edge,.0029)
 crossSeam(42,pale,.0019)
 const running=(i,a,b,r,mat)=>seam(g,Array.from({length:b-a+1},(_,k)=>plus(p(i,k+a),n(i,k+a),r*.37)),r,mat)
 running(19,0,41,.0026,edge)
 running(20,0,41,.0013,pale)
 running(18,56,92,.0021,pale)
 running(20,57,92,.002,edge)
 for(let j=61;j<=89;j+=7)tack(g,p(19,j),n(19,j))
 // A narrow doubled band standing around the neck. The rolled edge
 // turns forward and opens at the top stud.
 const steps=54,top=[],bottom=[],base=[]
 for(let i=0;i<=steps;i++){
    const t=i/steps,v=Math.sin(PI*t)
    const a=19-6.73*cos(PI*t)-.571*v
    const b=59.23-10.113*v+.891*(t-.5)
    const [mount,n]=yard(cut,a,b)
    const p=plus(mount,n,.0034)
    const a0=cos(PI*t)
    const lift=soft((v-.125)/.85)
    const q=[.003-.117*a0+.003*sin(t*18),.921+.087*soft(v/.589)+.009*t-.011*soft((v-.656)/.344),-.175-.143*lift]
    const r=[.002-.133*a0+.006*sin(t*17),.884+.112*soft(v/.482)+.009*t-.051*soft((v-.699)/.301),-.148-.201*lift]
    top.push(q)
    base.push(p)
    bottom.push(r)
 }
 function band(a,b,mat){
   const axis=(row,i)=>sub(row[min(steps,i+1)],row[max(0,i-1)])
   const v=(row,i,y)=>{
      const n=norm(cross(axis(row,i),sub(b[i],a[i])))
      return {p:row[i],n,uv:[.439*i/steps,y]}
   }
   for(let i=0;i<steps;i++){
     const q=[v(a,i,0),v(a,i+1,0),v(b,i+1,.061),v(b,i,.061)]
     g.face(...q.map(t=>t.p),mat,q.map(t=>t.n),q.map(t=>t.uv))
   }
 }
 band(base,top,fold)
 band(top,bottom,pale)
 seam(g,top,.0026,twill)
 seam(g,base,.0038,fold)
 seam(g,bottom,.0027,fold)
 // Chest pocket with reinforced corners and a peaked flap.
 const line=Array.from({length:9},(_,i)=>i+21)
 function stitch(i,j,lift){
   const [p,n]=yard(cut,i,j)
   return plus(p,n,lift)
 }
 const lip=62,hem=70
 g.current.options.extraNets=[{at:g.current.count,nx:8,ny:8}]
 for(let j=lip;j<hem;j++)for(let i=21;i<29;i++){
   const q=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]]
   g.face(...q.map(a=>stitch(...a,.0034)),twill,q.map(a=>n(...a)),q.map(a=>uv(...a)))
 }
 for(let i of [21,29]){
   seam(g,line.map(j=>stitch(i,j-21+lip,.0039)),.0014,pale)
 }
 const end=i=>64.67-.311*Math.abs(i-25)
 seam(g,line.map(i=>stitch(i,hem,.0036)),.0017,pale)
 for(let i=21;i<29;i++){
    const q=[[i,lip],[i,end(i)],[i+1,end(i+1)],[i+1,lip]]
    g.face(...q.map(a=>stitch(...a,.0068)),fold,q.map(a=>yard(cut,...a)[1]),q.map(a=>uv(...a)))
 }
 for(let j of [i=>lip,end])seam(g,line.map(i=>stitch(i,j(i),.0068)),.0018,pale)
 tack(g,stitch(25,63.81,.0068),cut.n(25,64),.0065)
}
function armhole(cut,s,k){
 const x=s<0?0:cut.nx
 const base=s<0?34:37
 if(k<=34)return cut.p(x,base+k)
 return blend(cut.p(x,base+34),cut.p(x,base),(k-34)/6)
}
// Both sleeves meet the body at a complete set-in seam. A soft crease
// runs across each empty elbow. The cuffs are double thickness and
// open at the wrist, with a much darker inner facing.
const around=40,along=37
export function sleeveSet(cut,s){
 const rings=[]
 const low=s===1?.289:.33
 for(let j=0;j<=along;j++){
   const row=[],u=j/along,d=1-(1-h(u/.268))**1.87
   for(let k=0;k<around;k++){
      const a=armhole(cut,s,k)
      const phi=TAU*(k-17)/around
      const t=phi+.319*s*u+.17*sin(phi*2+.914)*u
      const b=sin(t),c=cos(t)
      const cap=.97+(low-.97)*u+(a[1]-.97)*(1-u)**2.37
      const curve=u-.476+.052*b+.047*s
      const wrinkle=squash(curve/.184)*(.0052*sin(63*curve+s*2.5)+.00216*sin(97*curve))
      const pleat=.0031*sin(5*t+2.16*u)+.0022*sin(7*t+9*u)
      const fold=(1.-soft((u-.84)/.104))*(wrinkle+pleat)
      const reach=s<0?.293:.324
      const centre=reach+.024*squash((u-.113)/.175)+.014*sin(u*4.174)+.006*soft(u/.25)
      const back=s<0?-.258+.069*u:-.277-.054*u
      const column=back+.029*sin(u*6.136+.77*s)+.008*c
      const wr=soft((u-.617)/.317)
      const rx=.03-.014*wr+.013*squash((u-.114)/.113)+fold
      const rz=.086-.03*wr+.009*squash((u-.165)/.113)+fold
      let x=s*(centre+rx*c)
      let z=column+rz*b
      const y=cap+d*(.0095*cos(phi+u*3.91)+wrinkle*.227)
      row.push([a[0]+d*(x-a[0]),y,a[2]+d*(z-a[2])])
   }
   rings.push(row)
 }
 const p=(k,j)=>rings[min(along,max(0,j))][(k+around)%around]
 const normals=rings.map((row,j)=>row.map((a,k)=>{
   const du=sub(p(k+1,j),p(k-1,j)),dv=sub(p(k,j+1),p(k,j-1))
   return mul(norm(cross(du,dv)),s)
 }))
 const n=(k,j)=>normals[min(along,max(0,j))][(k+around)%around]
 return {p,n,nx:around,ny:along}
}
// A two-colour sleeve flash carries the seal on the lintel. Map it
// onto the bent elbow in surface coordinates, retaining the full
// curvature under the cloth binding, stitches and two bars of braid.
function flash(g,set){
 const gold=colour(M.cork,0xb3935e)
 const dark=colour(M.cork,0x1a2324)
 const spot=(u,v,lift=.0033)=>{
   const [p,n]=yard(set,17.1-2.975*u,10.15-2.454*v)
   return {p:plus(p,n,lift),n,uv:[(227+153*u)/4096,1-(224-153*v)/4096]}
 }
 const N=38
 const point=(i,j)=>spot(j*.25*cos(TAU*i/N),j*.25*sin(TAU*i/N))
 const piping=[]
 for(let i=0;i<N;i++){
   for(let j=0;j<4;j++){
     const q=[point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j)]
     g.face(...q.map(t=>t.p),M.chart,q.map(t=>t.n),q.map(t=>t.uv))
   }
   piping.push(point(i,4).p)
 }
 piping.push(piping[0])
 seam(g,piping,.0024,dark)
 seam(g,Array.from({length:N+1},(_,i)=>spot(.986*cos(TAU*i/N),.986*sin(TAU*i/N),.005).p),.00092,gold)
 for(let j=0;j<2;j++){
   const cap=[],base=[]
   for(let i=-8;i<=8;i++){
     const x=i/9,y=-1.289-.288*j-.35*Math.abs(x)
     cap.push(spot(x,y))
     base.push(spot(x,y-.168))
     if(i===-8)continue
     const q=[cap.at(-2),base.at(-2),base.at(-1),cap.at(-1)]
     g.face(...q.map(t=>t.p),gold,q.map(t=>t.n))
   }
   seam(g,base.map(t=>t.p),.0016,dark)
   seam(g,cap.map(t=>t.p),.0012,dark)
 }
}
function sleeve(g,cut,s){
 const {p,n,nx,ny}=sleeveSet(cut,s)
 const uv=(k,j)=>[.473*k/nx,.65*j/ny]
 // Roll the continuous sleeve light chart with its long edge across
 // the sheet. Its top and bottom rows share the same underarm seam.
 const at=g.current.count
 g.current.options.extraNets.push({nx:ny,ny:nx,at,loop:true})
 for(let k=0;k<nx;k++)for(let v=0;v<ny;v++){
    const j=s<0?ny-1-v:v
    let pts=[[k,j],[k+1,j],[k+1,j+1],[k,j+1]]
    if(s<0)pts.reverse()
    const mat=j===0||j>=ny-3?fold:k===29?tone(twill,.898):twill
    g.face(...pts.map(q=>p(...q)),mat,pts.map(q=>n(...q)),pts.map(q=>uv(...q)))
 }
 if(g.current.count-at!==nx*ny)throw Error('Broken sleeve')
 for(let k=0;k<nx;k++){
      const A=(k,d)=>plus(p(k,ny-d),n(k,ny-d),-.0021)
      const edge=[p(k,ny),p(k+1,ny),A(k+1,0),A(k,0)]
      g.face(...(s>0?edge.reverse():edge),twill)
      for(let d=0;d<4;d++){
         const inside=[A(k,d),A(k+1,d),A(k+1,d+1),A(k,d+1)]
         g.face(...(s>0?inside:inside.reverse()),black)
      }
 }
 function hoop(j,r,c){
   seam(g,Array.from({length:nx+1},(_,k)=>p(k,j)),r,c)
 }
 hoop(0,.003,fold)
 hoop(ny-3,.0027,pale)
 hoop(ny-1,.0018,pale)
 hoop(ny,.0028,edge)
 seam(g,Array.from({length:ny+1},(_,j)=>p(10,j)),.0021,pale)
 if(s===1)flash(g,{p,n,nx,ny})
 for(let k of [8,13])tack(g,p(k,ny-2),n(k,ny-2))
 return {p,n,nx,ny}
}
export function workCoat(g){
 const [x,y,z,yaw]=deskSeat
 g.batch('twill',{sampling:1.36},()=>g.yaw([x,y,z],yaw*PI/180,()=>{
    const cut=net(jacket)
    body(g,cut)
    for(let s of both)sleeve(g,cut,s)
 }))
}
