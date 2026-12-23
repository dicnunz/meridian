import {strict as assert} from 'node:assert'
import {front,period} from '../../src/valley/front.js'
import {spectrum,deviation} from '../../src/valley/spectrum.js'
import {C,clamp,rng,smooth} from '../../src/land.js'
import {stormLevel} from '../../src/swell.js'
import {rainy} from '../../src/tempest.js'
const {abs,max,min,exp,cos,PI}=Math
const random=rng(82251)
const names=['storm','prism','rainLevel','roadWater','showers']
const a={},b={}
let worst=0,rainyDays=0,flash=0,clear=0
for(let i=0;i<100000;i++){
 const x=(random()-.5)*C,z=random()*100000-50000,t=random()*200000,h=random()*24
 front(a,x,z,t,h)
 front(b,x+C,z,t,h)
 for(let k of names){
    worst=max(worst,abs(a[k]-b[k]))
    assert(a[k]>=0&&a[k]<=1,[k,a[k]])
 }
 if(a.weatherCode===5)flash++
 if(rainy(a.weatherCode))rainyDays++
 if(a.storm===0)clear++
 if(i%10===0){
    const code=i/10%6
    front(b,x,z,t,h,code,false)
    assert(b.storm===stormLevel(code))
    assert(b.roadWater===(rainy(code)?1:0))
    assert(b.weatherCode===code)
 }
}
assert(worst<1e-10)
// At the join the field and slopes on both sides must be dry and clear.
for(let j=0;j<512;j++)for(let i=0;i<16;i++){
 const x=(i/16-.5)*C,z=100000*random()-50000
 for(let t of [0,6,1102,1128])for(let d of [-.001,.001]){
   front(a,x,z,j*period+t+d,11)
   assert(!a.storm&&!a.roadWater&&!a.rainLevel,JSON.stringify({j,x,z,t,d,a}))
 }
}
// Independent high frequency integration of rain received at thirty
// stationary road sites, by day and at night, crossing a band boundary.
const dt=.1,changes={}
let total=0,cases=0,bad=0,maxError=0,where=null,points=0
for(let j=0;j<30;j++){
 const x=random()*C,z=random()*100000-50000,h=[16,0,19][j%3]
 const sun=smooth(-.24,.29,cos((h-12.5)*PI/12))
 let wet=0
 for(let i=0;i<=period/dt;i++){
   const t=j*period+i*dt
   front(a,x,z,t,h)
   const error=abs(a.roadWater-wet)
   if(i===0)Object.assign(b,a)
   for(let k of names)changes[k]=max(changes[k]||0,abs(a[k]-b[k])/dt)
   if(error>maxError){where={x,z,h,t,wet,air:a.rainLevel,film:a.roadWater};maxError=error}
   if(error>.02)bad++
   if(wet>.0001||a.rainLevel)points++
   total+=error
   cases++
   front(b,x,z,t+.5*dt,h)
   wet+=dt*(.162*b.rainLevel*(1-wet)-(.0113+.0076*sun)*wet*(1-.653*b.rainLevel))
   Object.assign(b,a)
 }
}
let early=null,damp=0,height=0,firstLight=null,peak=0,activity=0,cleared=0
for(let i=0;i<period*60;i++){
 const t=i/60
 front(a,39,-25831,t,16.11+t/1200)
 if(a.rainLevel>.001)early??=t
 if(a.rainLevel>.01)cleared=t
 if(a.roadWater>.36&&a.rainLevel<.001)damp++
 if(a.prism>.014)firstLight??=t
 if(a.weatherCode===5)activity++
 height=max(height,a.roadWater);peak=max(peak,a.rainLevel)
}
const art=spectrum()
const arcs=[]
for(let order of [1,2]){
 const peaks=[]
 for(let c=0;c<3;c++){
   let signal=0,angle=0
   for(let k=0;k<art.length;k+=4){
     const t=30+(k+2)*32/art.length
     if((t<46)===(order===1)&&art[k+c]>signal){
      signal=art[k+c];angle=t
     }
   }
   peaks.push(angle)
 }
 assert((peaks[0]-peaks[1])*(peaks[1]-peaks[2])>0)
 assert((peaks[0]-peaks[2])*(order===1?1:-1)>.688)
 arcs.push(peaks)
}
const expected=[42.07,50.90]
expected.forEach((q,i)=>assert(abs(q-deviation(589,i+1))<.02))
assert(early>260&&peak>.826&&damp>1200&&firstLight>447&&height>.88&&activity>2450)
console.log({worst,rainyDays,clear,flash,cases,points,meanError:total/points,maxError,bad,where,changes})
console.log({early,cleared,peak,activity:activity/60,damp:damp/60,height,firstLight,arcs})
assert(maxError<.009&&bad===0&&total/points<.001)
assert(changes.storm<.04&&changes.rainLevel<.23&&changes.roadWater<.089)
