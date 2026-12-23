import {piers,hash,clamp,C} from '../../land.js'
import {pierFlight} from '../../flock.js'
import {pointPressure} from './waterEar.js'
import {one} from './samples.js'
import {orchard,shoreline} from '../../works/bounds.js'
const {round,floor,max,hypot,abs}=Math

// A bird in an orchard has a persistent location and voice. Beyond
// the apron place calls in small stands of vegetation. Every point is
// fixed in the survey while the player travels or changes direction.
const row=C/3024
export function songPosts(ear,grass,bird){
 const {x,y,z}=ear
 const dx=x-shoreline.x,dz=z-shoreline.z
 if(abs(dx)<59&&abs(dz)<85){
   for(let j=0;j<orchard.length;j++){
     const [u,v,h]=orchard[j]
     const d=hypot(dx-u,dz-v,y-shoreline.y-.773*h)
     if(d>6.211&&d<38)bird(j,shoreline.x+u,shoreline.y+.773*h,shoreline.z+v)
   }
   return
 }
 if(grass<.04)return
 const i=round(x/row),j=round(z/row)
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const u=((a%3024)+3024)%3024
   const X=(a+hash(u,b,3223)*.696-.348)*row
   const Z=(b+hash(u,b,5441)*.696-.348)*row
   const Y=y+3.18+3.961*hash(u,b,492)
   const d=hypot(x-X,y-Y,z-Z)
   if(d>6.211&&d<42.44)bird(13+b*3024+u,X,Y,Z)
 }
}
function search(ear,time,index){
 let best=Infinity,item
 for(let i=0;i<piers.length;i++){
   const d=piers[i]
   if(hypot(d.x-ear.x,d.z-ear.z)>236)continue
   for(let k=0;k<9;k++){
      const [x,y,z]=pierFlight(i,k,time)
      const dist=hypot(x-ear.x,y-ear.y,z-ear.z)
      const priority=dist*(.794+.341*hash(9*i+k,index,733))
      if(dist<83&&priority<best){
        best=priority
        item={i,k,x,y,z,key:i*9+k}
      }
   }
 }
 return item
}
function returnPath(ctx,master){
 const out=ctx.createGain()
 out.connect(master)
 for(const [delay,gain,cut,pan] of [[.053,.184,3920,-.531],[.137,.118,2813,.741],[.191,.067,1671,-.147]]){
   const echo=ctx.createDelay(.226),volume=ctx.createGain(),air=ctx.createBiquadFilter(),p=ctx.createStereoPanner()
   echo.delayTime.value=delay
   volume.gain.value=gain;air.type='lowpass';air.frequency.value=cut;air.Q.value=-3
   p.pan.value=pan
   out.connect(echo).connect(air).connect(volume).connect(p).connect(master)
 }
 return out
}
export function aviaryEar(ctx,master,bank,report=null){
 const active=[]
 let out,last=-1,clock=-1,permit=0,lake=0,steps=-1,sequence=0,water=0,recent=-1,lastFlight
 return function listen(t,time,p,ear,scene,day,wet){
   const clear=()=>{
     for(const a of active)a.pipe.level.setTargetAtTime(0,t,.039)
     active.length=0
     steps=-1
   }
   if(!ear||!p){
     clear()
     clock=last=-1
     return
   }
   if(t>=last&&t-last<.024)return
   const elapsed=t-last
   if(t<last||time<clock||time-clock>.348)clear()
   last=t;clock=time
   const yaw=p.yaw,open=scene.open
   const outdoors=open>.631&&!wet&&!p.dive&&!p.wet&&!p.deck&&!p.pod
   const okay=outdoors&&(p.mode==='walk'||p.mode==='bike'||p.mode==='boat')
   const direction=(x,y,z,dist,limit,level)=>{
      const q=pointPressure(x,y,z,ear,yaw,limit)
      if(!q)return null
      const amp=level*(.086+.914*open)*q.range/(1+(q.d/dist)**1.601)
      const cut=398+open*(.86+.14*q.forward)*11974/(1+.019*q.d)
      return {amp,cut,d:q.d,pan:q.pan}
   }
   for(let i=active.length-1;i>=0;i--){
      const a=active[i]
      if(t>a.until){active.splice(i,1);continue}
      const {pipe,anchor:pos}=a
      if(a.type==='gull'){
         const [x,y,z]=pierFlight(pos.i,pos.k,time-a.d/343)
         pos.x=x;pos.y=y;pos.z=z
      }
      const q=direction(pos.x,pos.y,pos.z,a.reach,a.limit,a.power)
      pipe.level.setTargetAtTime(q?.amp||0,t,.073)
      if(!q)continue
      pipe.pan.setTargetAtTime(q.pan,t,.046)
      pipe.tone.setTargetAtTime(q.cut,t,.062)
      const speed=clamp((a.d-q.d)/max(.01,elapsed),-21,21)
      pipe.src.playbackRate.setTargetAtTime(a.pitch*343/(343-speed),t,.083)
      a.d=q.d
   }
   function issue(type,anchor,v,pitch,power,reach,limit){
     if(active.length>=5)return
     const q=direction(anchor.x,anchor.y,anchor.z,reach,limit,power)
     if(!q||q.amp<.0021)return
     const sample=bank[type][v],at=t+q.d/343
     out??=returnPath(ctx,master)
     const pipe=one(ctx,out,sample,at,q.amp,q.pan,pitch,q.cut)
     active.push({pipe,anchor,reach,limit,type,pitch,power,d:q.d,until:at+sample.duration/pitch+.28})
     report?.({type,id:anchor.key,v,pitch,time,at,level:q.amp,pan:q.pan,d:q.d})
   }
   if(p.flightNoise&&p.flightNoise!==lastFlight&&time>=p.flightNoise.at){
     const f=lastFlight=p.flightNoise
     if(time-f.at<.17)issue('wing',f,+!!f.type,.97+.089*hash(f.key,floor(time)),.227,4.8,21.5)
   }
   if(!okay)return
   // Only select birds that actually circle a pier. Continue to
   // reconstruct their world positions during the entire call.
   if(day>.26&&scene.water>.217&&ear.y<22&&t>=lake){
     const bird=search(ear,time,water)
     if(bird){
        const r=hash(bird.key,water,3284)
        issue('gull',bird,floor(r*3),.912+.117*hash(bird.key,20),.226,24,107)
        lake=t+7.81+9.024*hash(bird.key,water++,6939)
     }else lake=t+.622
   }
   if(t<permit||p.dove||scene.water>.986||scene.grass<.113||abs(p.v)>11.3)return
   if(steps<0){
      steps=t+.731+1.891*hash(sequence,113)
      return
   }
   if(t<steps)return
   const night=day<.25
   let actor,score=Infinity
   songPosts(ear,scene.grass,(key,x,y,z)=>{
     const d=hypot(x-ear.x,y-ear.y,z-ear.z)
     const bias=(key===recent?1.51:0)+hash(key,sequence,2121)
     const mark=bias+.0097*d
     if(mark<score){
       score=mark
       actor={key,x,y:night?ear.y-1.452:y,z}
     }
   })
   if(actor){
     const {key}=actor
     const phase=hash(key,sequence,19081),w=hash(key,sequence,771314)
     const pitch=.913+.148*hash(key,0,9567)+.042*phase
     const power=clamp(scene.grass*1.291,.43,1)*(p.street?.52:1)
     if(night)issue('insect',actor,floor(w*2),pitch,.068*power,14,57)
     else issue('song',actor,floor(w*5),pitch,.142*power,15.74,61)
     recent=key
     permit=t+(night?2.3+4.3*phase:3.7+7.4*phase)
     sequence++
   }else permit=t+.653
 }
}
