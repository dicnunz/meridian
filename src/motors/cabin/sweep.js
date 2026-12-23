// Two rubber lips in the true plane of the windscreen. The mechanical
// arms, motor sound, collected water and clean swath use one motor phase.
const {acos,cos,sin,atan2,abs,min,max,pow,floor,sqrt,PI,cbrt}=Math
const tau=2*PI
const wrap=r=>r-tau*floor(r/tau)
const clip=x=>min(1,max(0,x))
export const stroke=t=>.029+1.196*pow(.5-.5*cos(t),1.17)
export const lengths=[.657,.718],pivots=[.213,.963]
const bins=20
const meter=1024/1.836
const inside=.377
const w=.0067
const axisX=-.526
const axisY=-.039
const lip=(i,k)=>lengths[i]*(inside+(1-inside)*k)
function segment(i,r){
  return i*bins+min(bins-1,max(0,floor((r/lengths[i]-inside)/(1-inside)*bins)))
}

export class WaterBlade{
 constructor(){
   this.rail=new Float64Array(2*bins)
   this.hose=new Float32Array(2*bins)
   this.clock=-1
   this.phase=0
   this.rate=0
   this.pressure=this.shear=0
   this.first=this.last=this.previous=0
   this.clear()
 }
 clear(){
   this.rail.fill(0)
   this.hose.fill(0)
   this.beaten=this.shed=this.waste=0
   this.tips=this.edges=this.pass=this.strokes=0
 }
 drive(t,rain,v=0){
   const jump=this.clock<0||t<this.clock-.000001||t-this.clock>.625
   const speed=Math.abs(v)
   const u=clip((speed-8)/25)
   this.pressure=u*u*(3-2*u)
   this.shear=.759*max(-.53,min(1,v/38))
   const demand=rain>.064
   const rate=demand?min(6.83,3.25+2.98*rain+.008*speed):4.127
   const dt=Math.max(.000001,t-this.clock)
   if(jump){
      this.first=this.phase=demand?wrap(rate*t):0
      this.rate=demand?rate:0
      this.last=this.first
   }else if(t>this.clock+.0000001){
      this.first=this.last
      const stop=this.phase<1e-7?this.first:this.first+tau-this.phase
      this.last=demand?this.first+dt*rate:min(this.first+dt*rate,stop)
      this.rate=(this.last-this.first)/dt
      this.phase=wrap(this.last)
   }
   this.clock=t
   this.sweep=stroke(this.phase)
   return this.sweep
 }
 at(t){
   return this.last+this.rate*(t-this.clock)
 }
 // Initialising an already wet car clears the area crossed in the
 // previous stroke. A few newborn beads can land there meanwhile.
 prime(s){
   this.clear()
   const t=this.at(s.t)
   this.previous=t
   if(this.rate<=.00001)return
   for(let j=0;j<s.count;j++){
     const y=s.y[j]/meter+axisY
     if(y<0||y>.686)continue
     const x=s.x[j]/meter+axisX
     const i=x<.193?0:1,dx=pivots[i]-x,r=Math.hypot(dx,y)
     if(r<lip(i,0)-w||r>lengths[i]+w)continue
     const a=atan2(y,dx)
     if(a<.022||a>1.231)continue
     const phase=acos(1.-2.*pow(clip((a-.029)/1.196),1/1.17))
     const wetTime=min(wrap(t-phase),wrap(t+phase))/this.rate
     if(s.random()<wetTime*.192)continue
     const mass=s.mass[j]
     s.mass[j]=0
     s.removed+=mass
     this.beaten+=mass
     const dissolved=mass*clip(.56+wetTime*.927)
     this.waste+=dissolved
     this.rail[segment(i,r)]+=mass-dissolved
   }
 }
 meet(s){
    const phase=this.at(s.t),before=this.previous
    const from=stroke(before),to=stroke(phase)
    const end=floor(phase/PI),begin=floor(before/PI)
    this.previous=phase
    if(to===from&&this.rate===0){
       for(let j=0;j<this.rail.length;j++){
         const loss=this.rail[j]*.069
         this.rail[j]-=loss;this.waste+=loss
         this.hose[j]=min(1.55,cbrt(this.rail[j])*.426)
       }
       return
    }
    const turning=end!==begin
    // The upper bound must include a reversal inside this physics
    // tick. There are at most two reversals on a long catch-up frame.
    const high=end-begin>1||turning&&(end&1)?1.225:max(from,to)
    const low=end-begin>1||turning&&!(end&1)?.029:min(from,to)
    const c=cos(low),d=sin(low),a=cos(high),b=sin(high)
    const rail=this.rail
    for(let j=0;j<s.count;j++){
      const m=s.mass[j]
      if(!m)continue
      const y=s.y[j]/meter+axisY
      if(y<-.011||y>.692)continue
      const x=s.x[j]/meter+axisX
      const i=x<.193?0:1,dx=pivots[i]-x
      if(dx<.054||dx>lengths[i]+.014)continue
      const gap=w+min(.005,s.r[j]/meter*.68)
      if(c*y-d*dx< -gap||a*y-b*dx>gap)continue
      const rr=dx*dx+y*y
      if(rr<(lip(i,0)-gap)**2||rr>(lengths[i]+gap)**2)continue
      rail[segment(i,sqrt(rr))]+=m
      s.mass[j]=0
      s.removed+=m
      this.beaten+=m;this.pass++
    }
    if(turning)this.strokes++
    const angular=Math.min(1,abs(to-from)*16.33)
    for(let i=0;i<2;i++){
       const start=i*bins
       // Acceleration feeds the outer tip. With the arm near vertical,
       // gravity carries some of this water back toward the inner clip.
       for(let j=bins-1;j>=0;j--){
          const k=start+j
          if(rail[k]===0)continue
          const q=rail[k]
          const drain=q*(.0113+.0237*angular)
          this.waste+=drain
          rail[k]-=drain
          if(j+1<bins){
             const flow=rail[k]*(.0194+.314*angular*angular)
             rail[k]-=flow;rail[k+1]+=flow
          }
       }
       for(let j=1;j<bins;j++){
          const k=start+j
          const back=rail[k]*.052*sin(to)*(1-angular)
          rail[k]-=back;rail[k-1]+=back
       }
       const tip=start+bins-1
       if(rail[tip]>4.914){
          this.drip(s,i,tip,lengths[i]+.0195,to,Math.min(31.2,rail[tip]*.842),true)
       }
       if(turning){
          for(let j=0;j<bins;j++){
             const k=start+j
             const r=lip(i,(j+.18+.64*s.random())/bins)
             if(rail[k]<1.262)continue
             const bend=(end&1)?1.225+.0164/r:.029-.0152/r
             this.drip(s,i,k,r,bend,Math.min(22.5,rail[k]*.528),false)
          }
       }
    }
    for(let j=0;j<rail.length;j++)this.hose[j]=min(1.55,cbrt(rail[j])*.426)
 }
 drip(s,i,k,r,theta,mass,tip){
    const x=pivots[i]-r*cos(theta),y=r*sin(theta)
    const vx=tip?-cos(theta)*35:0,vy=tip?-sin(theta)*35:5
    if(s.add((x-axisX)*meter,(y-axisY)*meter,cbrt(mass),vx,vy)<0)return
    this.rail[k]-=mass
    this.shed+=mass
    if(tip)this.tips++
    else this.edges++
 }
 report(){
   let carried=0
   for(let v of this.rail)carried+=v
   return {collected:this.beaten,lost:this.waste,released:this.shed,carried,
     tips:this.tips,reversals:this.edges,passes:this.pass,turns:this.strokes,
     error:abs(carried+this.waste+this.shed-this.beaten)}
 }
}
export const layout={meter,axisX,axisY,bins}

// The lip, carrier and mounting arm are parameterised on the compound
// curve used at the factory. Flex the depth and colour meshes alike.
export const articulation=`
uniform vec4 bladeBed,bladeBow;
void layRubber(inout vec3 p,inout vec3 n,inout float id){
  if(id<159.5)return;
  bool other=id>191.5;
  id-=other?192.:160.;
  float pivot=other?${pivots[1]}:${pivots[0]};
  vec2 axis=bladeBow.zw;
  mat2 turn=mat2(axis.x,-axis.y,axis.y,axis.x);
  vec2 a=turn*p.xy;
  float x=pivot+a.x;
  float f=a.y/length(bladeBed.yw);
  float width=mix(bladeBow.x,bladeBow.y,f);
  float r=(x-.392)/width,rr=r*r;
  const vec2 bend=vec2(-.017,.057);
  vec2 yz=bladeBed.xz+bladeBed.yw*f+bend*rr;
  // Match the diagonal chosen on the real 22 x 14 indexed glass.
  // Linear interpolation of the square and bilinear taper has a
  // small, closed-form error on each triangle. Correct it here so
  // the pressure edge stays wet even between adjacent pane vertices.
  vec2 sampleAt=vec2((r+1.)*11.,f*14.);
  vec2 cell=fract(sampleAt);
  float rise=(bladeBow.y-bladeBow.x)*(1./154.);
  x+=rise*(min(cell.x,cell.y)-cell.x*cell.y);
  yz+=bend*(cell.x*(1.-cell.x)*(1./121.));
  float row=floor(sampleAt.y);
  vec2 arch=sin(vec2(row,row+1.)*.224399475);
  yz.x+=.014*mix(arch.x,arch.y,cell.y);
  vec2 dx=bend*(2.*r/width);
  vec2 df=bladeBed.yw+bend*(2.*rr*(bladeBow.x-bladeBow.y)/width);
  df.x+=.043982297*cos(3.14159265*f);
  vec3 X=normalize(vec3(1.,dx));
  vec3 Z=normalize(cross(X,vec3(.0,df)));
  vec3 Y=cross(Z,X);
  p=vec3(x,yz)+p.z*Z;
  n=mat3(X,Y,Z)*vec3(turn*n.xy,n.z);
}
`
