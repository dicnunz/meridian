// Small waves over the hydrology plate. A rolling window is anchored to
// the same 31.25 mm grid as the wet stone. Recentring translates both
// time levels, with no resampling. Displacement is in millimetres.
import {poolSurvey,weeps} from './seepage.js'
const {width:W,height:H,resolution:P}=poolSurvey
const {round,abs,cos,sin,exp,max,min,floor,ceil}=Math
const saturate=a=>min(1,max(0,a))
const smooth=t=>{t=saturate(t);return (3-2*t)*t*t}
export const rate=48
export function arrival(drop,index){
 return drop.period*(index+.113*sin(19.418*index+2.143*drop.id)+.037*cos(1.597*index+drop.id))+drop.shift
}
// A fraction of the time between drops is spent poised at the lip.
// The crossing time includes the fall in standard gravity.
export function pulses(drop,a,b,fn){
 const lo=ceil((a-drop.shift)/drop.period-.151)||0
 const hi=floor((b-drop.shift)/drop.period+.151)
 for(let index=lo;index<=hi;index++){
   const t=arrival(drop,index)
   if(t>a&&t<=b)fn(drop,t,index)
 }
}
function scroll(data,n,dx,dz){
 const border=abs(dx)
 if(border>=n||abs(dz)>=n)return data.fill(0)
 if(dz>0){data.copyWithin(0,dz*n,n*n);data.fill(0,(n-dz)*n)}
 if(dz<0){data.copyWithin(-dz*n,0,(n+dz)*n);data.fill(0,0,-dz*n)}
 if(dx)for(let j=0;j<n;j++){
   const i=j*n
   if(dx>0){data.copyWithin(i,i+dx,i+n);data.fill(0,i+n-dx,i+n)}
   else {data.copyWithin(i-dx,i,i+n+dx);data.fill(0,i,i-dx)}
 }
}
export class RippleField {
 constructor(pixels,n=288){
   if(pixels.length!==4*W*H)throw Error('Wet floor survey size')
   this.pixels=pixels
   this.size=n
   const N=n*n
   this.current=new Float32Array(N)
   this.previous=new Float32Array(N)
   this.tension=new Float32Array(N)
   this.cells=new Int32Array(N)
   this.until=new Uint32Array(N)
   this.step=0
   this.slope=new Uint8Array(4*N).fill(128)
   this.count=0
   this.last=null
   this.left=0;this.top=0
   this.live=0;this.time=0;this.weather=-1
   this.mix=0;this.queued=[];this.kicks=[]
   this.revision=0
   this.fall=(d,t)=>this.drop(d,t)
   this.nearby=[]
 }
 // This is the same pair of texture coordinates and the same linear
 // sampler as the shader. A boot can straddle a dry and a flooded tile.
 sample(x,z,storm=0){
   const a=W*.5+P*x-.5,b=H*.5+P*z-.5
   const i=floor(a),j=floor(b)
   if(i<0||j<0||i>=W-1||j>=H-1)return 0
   const k=(i+j*W)*4,m=k+W*4
   const dx=a-i,dz=b-j
   const data=this.pixels
   const read=s=>data[s]+(data[s+2]-data[s])*storm
   return ((read(k)*(1-dx)+read(k+4)*dx)*(1-dz)+(read(m)*(1-dx)+read(m+4)*dx)*dz)/255
 }
 wet(x,z,storm){
   return smooth((this.sample(x,z,storm)-.428)/.13)
 }
 sole(x,z,angle,side,t,speed,storm){
   const s=sin(angle),c=cos(angle)
   const heel=this.wet(x-s*.084,z+c*.084,storm),toe=this.wet(x+s*.077,z-c*.077,storm)
   const wet=max(heel,toe)
   if(wet<.015)return 0
   const power=min(1,.416+.127*speed)
   if(this.kicks.length>=8)this.kicks.shift()
   this.kicks.push({x,z,s,c,t,side,power:power*wet,speed})
   if(this.queued.length>24)this.queued.splice(0,2)
   this.queued.push({x:x-s*.083+.011*side*c,z:z+c*.083+.011*side*s,t,s,c,radius:.057,amp:power*heel*2.79},
      {x:x+s*.058-.007*side*c,z:z-c*.058-.007*side*s,t:t+min(.092,.269/(3+speed)),s,c,radius:.076,amp:power*toe*3.31})
   return wet
 }
 locate(x,z,storm,reset=false){
   // Reuse the same pixels for every orientation and camera height.
   const n=this.size
   const left=round(x*2)*16+W/2-n/2,top=round(z*2)*16+H/2-n/2
   const quant=round(storm*96)/96
   if(reset){this.current.fill(0);this.previous.fill(0);this.until.fill(0);this.live=0}
   else if(this.left===left&&this.top===top&&this.weather===quant)return false
   else if(left!==this.left||top!==this.top){
     scroll(this.current,n,left-this.left,top-this.top)
     scroll(this.previous,n,left-this.left,top-this.top)
     scroll(this.until,n,left-this.left,top-this.top)
     // Expire a pulse moving off an edge. Without clearing the single
     // guard cell a wave could be frozen there until walking back.
     for(let data of [this.previous,this.current,this.until]){
       data.fill(0,0,n)
       data.fill(0,n*(n-1))
       for(let j=1;j<n-1;j++)data[j*n]=data[j*n+n-1]=0
     }
   }
   this.left=left;this.top=top;this.weather=quant
   this.nearby=weeps.filter(d=>abs(d.x-x)<(n/2-4)/P&&abs(d.z-z)<(n/2-4)/P)
   const C=this.current,V=this.previous,Q=this.tension,I=this.cells,D=this.pixels
   Q.fill(0)
   let active=0
   for(let b=1;b<n-1;b++){
     const j=top+b
     if(j<0||j>=H)continue
     for(let a=1;a<n-1;a++){
       const i=left+a,l=a+b*n
       if(i<0||i>=W)continue
       const k=(i+j*W)*4
       const d=(D[k]+(D[k+2]-D[k])*quant)/255
       if(d<.421){C[l]=V[l]=0;this.until[l]=0;continue}
       // Approximated gravity/capillary wave speed grows with depth.
       // At 48 Hz even the deepest puddle stays below the CFL bound.
       const depth=saturate((d-.421)*2.42)
       Q[l]=.023+.182*depth
       if(this.until[l])I[active++]=l
     }
   }
   this.count=active
   return true
 }
 press(x,z,s,c,radius,amp){
   const n=this.size,rx=P*x+W/2-this.left-.5,rz=P*z+H/2-this.top-.5
   const size=P*radius
   const r=ceil(size*2.12)
   if(rx<1||rz<1||rx>=n-1||rz>=n-1||amp<.001)return
   const a=max(1,round(rx)-r),b=min(n-2,round(rx)+r)
   const l=max(1,round(rz)-r),u=min(n-2,round(rz)+r)
   const stride=radius>.052?.749:1
   const C=this.current,T=this.tension
   for(let j=l;j<=u;j++)for(let i=a;i<=b;i++){
     const k=i+j*n
     if(!T[k])continue
     const dx=(i-rx)/size,dz=(j-rz)/size
     const f=(s*dx-c*dz)*stride,h=c*dx+s*dz
     const rr=(f*f+h*h)*1.826
     // Equal-volume hollow and crown. The velocity kick is limited at
     // the advancing shore, so steps on moist stone do not make a lake.
     const eta=amp*exp(-rr)*(rr-1)*min(1,8.57*T[k])
     C[k]+=eta
   }
   // Reserve the domain reached before damping takes the packet
   // beneath 1/256 of a slope code. Other puddles sleep, including on
   // a rainy day when most of the stone may be carrying standing water.
   const radius2=radius>.052?37:28,k2=radius2*radius2
   const xmin=max(1,round(rx)-radius2),xmax=min(n-2,round(rx)+radius2)
   const zmin=max(1,round(rz)-radius2),zmax=min(n-2,round(rz)+radius2)
   const until=this.until,I=this.cells,end=this.step+ceil(2.65*rate)
   let count=this.count
   for(let j=zmin;j<=zmax;j++){
     const limit=k2-(j-rz)*(j-rz)
     for(let i=xmin;i<=xmax;i++){
       const k=i+j*n
       if(!T[k]||(i-rx)*(i-rx)>limit)continue
       if(!until[k])I[count++]=k
       until[k]=end
     }
   }
   this.count=count
   this.live=ceil(2.65*rate)
 }
 drop(d){
   this.press(d.x,d.z,0,1,.044,d.radius*213*min(1,.46+.253*d.y))
 }
 integrate(){
   const n=this.size,I=this.cells,Q=this.tension,A=this.current,B=this.previous
   // Free-surface waves. Use one flux per face and the shallower
   // neighbour's conductance. A dry edge reflects instead of leaking.
   for(let j=0;j<this.count;j++){
     const k=I[j],a=A[k],q=Q[k]
     const flux=(A[k-1]-a)*min(q,Q[k-1])+(A[k+1]-a)*min(q,Q[k+1])
       +(A[k-n]-a)*min(q,Q[k-n])+(A[k+n]-a)*min(q,Q[k+n])
     const drag=.903+.251*q
     B[k]=min(5.4,max(-5.4,a*.9992+(a-B[k])*drag+flux))
   }
   this.current=B;this.previous=A
   this.step++;this.live--
   if((this.step&15)===0||!this.live){
     const active=this.until,D=this.slope
     let count=0
     for(let j=0;j<this.count;j++){
       const k=I[j]
       if(active[k]>this.step){I[count++]=k;continue}
       active[k]=0;A[k]=B[k]=0
       const t=4*k
       D[t]=D[t+1]=D[t+2]=D[t+3]=128
     }
     this.count=count
   }
 }
 encode(){
   const n=this.size,I=this.cells,A=this.current,B=this.previous,Q=this.tension,D=this.slope
   // Adjacent time levels in RG and BA. Interpolation between them is
   // left to the display refresh, including high refresh rate screens.
   for(let j=0;j<this.count;j++){
     const k=I[j],t=4*k
     const l=Q[k-1]===0?k:k-1,r=Q[k+1]===0?k:k+1,u=Q[k-n]===0?k:k-n,v=Q[k+n]===0?k:k+n
     D[t]=min(255,max(0,((A[l]-A[r])*31+128.5)|0))
     D[t+1]=min(255,max(0,((A[u]-A[v])*31+128.5)|0))
     D[t+2]=min(255,max(0,((B[l]-B[r])*31+128.5)|0))
     D[t+3]=min(255,max(0,((B[u]-B[v])*31+128.5)|0))
   }
 }
 update(x,z,t,storm,preRoll=false){
   for(let j=this.kicks.length-1;j>=0;j--){
     const age=t-this.kicks[j].t
     if(age>.62||age<-.15)this.kicks.splice(j,1)
   }
   if(abs(x)>12.71||abs(z)>27.11){this.last=null;this.live=0;this.queued.length=0;return false}
   const now=floor(t*rate),last=this.last
   const reset=last==null||now<last||now-last>15
     ||abs(this.left+this.size/2-(x*P+W/2))>=this.size
     ||abs(this.top+this.size/2-(z*P+H/2))>=this.size
   const before=(reset?now-(preRoll?58:1):last)
   const dirty=this.locate(x,z,storm,reset)
   this.mix=t*rate-now
   for(let tick=before+1;tick<=now;tick++){
     const lo=(tick-1)/rate,hi=tick/rate
     for(let drop of this.nearby)pulses(drop,lo,hi,this.fall)
     for(let j=this.queued.length-1;j>=0;j--){
        const q=this.queued[j]
        if(q.t>hi+.5){this.queued.splice(j,1);continue}
        if(q.t>hi)continue
        if(q.t>=lo-.178)this.press(q.x,q.z,q.s,q.c,q.radius,q.amp)
        this.queued.splice(j,1)
     }
     if(this.live>0){
       this.integrate()
       if(this.live===0){this.current.fill(0);this.previous.fill(0)}
     }
   }
   this.last=now
   if(dirty)this.slope.fill(128)
   if(!this.live)return false
   if(dirty||now!==before){
      this.encode()
      this.revision++
   }
   return true
 }
}
