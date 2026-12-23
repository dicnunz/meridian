import {instruments} from '../../src/valley/audio/stock.js'
import {audioFrames} from '../../src/valley/audio/table.js'
import {aviaryEar} from '../../src/valley/audio/canopy.js'
import {waterEar} from '../../src/valley/audio/shore.js'
import {airTape,atmosphere} from '../../src/valley/audio/air.js'
import {switches} from '../../src/valley/audio/contact.js'
import {acoustics} from '../../src/works/acoustics.js'
import {snapshots} from '../../src/works/resonance.js'
import {admissions} from '../../src/works/admission.js'
import {shoreline} from '../../src/works/bounds.js'
import {shoeSound} from '../../src/shoeSound.js'
import {setHeightMap} from '../../src/land.js'
import {Driveline} from '../../src/motors/voices.js'
import {marineSensors} from '../../src/valley/audio/propeller.js'
import {sensors} from '../../src/motors/onboard.js'
import {panel} from './keySound.js'

let pairs,channels
const {min,max,round}=Math
const clamp=(v,lo=0,hi=1)=>min(hi,max(lo,v))
let waves,head
function studio(ctx){
 const interleave=ctx.createChannelMerger(channels)
 interleave.connect(ctx.destination)
 return pairs.map((_,j)=>{
    const input=ctx.createGain(),split=ctx.createChannelSplitter(2)
    input.channelCount=2
    input.channelCountMode='explicit'
    input.connect(split)
    split.connect(interleave,0,j*2)
    split.connect(interleave,1,j*2+1)
    return input
 })
}
function motorTrack(ctx,dest,stride,rate,start,head,car){
 const listen=car?sensors():null
 let sample,last=-1
 const sr=ctx.sampleRate
 const drum=new Driveline(sr)
 const reel=ctx.createBuffer(2,ctx.length,sr)
 const L=reel.getChannelData(0),R=reel.getChannelData(1)
 let samples=0,peak=0,started=0
 // The worklet runs in blocks of 128 samples. At each block deliver
 // the most recent game sample on the separate movement clock.
 for(let a=head;a<ctx.length;a+=128){
   const t=(a-head)/sr
   const i=min(stride.length-1,Math.floor(t*rate))
   const v=stride[i],vehicle=v[10]
   if(!vehicle)continue
   if(car){
      if(last!==i){
        const p={...vehicle,now:start+t,mode:'drive',yaw:v[4],v:v[7]}
        sample=listen(p,start+t,false)
        if(!sample||!Number.isFinite(sample.rpm))throw Error('Missing motor speed')
        drum.update(sample)
        last=i
      }
   }else{
      sample=marineSensors({boat:vehicle,yaw:v[4],v:v[7],heading:v[11],roll:v[12]},start+t)
      drum.update(sample)
   }
   drum.process(L.subarray(a,a+128),R.subarray(a,a+128))
   if(!samples)started=t
   samples+=min(128,ctx.length-a)
   peak=max(peak,sample.rpm)
 }
 const src=ctx.createBufferSource()
 src.buffer=reel
 src.connect(dest)
 src.start(0)
 return {samples,started,peak}
}
window.takeSound=async ({sampleRate,plan,rate,stride,contacts,summary,headTrack})=>{
 const seconds=plan.seconds,lead=2,tail=.25
 const car=plan.kind==='turnout'
 const launch=plan.kind==='runabout'||car
 setHeightMap(new Uint8Array(await (await fetch('/height')).arrayBuffer()))
 pairs=['intake','soles','air','lake']
 if(launch)pairs.push('engine')
 channels=2*pairs.length
 const length=round(sampleRate*seconds)
 head=lead*sampleRate
 const ctx=new OfflineAudioContext(channels,head+length+round(tail*sampleRate),sampleRate)
 const [machine,feet,air,lake,engine]=studio(ctx)
 const auxiliary=launch?motorTrack(ctx,engine,stride,rate,plan.start,head,car):null
 const stage=await acoustics(ctx,machine,feet,snapshots(sampleRate))
 const step=shoeSound(ctx,feet),snap=switches(ctx,feet)
 const tape=airTape(ctx)
 const latch=car?panel(ctx,feet,tape):null
 const ambient=atmosphere(ctx,air,tape)
 const arrivals=[]
 const kit=instruments(ctx,audioFrames())
 const shore=waterEar(ctx,lake,kit,a=>arrivals.push(a))
 const canopy=aviaryEar(ctx,air,kit,a=>arrivals.push(a))
 let drive=null,n=0,k=0,q=0
 const ear={x:0,y:0,z:0}
 const p={mode:'walk',rainLevel:0,roadWater:0,weatherCode:plan.weather,storm:0}
 const events=summary.actions.map(([t,id,index])=>({t,id,index}))
 const gauges=[]
 const flights=summary.flights||[]
 let pose=0,bird=0
 for(let i=-lead*rate;i<(seconds+tail)*rate;i++){
   const t=lead+i/rate,time=plan.start+i/rate
   const [x,z,y,bob,yaw,pitch,gait,speed,err,inside]=stride[clamp(i-1,0,stride.length-1)]
   p.x=ear.x=shoreline.x+x
   p.z=ear.z=shoreline.z+z
   p.y=shoreline.y+y
   ear.y=p.y+bob
   p.now=time;p.sheltered=inside;p.yaw=yaw;p.pitch=pitch;p.bob=bob;p.v=speed
   if(launch){
     const a=stride[clamp(i-1,0,stride.length-1)]
     if(car){
       p.mode=a[10]?'drive':'walk'
       p.heading=a[10]?.heading??p.yaw
       p.driveCam=a[10]?.driveCam??0
       latch.update(t,a[10])
     }else{
       p.boat=a[10]
       p.mode=p.boat?'boat':'walk'
       p.heading=a[11]
       p.roll=a[12]
     }
     if(headTrack?.length){
       while(pose+1<headTrack.length&&headTrack[pose+1][0]<=i)pose++
       const l=headTrack[pose],r=headTrack[min(pose+1,headTrack.length-1)]
       const v=clamp((i-l[0])/max(1,r[0]-l[0]))
       const sample=j=>l[j]+v*(r[j]-l[j])
       ear.x=shoreline.x+sample(1)
       ear.y=shoreline.y+sample(2)
       ear.z=shoreline.z+sample(3)
       const delta=r[4]-l[4]
       p.yaw=l[4]+v*Math.atan2(Math.sin(delta),Math.cos(delta))
     }
   }
   while(n<events.length&&time>=events[n].t){
     const e=events[n++]
     if(!admissions[e.index].set(e.t))throw Error('Missed wheel')
   }
   drive=stage(t,time,ear,p.yaw)
   const climate=ambient(t,time,p,ear)
   shore(t,time,p,ear,climate)
   while(bird<flights.length&&flights[bird].k<=i)p.flightNoise=flights[bird++]
   canopy(t,time,p,ear,climate,1,false)
   if(i%rate===0)gauges.push([i/rate,...(drive??[])])
   while(k<contacts.length&&time>=contacts[k].time){
     const c=contacts[k++]
     step(lead+c.time-plan.start,c,c.inside)
   }
   while(q<plan.light.length&&i/rate>=plan.light[q]){
     snap(lead+plan.light[q],q%2===0,true)
     q++
   }
 }
 if(k!==contacts.length||n!==events.length||q!==plan.light.length||bird!==flights.length)throw Error('Incomplete sound cues')
 const output=await ctx.startRendering()
 waves=pairs.flatMap((_,j)=>[output.getChannelData(j*2),output.getChannelData(j*2+1)])
 return {pairs,channels,length,lead,tail,drive,auxiliary,panel:latch?.events,arrivals,gauges,contacts:k,actions:events,torches:q}
}
window.printSound=(start,n)=>{
 const data=new Float32Array(n*channels)
 let j=0
 for(let k=head+start;k<head+start+n;k++){
   for(let w=0;w<channels;w++)data[j++]=waves[w][k]
 }
 const u=new Uint8Array(data.buffer)
 let s=''
 for(let i=0;i<u.length;i+=16384)s+=String.fromCharCode(...u.subarray(i,i+16384))
 return btoa(s)
}
