import {admissions,handwheel,turnTime} from './admission.js'
import {magnet} from './electromagnet.js'
import {glandSample} from './resonance.js'
import {spout,simmer} from './tea.js'
import {trunnion,swing,armature} from './ventPlan.js'
import {weeps} from './seepage.js'
import {pulses} from './filmFlow.js'
import {fallSample,fallCount,bearingSample,jetSample,ventSample,draughtSample,ventilatorSample,boilingSample,sampleRate,roomResponse,strokeSample} from './resonance.js'
import {shoreline as O,bearings,width as W,length as L} from './bounds.js'
import {delivery} from './delivery.js'
import {rates,offset,shaftHeight,reliefAt,reliefPosition,ventX,ventY,ventAngle} from './crank.js'
import {annex} from './walkways.js'
const {abs,min,max,hypot,cos,sin,PI,floor}=Math
const unit=x=>min(1,max(0,x))
const ramp=x=>{x=unit(x);return x*x*(3-2*x)}
const smooth=(a,b,x)=>ramp((x-a)/(b-a))
const pumps=bearings.map((z,id)=>({z,id,speed:rates[id],shift:offset[id]})).filter(p=>p.speed)
const quarter=PI*.5
// Start the worker before the player reaches the apron. No PCM files
// or impulse responses are added to the network or the initial upload.
export function mixable(ear,pad=0){
 return abs(ear.z-O.z)<73+pad&&abs(ear.x-O.x)<61+pad&&abs(ear.y-O.y)<47+pad
}
function landmarks(){
 return pumps.map(({id,z,speed,shift})=>({
   id,z,speed,shift,
   bearing:{x:-3.81,y:shaftHeight,z},
   relief:{x:reliefPosition[0],y:reliefPosition[1],z:z+delivery.z},
   spill:{x:delivery.x,y:-.53,z:z+delivery.z}
 }))
}
const bench=landmarks()
const vents=[-ventX,ventX].map(x=>({x,y:ventY,z:-L}))
// The fan itself sits in the dividing wall. Both sides hear it directly,
// with a different high end behind the exterior rain baffles.
export function fanPressure(x,t){
 const phase=ventAngle(x,t)
 return .319+.061*cos(5*phase-.917)+.026*sin(10*phase)+.014*cos(phase)
}
// The armature is audible through the glazed return. High frequencies
// follow the vane axis into the room and pass across the seated head
// position twice per full travel of the reduction gear.
export function pedestalPath(r,time,vehicle=false){
 const dx=trunnion[0]-r.x,dy=trunnion[1]-r.y,dz=trunnion[2]-r.z
 const distance=hypot(dx,dy,dz)
 const onset=time-distance/343
 const yaw=swing(onset),blade=armature(onset)
 const cone=max(0,-(sin(yaw)*dx+cos(yaw)*dz)/max(.265,distance))**6
 const amplitude=.791+.332*cone+.111*cos(blade*4.-.327)+.033*sin(blade)
 const power=.148*(.046+.872*r.office+.082*r.wing)
 const gain=power*r.level*(vehicle?.221:1)*(1.-smooth(7.,13.,distance))/(1+(distance/1.521)**1.75)
 const cut=(528.+((4932.+3747.*cone)*r.office+461.*r.wing))*(vehicle?.42:1)
 const pan=.864*(dx*r.c+dz*r.s)/hypot(.271,dx,dy,dz)
 return {amplitude,gain,distance,pan,cut}
}
export function boilingPath(r,time,vehicle=false){
 const dx=spout[0]-r.x,dy=spout[1]-r.y,dz=spout[2]-r.z
 const distance=hypot(dx,dy,dz)
 const amplitude=simmer(time-distance/343)
 const gain=.126*r.level*(.011+.142*r.wing+.847*r.office)*(vehicle?.16:1)*(1.-smooth(6.,12.,distance))/(1.+(distance/1.027)**2.)
 const cut=(718.+r.office*(2197.+4432.*amplitude))*(vehicle?.522:1.)
 const pan=.843*(dx*r.c+dz*r.s)/hypot(.239,dx,dy,dz)
 return {amplitude,gain,distance,pan,cut}
}
function fanPath(r,source,vehicle){
 const path=earPath(r,source,false,vehicle)
 const outside=smooth(-.571,.447,-L-r.z)
 const direct=outside*(1.-smooth(9.813,14.617,abs(r.x)))
 const d=path.distance
 const aim=((source.x-r.x)*r.c+(source.z-r.z)*r.s)/max(.01,d)
 path.pan=.934*aim
 path.cut=min(4783.,path.cut*(1.-direct)+(vehicle?811:2731)*direct)
 const power=r.level*(vehicle?.307:1)*(.251+direct*.087)/(1+(d/5.364)**1.95)
 path.gain=(1-direct)*path.gain+direct*power
 return path
}

// The same high windows filter sound from either side. Direct sound
// leaking through a doorway is steered toward its actual opening.
export function listener(ear,yaw){
 const x=ear.x-O.x,y=ear.y-O.y,z=ear.z-O.z
 const d=abs(z)
 const dx=max(0,abs(x)-W),dz=max(0,d-L),dy=max(0,y-12)
 const range=hypot(dx,dy,dz)
 const level=1-smooth(14,42,range)
 const hall=ramp(min(W-abs(x)+.939,L-d+.897,13.86-y,y+1.11)*.637)
 const wing=ramp(min(x-annex.west+1.122,annex.east-x+1.4,L-d+1,4.852-y)*.514)
 const office=wing*ramp((z-annex.partition+.64)*.583)
 let gap=100,px=x,py=y,pz=z
 const portal=(u,v,w,half,bias=0)=>{
   const q=hypot(u-x,max(0,abs(v-y)-1.2),w-z)-half+bias
   if(q<gap){gap=q;px=u;py=v;pz=w}
 }
 portal(4.73,1.7,-L,1.893)
 portal(4.73,2,L,3.138)
 portal(W,1.95,-7.2,1.51)
 if(x< -3){
   const bias=smooth(L-1.74,L+.24,d)*9
   for(let a of [-21.6,0,21.6])portal(-W,1.61,a,1.48,bias)
   for(let a of [-14.4,14.4])portal(-W,5.52,a,.97,bias)
 }
 const leaky=(1-smooth(.11,7.7,gap))*(1-.615*office)
 const openness=hall+(1-hall)*(.056+.79*leaky+.082*wing-.048*office)
 return {x,y,z,hall,wing,office,level,openness,leaky,px,py,pz,c:cos(yaw),s:sin(yaw)}
}
function earPath(r,src,jet,vehicle){
 const {x,y,z,hall,office,level,openness,leaky,px,py,pz,c,s}=r
 const X=src.x-x,Y=src.y-y,Z=src.z-z
 const d=hypot(X,Y,Z)
 const away=(1-hall)*leaky*.861
 const u=X+(px-src.x)*away,v=Y+(py-src.y)*away,w=Z+(pz-src.z)*away
 const pan=.946*(u*c+w*s)/hypot(u,v,w,.842)
 const transmission=(.197+.803*openness)*(1-.382*office)
 const relief=jet==='vent'
 const radius=relief?2.931:jet?3.993:7.194
 const gain=level*(relief?.214:jet?.243:.378)*transmission*(vehicle?.309:1)/(1+(d/radius)**1.39)
 // A hard wall removes direct high frequencies. A closed vehicle
 // attenuates the remaining sound before it reaches the cabin.
 const sight=unit(openness)*(.84+.16*(X*s-Z*c)/max(.31,d))
 const cut=(483+(jet?15317:10321)*sight*sight)*(vehicle?.286:1)/(1+.011*d)
 return {pan,gain,cut,distance:d}
}
export function fieldAt(ear,yaw,vehicle=false){
 const r=listener(ear,yaw)
 return {...r,fans:vents.map(v=>fanPath(r,v,vehicle)),sources:bench.map(m=>({
  id:m.id,bearing:earPath(r,m.bearing,false,vehicle),spill:earPath(r,m.spill,true,vehicle),
  relief:earPath(r,m.relief,'vent',vehicle)
 }))}
}
function channel(ctx,master,room,buffer,speed,start,offset){
 const dry=ctx.createGain(),air=ctx.createBiquadFilter(),pan=ctx.createStereoPanner()
 dry.gain.value=0
 air.type='lowpass';air.frequency.value=7800;air.Q.value=-3
 const loop=ctx.createBufferSource()
 loop.buffer=buffer
 loop.loop=true
 loop.playbackRate.value=speed
 loop.connect(air)
 air.connect(dry).connect(pan).connect(master)
 pan.connect(room)
 loop.start(start,offset%buffer.duration)
 function aim(t,{gain,cut,pan:balance},amplitude){
   dry.gain.setTargetAtTime(gain*amplitude,t,.044)
   air.frequency.setTargetAtTime(cut,t,.079)
   pan.pan.setTargetAtTime(balance,t,.049)
 }
 function stop(t){
   loop.stop(t)
   loop.onended=()=>{
     loop.disconnect();air.disconnect();dry.disconnect();pan.disconnect()
   }
 }
 let last=1
 function rate(t,k){
   if(Math.abs(k-last)<.0024&&!(last!==1&&k===1))return
   last=k
   loop.playbackRate.setTargetAtTime(speed*k,t,.054)
 }
 return {aim,stop,air,rate}
}
function buffers(ctx,waves){
 const data=[...waves.slice(0,6),...waves.slice(8)].map(s=>{
   const buf=ctx.createBuffer(1,s.length,sampleRate)
   buf.copyToChannel(s,0)
   return buf
 })
 const ir=ctx.createBuffer(2,waves[6].length,ctx.sampleRate)
 for(let ch=0;ch<2;ch++)ir.copyToChannel(waves[6+ch],ch)
 const glands=[false,true].map(v=>{
   const wave=glandSample(v,turnTime,handwheel.angle)
   const buf=ctx.createBuffer(1,wave.length,sampleRate)
   buf.copyToChannel(wave,0)
   return buf
 })
 return {glands,jet:data[0],wheel:data[1],taps:data.slice(2,6),vent:data[6],draught:data[7],falls:data.slice(8,8+fallCount),circulator:data[8+fallCount],kettle:data[9+fallCount],ir}
}
function init(ctx,master,feet,clips,start){
 const space=ctx.createConvolver()
 space.normalize=false
 space.buffer=clips.ir
 const room=ctx.createGain(),shoe=ctx.createGain(),coupling=ctx.createBiquadFilter()
 coupling.type='highpass'
 coupling.frequency.value=239
 coupling.Q.value=.67
 room.gain.value=shoe.gain.value=0
 room.connect(space).connect(master)
 feet.connect(shoe).connect(coupling).connect(space)
 const lines=bench.map(m=>({
   tick:null,last:-Infinity,model:m,
   relief:channel(ctx,master,room,clips.vent,.862+.044*m.id,start,2.19*m.id),
   spill:channel(ctx,master,room,clips.jet,.92+.074*m.id,start,1.77*(m.id+1)),
   bearing:channel(ctx,master,room,clips.wheel,.76+.186*m.speed,start,1.17*(m.id+1))
 }))
 const fans=vents.map((v,i)=>channel(ctx,master,room,clips.draught,i?.927:1.016,start,3.913*i))
 const pot=channel(ctx,master,room,clips.kettle,1,start,.779)
 const smallFan=channel(ctx,master,room,clips.circulator,1,start,.157)
 const boards=[0,1].map(i=>magnet(ctx,master,room,start,i))
 const count=[0,0,0,0]
 const falling=ctx.createGain()
 falling.connect(master);falling.connect(room)
 let lastDrop=null
 function valves(frame,vehicle,t,time){
   const since=lastDrop
   lastDrop=time
   if(since==null||time<=since||time-since>.173||frame.hall<.052)return
   // Suppress a backlog after seeking, leaving the district or warping
   // the clock. A nearby landing reaches the ear before its room tail.
   for(const d of weeps){
     const dx=d.x-frame.x,dz=d.z-frame.z
     if(dx*dx+dz*dz>52)continue
     pulses(d,since,time,(_,at,index)=>{
       const path=earPath(frame,{x:d.x,y:.008,z:d.z},true,vehicle)
       if(path.distance>=7.21||path.gain<.012)return
       const source=ctx.createBufferSource(),volume=ctx.createGain(),pan=ctx.createStereoPanner()
       source.buffer=clips.falls[abs(3*d.id+index)%fallCount]
       const speed=.878+.053*d.id+.069*sin(33.274*index+d.id)
       source.playbackRate.value=speed
       const impact=min(1,.43+.31*d.fall)*(.813+.187*cos(19.83*index-d.id))
       volume.gain.value=.441*impact*path.gain*(1-smooth(1.024,7.17,path.distance))*frame.hall
       pan.pan.value=path.pan
       volume.connect(pan).connect(falling)
       source.connect(volume)
       source.start(t+path.distance/343)
       source.onended=()=>{source.disconnect();volume.disconnect();pan.disconnect()}
     })
   }
 }
 function update(t,time,ear,yaw,vehicle=false){
   const listenerField=fieldAt(ear,yaw,vehicle)
   const {hall,wing,openness,level,sources}=listenerField
   valves(listenerField,vehicle,t,time)
   for(const board of boards)board.aim(t,listenerField,time,vehicle)
   const head=pedestalPath(listenerField,time,vehicle)
   smallFan.aim(t,head,head.amplitude)
   const heat=boilingPath(listenerField,time,vehicle)
   pot.aim(t,heat,heat.amplitude)
   for(let j=0;j<fans.length;j++){
      const image=listenerField.fans[j]
      fans[j].aim(t,image,fanPressure(vents[j].x,time-image.distance/343))
   }
   room.gain.setTargetAtTime(level*(.343+.66*hall+.29*wing),t,.127)
   shoe.gain.setTargetAtTime(vehicle?0:level*(.612*hall+.188*wing+.089*openness),t,.09)
   for(let j=0;j<lines.length;j++){
     const a=lines[j],b=sources[j]
     const {id,speed,shift}=a.model
     const line=admissions[id]
     const speedAt=1-line.loss(time,2)
     const phase=speed*line.clock(time)+shift
     const step=floor(phase/quarter)
     const wet=1-line.loss(time-.318-b.spill.distance/343,3)
     const water=(.847+.153*sin(4*phase))*Math.sqrt(wet)
     const then=time-b.relief.distance/343
     const pressure=reliefAt(id,line.clock(then))*(1-line.loss(then,1))
     if(a.last!==line.last&&time>=line.last){
       a.last=line.last
       const lag=time-line.last
       if(lag>=0&&lag<.31){
         const path=earPath(listenerField,{x:handwheel.x[id],y:handwheel.y,z:bearings[id]+handwheel.z},false,vehicle)
         const source=ctx.createBufferSource(),vol=ctx.createGain(),pan=ctx.createStereoPanner()
         source.buffer=clips.glands[+line.closed]
         vol.gain.value=(.89+.36/(1+(path.distance/1.32)**2))*path.gain
         pan.pan.value=path.pan
         source.connect(vol).connect(pan).connect(falling)
         source.start(t+path.distance/343,lag)
         source.onended=()=>{source.disconnect();vol.disconnect();pan.disconnect()}
       }
     }
     if(line.active){
        a.bearing.rate(t,.318+.682*speedAt)
        a.spill.rate(t,.78+.22*wet)
     }
     const vent=b.relief
     vent.cut*=.54+.49*pressure
     a.relief.aim(t,vent,pressure)
     a.spill.aim(t,b.spill,water)
     a.bearing.aim(t,b.bearing,speedAt*(.579+.237*Math.abs(cos(phase))+.146*sin(2*phase-.25)))
     // Only one clack per real valve closure. Never replay a backlog
     // after a suspended tab, teleport or backwards time jump.
     if(a.tick!==null&&step===a.tick+1&&phase-step*quarter<.314&&b.bearing.gain>.002&&speedAt>.034){
       const tap=ctx.createBufferSource()
       tap.buffer=clips.taps[(step+id*3)&3]
       tap.playbackRate.value=.993+(speed-1)*.16+.028*sin(step*49.132)
       tap.connect(a.bearing.air)
       tap.start(t+b.bearing.distance/343)
       tap.onended=()=>tap.disconnect()
       count[id]++
     }
     a.tick=step
   }
 }
 function stop(t){
   shoe.gain.setTargetAtTime(0,t,.025)
   room.gain.setTargetAtTime(0,t,.061)
   for(const line of lines)for(const key of ['bearing','spill','relief']){
     line[key].aim(t,{gain:0,cut:880,pan:0},0)
     line[key].stop(t+.35)
   }
   for(const board of boards)board.stop(t)
   for(const fan of [...fans,smallFan,pot]){
     fan.aim(t,{gain:0,cut:407,pan:0},0)
     fan.stop(t+.35)
   }
   // At the outer radius all gains are already zero. The listener can
   // be kilometres away later so release the convolution and shoe send.
   falling.disconnect()
   feet.disconnect(shoe)
   room.disconnect();shoe.disconnect();coupling.disconnect();space.disconnect()
 }
 return {update,stop,count}
}

function preload(rate){
 // Only the fallback needs to do synthesis on the main thread. Split
 // it by layer to avoid monopolising a frame on a busy browser.
 return new Promise(resolve=>{
   let worker,url,done=false
   const release=()=>{
     worker?.terminate()
     if(url)URL.revokeObjectURL(url)
     worker=null;url=null
   }
   function fallback(){
     if(done)return
     done=true
     release()
     const next=typeof requestIdleCallback==='function'?f=>requestIdleCallback(f,{timeout:900}):f=>setTimeout(f,0)
     const parts=[jetSample,bearingSample,...[0,1,2,3].map(i=>()=>strokeSample(i)),
       ()=>roomResponse(rate,0),()=>roomResponse(rate,1),ventSample,draughtSample,...Array.from({length:fallCount},(_,i)=>()=>fallSample(i)),ventilatorSample,boilingSample]
     const out=[]
     const step=()=>{out.push(parts.shift()());if(parts.length)next(step);else resolve(out)}
     next(step)
   }
   if(typeof Worker!=='function'||typeof WORKSHOP_SOURCE!=='string'){fallback();return}
   try{
     url=URL.createObjectURL(new Blob([WORKSHOP_SOURCE],{type:'text/javascript'}))
     worker=new Worker(url,{name:'Meridian soundstage'})
     worker.onerror=e=>{e.preventDefault();fallback()}
     worker.onmessage=({data})=>{
       if(!data?.waves){fallback();return}
       if(!done){done=true;release();resolve(data.waves)}
     }
     worker.postMessage({landmark:'acoustics',rate})
   }catch{fallback()}
 })
}

export async function acoustics(ctx,master,feet,samples=null){
 const clips=buffers(ctx,samples||await preload(ctx.sampleRate))
 let current=null,previous=-1
 const render=(t,time,ear,yaw,vehicle=false)=>{
   if(!ear||!mixable(ear,4)){
     if(current)current.stop(t)
     current=null
     return null
   }
   if(!current)current=init(ctx,master,feet,clips,t)
   if(t-previous>.0169||t<previous||previous<0){
     current.update(t,time,ear,yaw,vehicle)
     previous=t
   }
   return current.count
 }
 return render
}
