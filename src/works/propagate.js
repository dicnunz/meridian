// Propagation benches along the afternoon light. Relative ages and
// exposure determine the size, inclination, colour and fall of a leaf.
// Curved petioles are swept all the way out to the scanned blade.
import {X,Y,Z,PI,TAU,add,mul,norm,plus,sub,dot,mag,radial,blend,pseudo} from './casting.js'
import {shoots,fineShoots} from './spring.js'
import {M,colour,tone} from './material.js'
import {troughs,earthenware,hoops} from './beds.js'

const {sin,cos,max,min,sqrt,abs,atan2,round,floor}=Math
const turn=PI*(3-sqrt(5))
const spin=q=>radial(X,Z,q)
const stroke=(v,d)=>plus(v,Y,d)
const offset=(o,t,r,h=0)=>stroke(plus(o,spin(t),r),h)
const arc=(p,q,r,t)=>blend(blend(p,q,t),blend(q,r,t),t)
const green=[0x44501e,0x495723,0x41551e,0x515b28,0x5b6523,0x7b7834].map(h=>colour(M.cork,h))
const purple=colour(M.cork,0x6e3e2a),vein=colour(M.cork,0x495731)
const dry=colour(M.timber,0x645133)
const prayer=[0,1,2,3],lance=[4,5,6,7,8,9],thirsty=[10,11,12,13,14,15,16]
const olive=[17,18,19,20],fresh=[21,22,25,26,27],old=[23,24],notched=[28,29,30,31]
const warm=[1.27,1.226,.958],cold=[.937,1.145,1.06],spring=[1.342,1.486,1.061]
const pale=[.976,.869,.644],dark=[.912,.986,.861],mist=[.746,.897,.614]

function species(g,small,large,seed,beds,survey,trained){
 let serial=0,pinna=0,edit=0
 const rng=pseudo(seed)
 const between=(a,b)=>a+(b-a)*rng()
 const pick=list=>list[floor(rng()*list.length)]
 const flip=()=>rng()<.5?-1:1
 // The frame at the stem also fixes the handedness of the tangent
 // normals. Rolling this frame lets a heavy blade twist about its rib.
 function blade(root,az,el,len,profile,fall,roll,tint,light=1,width=1,shaft=null){
   if(len<.024||root[1]<.033)return
   const gain=between(.886,1.142)
   const yellow=between(-.123,.104)
   const colour=light*gain
   const specimen=16+pick(profile)+between(.023,.97)
   if(shaft){
      const tag=serial++
      let [foot,elbow,thick,stain]=shaft
      if(survey)survey(tag,foot,elbow,root,thick,az,el,len,fall,roll,width,specimen)
      const choice=beds[tag]
      if(choice){
         if(choice[0]===9999)return
         const [turn,rise,reach,twist,lift,tip,shorter,narrow]=choice
         // Rotate the whole bearing shoot about its base. The leaf
         // itself can incline and roll independently of that bend.
         const c=cos(turn*.001),s=sin(turn*.001)
         const adjust=(p,t)=>{
           const [x,y,z]=sub(p,foot)
           return add(foot,[(c*x-s*z)*(1+reach*.001),y+rise*.001*t,(s*x+c*z)*(1+reach*.001)])
         }
         elbow=adjust(elbow,.68)
         root=adjust(root,1.)
         az+=.001*(turn+twist);el+=.001*lift;roll+=.001*tip
         len*=1+shorter*.001;width*=1+narrow*.001
      }
      stem(foot,elbow,root,thick,stain)
   }else{
      const tag=pinna++
      const next=trained[edit]
      if(next&&next[0]===tag){
         edit++
         const [,angle,lift,twist,scale]=next
         if(angle===9999)return
         az+=angle*.001;el+=lift*.001;roll+=twist*.001
         len*=1+scale*.001
      }
   }
   const c=cos(az),s=sin(az),u=sin(el),v=cos(el),m=cos(roll),a=sin(roll)
   const target=len>.269?large:small
   target.push(...root,len,-s*m-c*u*a,v*a,c*m-s*u*a,width,
     c*v,u,s*v,fall,colour*tint[0]*(1+yellow),colour*tint[1]*(1-.34*yellow),colour*tint[2]*(1-.461*yellow),
     specimen)
 }
 function stem(a,b,c,thick,mat,N=7){
   const list=[],width=[]
   for(let j=0;j<=N;j++){
     const t=j/N
     list.push(arc(a,b,c,t))
     width.push(thick*(1.137-.651*t))
   }
   g.sweep(list,width,mat,thick>.009?6:4)
   return list
 }
 function crown(o,scale,pattern,n,face=0){
   const big=pattern===prayer
   const root=stroke(o,-.021)
   const hue=pick([spring,cold,warm])
   const a0=between(-PI,PI),spin=flip()
   const mainColour=pick(green)
   // Unfurled, low and comparatively horizontal leaves sit outside the
   // smaller upright spires still emerging from the central rosette.
   for(let j=0;j<n;j++){
     const age=(j+rng()*.7)/n
     const a=a0+spin*j*turn+between(-.136,.136)
     // On the jamb side of a sill, new shoots turn into the free air.
     const clear=o[0]>10&&abs(o[2]-round(o[2]/7.2)*7.2)>1.58?min(1.31,face):face
     const q=clear?PI+sin(a)*clear:a
     const aim=between(-.173,.173)
     const broad=big?1:.81
     let s=scale*between(.866,1.062)
     const rx=max(0,cos(q))+.262*abs(sin(q))
     // Conserve space between the back of a plant and the sash.
     if(rx>.001)s=min(s,(10.452-o[0])/(1.23*rx))
     if(s<.231)continue
     const petiole=s*(big?.803:.567)*(.576+.603*age)
     const spread=s*(.091+.292*(1-age))*between(.77,1.324)
     const a1=q+aim
     const height=petiole+between(-.026,.087)
     const foot=offset(root,a1,spread*.18)
     const elbow=offset(root,q,spread*between(.05,.391),height*.688)
     const head=offset(root,a1,spread,height)
     const leafLen=s*(big?.686:.879)*(.942-.354*age**2)*between(.796,1.226)
     let inclination=.191+1.087*age+between(-.203,.334)
     const droop=(1.686-1.21*age)*between(.668,1.287)
     const width=between(.816,1.072)*broad
     const warp=between(-.453,.451)
     const tint=j===0&&rng()<.718?pale:age<.22?dark:age>.711?spring:hue
     const stain=tint===pale?dry:big?(j%4===0?purple:vein):mainColour
     blade(head,q+between(-.194,.216),inclination,leafLen,pattern,droop,warp,tint,.798+.282*age,width,[foot,elbow,max(.0042,.012*s),stain])
   }
   if(big&&scale>.43){
     const top=offset(root,PI+between(-1.291,1.226),.132*scale,.92*scale)
     stem(root,stroke(root,.727*scale),top,.008,mainColour)
     const bud=offset(top,PI,scale*.036,.316*scale)
     // This spear is still tightly rolled. The outer seam rises in a
     // shallow spiral from the narrow neck to the folded tip.
     const size=mag(sub(bud,top)),axis=norm(sub(bud,top))
     const young=tone(mainColour,1.523)
     g.lathe(top,axis,[[-.019,.002],[-.008,.006],[.021,.016*scale],
       [.27*size,.019*scale],[.61*size,.016*scale],[.897*size,.007*scale],[size,.0007],[size,0]],young,10)
     const seam=[],radii=[]
     for(let i=0;i<13;i++){
        const t=i/12
        const r=(.009+.014*sin(PI*t))*(1.-.5*t)*scale
        seam.push(offset(blend(top,bud,t*.963),t*TAU+1.147,r))
        radii.push(.0048*(1.-.777*t))
     }
     g.sweep(seam,radii,tone(young,.813),5)
   }
 }
 // The ascending rachis passes from supple green to brown at its tip.
 // The pinnae grow off the swept segments at alternating stations.
 function fern(base,size,arms,angle=0){
    const anchor=stroke(base,-.014)
    const start=between(0,TAU)
    for(let j=0;j<arms;j++){
       const a=start+j*turn+between(-.172,.214)
       const q=angle?PI+angle*sin(a):a
       const v=(.218+j*.633/arms)
       let scale=size*between(.771,1.287)
       if(cos(q)>0)scale=min(scale,(10.312-base[0])/(cos(q)+.214))
       if(scale<.235)continue
       const turnAt=between(-.291,.291)
       const span=scale*(.592+.287*(1-v)),reach=scale*(.551+.48*v)
       const foot=offset(anchor,q,span*.029)
       const bow=offset(anchor,q,span*.288,reach*1.48)
       const end=offset(anchor,q+turnAt,span,reach*(1.058*v-.216))
       const hue=pick([mist,mist,[.897,1.06,.827],[.73,.915,.851]])
       const n=round(7+scale*9)
       const p=stem(foot,bow,end,scale*.0062,pick(green),n)
       const phase=between(.053,3.17)
       const flatter=between(-.46,.46)
       for(let k=1;k<n;k++){
         const t=k/n
         if(t<.187)continue
         const d=norm(sub(p[k+1],p[k-1]))
         const az=atan2(d[2],d[0])
         const el=Math.asin(d[1])
         const twist=.326*sin(phase+t*4.72)+flatter
         const width=min(.196,scale*(.141+.043*cos(t*5.21-2.628)))*(.439+.67*(1.-t**5))
         for(let s of [-1,1]){
           const a=az+s*(1.439-.433*t+between(-.1,.081))
           const u=.502*el+twist*s+between(-.197,.018)
           const root=s<0?p[k]:blend(p[k],p[k+1],.349)
           const oldTip=k===n-2&&rng()<.21
           blade(root,a,u,width*between(.89,1.231),oldTip?thirsty:olive,
             between(.31,.888),.8*twist+s*(.47-.27*t),oldTip?pale:hue,.777+.196*t,between(.547,.918))
         }
       }
       const d=norm(sub(end,p[n-1]))
       blade(end,atan2(d[2],d[0]),Math.asin(d[1]),min(.142,scale*.09),olive,.274,.061,hue,1,.658)
    }
 }
 // Paired shoots and nodal leaves follow each hanging stem. The first
 // part clears the rolled rim, then its self weight gradually pulls
 // the shoot almost vertical. The individual tips turn towards light.
 function cascade(o,r,q,reach,width,wood,full=true){
   const root=offset(stroke(o,-.016),q,r*.316)
   const elbow=offset(o,q,r*.861,.422*r+.201)
   const bend=offset(o,q,r*1.362,.123)
   const sweep=between(-.481,.517)
   const phase=between(0,TAU)
   const n=round(6+(reach+.21)*8.39)
   const points=[root]
   const radii=[wood]
   const wave=t=>sin(t*8.71+phase)-sin(phase)
   const tail=between(.337,.868)
   for(let j=1;j<=n;j++){
     const t=j/n
     let p
     if(j<=5)p=arc(root,elbow,bend,j/5)
     else {
       const u=(j-5)/(n-5)
       const d=r*1.362+u*.168+wave(t)*.036+.07*sin(u*5.2)
       const y=.123-(reach+.123)*u+.092*sin(u*TAU)*(1.-u)
       p=offset(o,q+sweep*u, d,y)
       p[2]+=.079*cos(phase+t*8.631)+Math.sin(u*5.13+phase)*u*tail*.43
     }
     points.push(p);radii.push(wood*(1.-t*.78))
   }
   g.sweep(points,radii,wood>.006?dry:vein,4)
   const shade=pick([cold,warm,[.946,1.143,.802],[1.126,1.276,.897]])
   const profile=full?notched:fresh
   let current=flip()
   for(let j=2;j<=n;j++){
      const t=j/n
      const p=points[j]
      const a=q+sin(.736*j+phase)*.43
      const height=j<=5?.216:-.279
      const size=width*between(.741,1.186)*(1.-.39*t**3)
      for(let sign of [current,-current]){
        const bearing=a+sign*between(.31,1.237)
        const faded=rng()<.051
        const n=sign===current?p:blend(p,points[j-1],between(.324,.582))
        if(sign!==current&&rng()<.153)continue
        blade(n,bearing,height+between(-.431,.341),size*(sign===current?1:.728),
          faded?(full?thirsty:old):profile,between(.537,1.452),
          sign*between(-.37,1.034),faded?pale:shade,.857+.219*sin(phase+t*1.47),between(.761,.985))
      }
      if(j>6&&j%5===3&&full&&reach>1.13){
         const az=a+current*1.527,v=between(.164,.368)
         const side=offset(p,az,v,-.129)
         const b=offset(p,az,.47*v,.171)
         const q=stem(p,b,side,.0026,vein,4)
         for(let i=1;i<q.length;i++){
            const s=i%2?1:-1
            blade(q[i],az+s*.791,.218-i*.173,width*between(.472,.72),notched,.721,s*.318,shade)
         }
      }
      current*=-1
   }
 }
 return {crown,fern,cascade}
}

export function propagate(g,beds=shoots,survey=null){
 const small=[],large=[]
 const rng=pseudo(5962133)
 const {crown,fern,cascade}=species(g,small,large,143777,beds,survey,beds===shoots?fineShoots:[])
 g.batch('runners',{noBake:true},()=>{
    for(let [i,[x,z,r,h,kind]] of earthenware.entries()){
       const o=[x,h*.888,z]
       if(kind==='shell')crown(o,r*2.637,prayer,r>.351?18:10,2.272)
       if(kind==='fern'){
          fern(o,r*2.22,8+i%4,2.477)
          crown(o,r*1.788,lance,9,2.057)
       }
       if(kind==='ladder')crown(o,r*2.361,lance,15,2.6)
       if(kind==='pearl'){
          fern(o,r*1.861,6,2.56)
          crown(o,r*1.82,prayer,9)
       }
       if(i%2===0){
          const root=offset(o,1.5,.09)
          for(let i=0;i<3;i++)
            cascade(root,r,.9+i*1.71,h*.49,r*.21,.00348,false)
       }
    }
    for(let [i,[,,x,y,z,r,mode]] of hoops.entries()){
       const o=[x,y,z]
       const count=[9,11,8,16,7,8,17,10][i]
       const reach=[1.492,.833,1.99,1.547,1.684,1.948,1.514,1.717][i]
       const long=mode==='pearl'
       if(mode==='fan'){
          fern(o,r*2.134,13)
          crown(o,r*1.543,lance,9)
       }else{
          crown(o,r*(long?1.752:1.891),mode==='butterfly'||long?prayer:lance,13)
          if(i===6||i===3||i===4)fern(stroke(o,.021),r*1.467,6)
       }
       const a=rng()*TAU
       for(let k=0;k<count;k++){
         const t=a+k*TAU/count+rng()*.316
         const u=reach*(k===2?1:.182+.722*rng()**1.316)
         const peak=long?.169:.132
         cascade(o,r,t,u,peak*(.674+.673*rng()),.004+.0037*rng(),k%4!==0&&mode!=='butterfly')
       }
    }
    for(let [i,[x,z,L,y,d]] of troughs.entries()){
       const n=Math.ceil(L/(i===5?.541:.656))
       for(let j=0;j<n;j++){
         const p=[x-.044,y,z+L*((j+.5)/n-.5)]
         const r=d*(.837+.547*rng())
         if((i*2+j)%4===0)fern(p,1.181*r,7,1.548)
         else crown(p,r,((i*2+j)%3&&i!==0)?lance:prayer,11,1.591)
         if(rng()<.744){
            const reach=min([.31,.89,.716,.512,.452,.246][i],.228+rng()*.773)
            const a=PI+1.314*(rng()-.5)
            cascade(p,d*.493,a,reach,.153,.0068,i%2!==0)
            cascade(p,d*.487,a+.462,reach*.533,.091,.0042,i%2===0)
         }
       }
    }
    const foliage=g.current.foliage ||= []
    foliage.push(['reed',new Float32Array(small),'herbarium'],['frond',new Float32Array(large),'herbarium'])
 })
}
