// Local rain film. Positions and velocities are in millimetres and
// seconds. Water is measured in equivalent radius cubed throughout.
// A light drop stays at the contact line until it acquires enough mass
// to overcome pinning. Two colliding drops share both water and momentum.
const H=1/60,N=1024,cap=8192,grid=64,cell=N/grid
const {min,max,floor,sqrt,cbrt}=Math
const wrap=x=>x-N*floor(x/N)
const delta=x=>x-N*Math.round(x/N)
const address=(x,y)=>((floor(y/cell)&63)<<6)|(floor(x/cell)&63)
const volume=r=>r*r*r
const bound=volume(5.42)
const life=2.4
const wetLimit=24576
const ttl=Math.ceil(life/H)
function beads(n){
 const a={}
 for(let key of ['x','y','vx','vy','r','mass','hold','angle','born','marker'])
   a[key]=new Float64Array(n)
 return a
}
export class Runnels{
 constructor(seed=12527,roller=null){
   this.roller=roller
   Object.assign(this,beads(cap))
   this.links=new Int32Array(cap)
   this.buckets=new Int32Array(grid*grid)
   this.track=new Float32Array(wetLimit*6)
   this.seed=seed
   this.reset(0)
 }
 random(){
   this.key=(Math.imul(this.key,1664525)+1013904223)>>>0
   return this.key/4294967296
 }
 reset(wet,seconds=0){
   this.key=(this.seed+15931*Math.floor(seconds/19))>>>0
   this.count=this.moving=this.impacts=this.merges=this.spill=this.removed=0
   this.tail=this.mark=this.next=this.out=this.tick=0
   this.wake?.clear()
   this.first=this.second=0
   this.buckets.fill(-1)
   this.t=seconds
   this.measure=wet
   // On arriving at a window already in the rain, pinned drops and
   // a few moving traces are present before the first new impact.
   const m=wet>0?Math.round(2837*(.133+.867*wet)):0
   for(let j=0;j<m;j++){
      const r=j<49*wet?2.934+1.4*this.random():.637+1.612*this.random()**1.8
      const k=this.add(this.random()*N,this.random()*N,r,.0,j<49*wet?53+109*this.random():0)
      this.born[k]=this.t-.36
   }
   this.roller?.prime(this)
 }
 add(x,y,r,vx,vy){
   if(this.count>=cap){this.spill++;return -1}
   const j=this.count++,v=volume(r)
   this.x[j]=wrap(x);this.y[j]=wrap(y)
   this.vx[j]=vx;this.vy[j]=vy;this.mass[j]=v
   this.r[j]=r;this.marker[j]=1
   this.hold[j]=2.201+1.152*this.random()
   this.angle[j]=6.283185*this.random()
   this.born[j]=this.t
   this.first+=v
   this.impacts++
   return j
 }
 stamp(x,y,dx,dy,r){
   const t=this.track,k=6*this.mark
   t[k]=x;t[k+1]=y;t[k+2]=dx;t[k+3]=dy;t[k+4]=r;t[k+5]=this.tick
   this.mark=(this.mark+1)%wetLimit
   if(this.mark===this.tail)this.tail=(this.tail+1)%wetLimit
 }
 merge(i,j){
   const a=this.mass[i],b=this.mass[j],total=a+b
   const k=b/total
   this.x[i]=wrap(this.x[i]+delta(this.x[j]-this.x[i])*k)
   this.y[i]=wrap(this.y[i]+delta(this.y[j]-this.y[i])*k)
   this.vx[i]+=(this.vx[j]-this.vx[i])*k
   this.vy[i]+=(this.vy[j]-this.vy[i])*k
   if(b>a){
     this.angle[i]=this.angle[j]
     this.hold[i]=this.hold[j]
   }
   this.mass[i]=min(bound,total)
   this.born[i]=min(this.born[i],this.born[j])
   this.out+=total-this.mass[i]
   this.r[i]=cbrt(this.mass[i])
   this.mass[j]=0
   this.marker[i]=1
   this.merges++
 }
 // Moving centres never cross a cell between tests. The lookup wraps
 // on both axes so the height and the slope close around every repeat.
 touch(i){
   const x=this.x[i],y=this.y[i]
   for(let v=-cell;v<=cell;v+=cell)for(let u=-cell;u<=cell;u+=cell){
      for(let j=this.buckets[address(x+u,y+v)];j!==-1;j=this.links[j]){
         if(i===j||this.mass[j]===0)continue
         let a=delta(this.x[i]-this.x[j]),b=delta(this.y[i]-this.y[j])
         const r=.923*(this.r[i]+this.r[j])
         // Project onto the previous tick's relative segment so a
         // fast drop can pick up even a half-millimetre pin.
         if(a*a+b*b>=r*r){
            const u=H*(this.vx[i]-this.vx[j]),v=H*(this.vy[j]-this.vy[i])
            const t=min(1,max(0,(a*u+b*v)/max(.00001,u*u+v*v)))
            a-=t*u;b-=t*v
         }
         if(a*a+b*b<r*r)this.merge(i,j)
      }
   }
 }
 step(wet){
   wet=min(1,max(0,wet))
   this.t+=H
   this.tick++
   this.measure=wet
   const flux=wet*(27+337*wet)
   this.next+=flux*H
   while(this.next>=1){
      this.next--
      const r=.617+1.19*this.random()**1.41+.126*this.random()
      this.add(this.random()*N,this.random()*N,r+(this.random()<.032?1.37:0),0,0)
   }
   const roller=this.roller
   if(roller)roller.meet(this)
   const dry=H*(.069+.227*(1-wet))
   const t=this.t
   const gust=2.17*Math.sin(1.14*t)+.812*Math.cos(5.437*t)
   this.buckets.fill(-1)
   let packed=0,sliding=0
   for(let i=0;i<this.count;i++){
      if(this.mass[i]===0)continue
      let r=this.r[i],s=this.vy[i],u=this.vx[i],x=this.x[i],y=this.y[i]
      let m=this.mass[i]
      const v=this.hold[i],active=Math.abs(s)>1.33?r>v*.528:r>v
      if(active){
         // The trail pins a thinning tail behind the main cap. As the
         // head spends its water it slows, then sticks to the pane.
         const grade=max(.0,r/v-.528)
         const speed=19.7+min(541,352*grade*grade)
         // Behind the moving stagnation line the apparent wind can
         // first halt the descent, then push drops back up the rake.
         const push=roller&&y<619?roller.pressure:0
         const terminal=speed*(1-1.967*push)
         const a=this.angle[i]
         s+=(terminal-s)*.172
         const yaw=.036*gust+.113*Math.sin(.049*y+a)+.12*Math.cos(.094*x+.32*a)
         const drift=roller?(y<619?(x-512)*.00057*push:roller.shear):0
         u+=.232*(yaw*s+drift*speed-u)
         const dx=u*H,dy=-s*H
         const kept=max(.0,m-min(m,.01147*r*r*(roller?Math.hypot(s,u):s)*H))
         const trail=min(2.181,.373*r)
         this.stamp(x,y,dx,dy,trail)
         this.second+=m-kept
         x=wrap(x+dx);y=wrap(y+dy)
         m=kept
         this.marker[i]=1
         sliding++
      }else{s=0;u=0}
      let evap=r*dry
      if(r<.445||m-evap<.088){
         this.out+=m
         continue
      }
      this.out+=evap
      m-=evap
      const k=packed++
      this.r[k]=cbrt(m)
      this.x[k]=x;this.y[k]=y
      this.mass[k]=m;this.vx[k]=u;this.vy[k]=s
      if(k!==i){
         this.angle[k]=this.angle[i]
         this.hold[k]=v;this.born[k]=this.born[i];this.marker[k]=this.marker[i]
      }
      const ptr=address(x,y)
      this.links[k]=this.buckets[ptr]
      this.buckets[ptr]=k
   }
   this.count=packed
   this.moving=sliding
   for(let i=0;i<packed;i++)if(this.marker[i]&&this.mass[i]>0){
      this.marker[i]=0
      this.touch(i)
   }
   while(this.tail!==this.mark&&this.tick-this.track[this.tail*6+5]>=ttl)this.tail=(this.tail+1)%wetLimit
 }
 // The sampled height field is a max envelope of rounded caps and
 // tapered wakes. Its byte values are heights at 0.024 mm per step.
 paint(field){
   const size=sqrt(field.length),mask=size-1,scale=size/N
   field.fill(0)
   if(this.wake?.size!==size)this.wake=new Trace(size)
   this.wake.write(this,field)
   for(let j=0;j<this.count;j++){
      if(!this.mass[j])continue
      // Give a new impact a brief low, wide footprint before surface
      // tension collects it. Stretch mainly upstream while sliding.
      const age=min(1,(this.t-this.born[j])*15.4)
      const r=this.r[j]
      const a=.23*min(1,Math.abs(this.vy[j])*.005),sign=this.vy[j]<0?-1:1
      const pulse=1+.207*(1-age)
      const width=max(r*scale*pulse*(1-a*.473),.69)
      const height=max(.71,r*scale*(.948+1.52*a)*pulse)
      const amplitude=min(249,41.667*r*(.63+.364*age)*(1-.12*a))
      const x=this.x[j]*scale-.5,y=this.y[j]*scale-.5+.677*a*height*sign
      const shift=min(.317,max(-.317,sign*this.vx[j]/(33+Math.abs(this.vy[j]))))
      const lo=floor(y-height)+1,hi=floor(y+height)
      const span=width+Math.abs(shift)*height
      const left=floor(x-span)+1,right=floor(x+span)
      for(let k=lo;k<=hi;k++){
         const b=(k-y)/height,u=1.-b*b
         if(u<=0)continue
         const centre=x-(k-y)*shift
         const across=1/(width*width*max(.64,1-.862*a*b*sign))
         for(let i=left;i<=right;i++){
            const d=i-centre,q=u-d*d*across
            if(q<=0)continue
            const at=(k&mask)*size+(i&mask)
            const h=amplitude*(.687*q+.313*sqrt(q))
            if(h>field[at])field[at]=h
         }
      }
   }
   return field
 }
 budget(){
    let mass=0
    for(let k=0;k<this.count;k++)mass+=this.mass[k]
    const gap=mass+this.out+this.second+this.removed-this.first
    return {count:this.count,moving:this.moving,track:(this.mark-this.tail+wetLimit)%wetLimit,
       rejected:this.spill,arrivals:this.impacts,merges:this.merges,liquid:mass,drained:this.out,
       deposited:this.second,intercepted:this.removed,input:this.first,error:Math.abs(gap)}
 }
}

// Rasterise the new millimetres of a thread once. Keep the tick of
// deposition and its original thickness for each covered texel. No
// full-size per-frame aging pass on an otherwise nearly dry pane.
// Pinches recede at a constant rate in sqrt(thickness). This makes
// envelope comparisons independent of paint frequency. If a fresher
// trace loses here, it can never overtake the thicker one later.
const recession=sqrt(64)/ttl
const widths=Float32Array.from({length:256},(_,i)=>sqrt(i))
function depthAt(mark,tick){
   return widths[mark&255]-((tick-(mark>>8))&255)*recession
}
class Trace{
 constructor(size){
    this.size=size
    this.bits=new Uint16Array(size*size)
    this.list=new Uint32Array(min(65536,size*size))
    this.clear()
 }
 clear(){
    this.bits.fill(0)
    this.last=-1;this.written=this.n=0
 }
 add(at){
    if(this.n===this.list.length){
       const more=new Uint32Array(this.list.length*2)
       more.set(this.list);this.list=more
    }
    this.list[this.n++]=at
 }
 write(sim,field){
    const size=this.size,mask=size-1,scale=size/N
    const bits=this.bits,t=sim.tick
    // A valid mark is <144 ticks old. A large seek bootstraps from
    // the live segment queue before the byte counter can wrap.
    if(t-this.last>256-ttl)this.clear()
    const trail=sim.track
    for(let i=this.last<0?sim.tail:this.written;i!==sim.mark;i=(i+1)%wetLimit){
       const j=i*6,frame=trail[j+5]
       const x=trail[j]*scale-.5,y=trail[j+1]*scale-.5
       const u=trail[j+2]*scale,v=trail[j+3]*scale
       const r=max(.588,trail[j+4]*scale*1.099),rr=r*r
       const weight=26.917*trail[j+4]
       const low=floor(min(y,y+v)-r)+1,high=floor(max(y,y+v)+r)
       const left=floor(min(x,x+u)-r)+1,right=floor(max(x,x+u)+r)
       const speed=1/max(.00001,u*u+v*v)
       for(let k=low;k<=high;k++)for(let b=left;b<=right;b++){
          const a=min(1,max(0,((b-x)*u+(k-y)*v)*speed))
          const dx=b-(x+u*a),dy=k-(y+v*a)
          const q=dx*dx+dy*dy
          if(q>=rr)continue
          const value=Math.round(weight*(1.-q/rr))
          if(!value)continue
          const at=(k&mask)*size+(b&mask)
          const old=bits[at]
          if(!old)this.add(at)
          else if(widths[value]<=depthAt(old,frame))continue
          bits[at]=((frame&255)<<8)+value
       }
    }
    this.last=t;this.written=sim.mark
    let n=0
    for(let i=0;i<this.n;i++){
       const at=this.list[i],mark=bits[at]
       const width=depthAt(mark,t)
       if(width<=0){bits[at]=0;continue}
       this.list[n++]=at
       field[at]=Math.round(width*width)
    }
    this.n=n
 }
}
