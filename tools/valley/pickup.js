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

const pairs=['intake','soles','air','lake']
const channels=2*pairs.length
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
window.takeSound=async ({sampleRate,plan,rate,stride,contacts,summary})=>{
 const seconds=plan.seconds,lead=2,tail=.25
 const length=round(sampleRate*seconds)
 head=lead*sampleRate
 const ctx=new OfflineAudioContext(channels,head+length+round(tail*sampleRate),sampleRate)
 const [machine,feet,air,lake]=studio(ctx)
 const stage=await acoustics(ctx,machine,feet,snapshots(sampleRate))
 const step=shoeSound(ctx,feet),snap=switches(ctx,feet)
 const ambient=atmosphere(ctx,air,airTape(ctx))
 const arrivals=[]
 const kit=instruments(ctx,audioFrames())
 const shore=waterEar(ctx,lake,kit,a=>arrivals.push(a))
 const canopy=aviaryEar(ctx,air,kit,a=>arrivals.push(a))
 let drive=null,n=0,k=0,q=0
 const ear={x:0,y:0,z:0}
 const p={mode:'walk',rainLevel:0,roadWater:0,weatherCode:plan.weather,storm:0}
 const events=summary.actions.map(([t,id,index])=>({t,id,index}))
 const gauges=[]
 for(let i=-lead*rate;i<(seconds+tail)*rate;i++){
   const t=lead+i/rate,time=plan.start+i/rate
   const [x,z,y,bob,yaw,pitch,gait,speed,err,inside]=stride[clamp(i-1,0,stride.length-1)]
   p.x=ear.x=shoreline.x+x
   p.z=ear.z=shoreline.z+z
   p.y=shoreline.y+y
   ear.y=p.y+bob
   p.now=time;p.sheltered=inside;p.yaw=yaw;p.pitch=pitch;p.bob=bob;p.v=speed
   while(n<events.length&&time>=events[n].t){
     const e=events[n++]
     if(!admissions[e.index].set(e.t))throw Error('Missed wheel')
   }
   drive=stage(t,time,ear,yaw)
   const climate=ambient(t,time,p,ear)
   shore(t,time,p,ear,climate)
   canopy(t,time,p,ear,climate,1,false)
   if(i%rate===0)gauges.push([i/rate,...drive])
   while(k<contacts.length&&time>=contacts[k].time){
     const c=contacts[k++]
     step(lead+c.time-plan.start,c,c.inside)
   }
   while(q<plan.light.length&&i/rate>=plan.light[q]){
     snap(lead+plan.light[q],q%2===0,true)
     q++
   }
 }
 if(k!==contacts.length||n!==events.length||q!==plan.light.length)throw Error('Incomplete sound cues')
 const output=await ctx.startRendering()
 waves=pairs.flatMap((_,j)=>[output.getChannelData(j*2),output.getChannelData(j*2+1)])
 return {pairs,channels,length,lead,tail,drive,arrivals,gauges,contacts:k,actions:events,torches:q}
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
