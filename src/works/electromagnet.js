// The laminated cores stand above the two central cubicles. Lamination
// strain is largely independent of secondary load. Copper winding
// vibration falls as the square of load current. Retain the phase
// difference between the two feeds as the listener walks past.
import {switchbank,nominal,lineCurrent} from './feeder.js'
import {offset,rates} from './wattPlan.js'
import {admissions} from './admission.js'
const {cos,sin,PI,hypot,max,min}=Math
const clip=t=>max(0,min(1,t))
export function boardPath(r,bank,time,vehicle=false,drives=admissions){
 const x=switchbank.x+.162-r.x,y=2.461-r.y,z=switchbank.z+(bank-.5)*switchbank.pitch-r.z
 const distance=hypot(x,y,z)
 const delay=distance/343,t=time-delay
 let amps=0,capacity=0
 for(let i=2*bank;i<2*bank+2;i++){
    capacity+=nominal[i]
    const a=drives[i]
    if(!a)continue
    const phase=offset[i]+a.clock(t)*rates[i]
    amps+=lineCurrent(i,phase,a.loss(t,1),a.loss(t,3))
 }
 const load=amps/max(.1,capacity)
 const open=r.wing*(1-.891*r.office)
 const direct=clip(.951*open+.046*r.leaky)
 const range=clip((24-distance)/9)
 const strength=(1/(1+(distance/2.063)**1.81))*range*r.level
 const gain=strength*(.0014+.0417*direct)*(vehicle?.25:1)
 return {distance,delay,amps,load,
     gain:gain*(.347+.653*load*load),
     cutoff:392+direct*3351,pan:.861*(x*r.c+z*r.s)/max(distance,.61)}
}
const overtones=[
 [1,.114],[2,.673],[3,.053],[4,.382],[5,.047],[6,.189],[8,.147],
 [10,.089],[11,.044],[12,.132],[14,.073],[18,.08],[20,.043],
 [22,.039],[26,.048],[32,.027],[34,.013],[38,.021],[48,.011]
]
export function magnet(ctx,out,room,start,bank){
 const core=ctx.createOscillator(),distance=ctx.createDelay(.111)
 const grille=ctx.createBiquadFilter(),dry=ctx.createGain(),pan=ctx.createStereoPanner()
 const real=new Float32Array(49),imag=new Float32Array(49)
 for(const [n,k] of overtones){
   const a=n*(.421+bank*PI/3)+.752*cos(n*1.524+bank)
   real[n]=k*cos(a)
   imag[n]=k*sin(a)
 }
 core.setPeriodicWave(ctx.createPeriodicWave(real,imag,{disableNormalization:true}))
 core.frequency.value=60
 dry.gain.value=0
 grille.type='lowpass';grille.Q.value=-3
 core.connect(distance).connect(grille).connect(dry).connect(pan).connect(out)
 pan.connect(room)
 core.start(start)
 let last=0
 function aim(t,r,time,car){
   const field=boardPath(r,bank,time,car)
   if(!last&&!field.gain)return
   const k=min(.103,field.delay)
   if(!last||Math.abs(last-k)>.009)
     distance.delayTime.setValueAtTime(k,t)
   else distance.delayTime.setTargetAtTime(k,t,.053)
   last=field.gain?k:0
   core.frequency.setTargetAtTime(60+.017*sin(time*1.42)+.022*cos(time*.626),t,.16)
   grille.frequency.setTargetAtTime(field.cutoff,t,.058)
   dry.gain.setTargetAtTime(field.gain,t,.063)
   pan.pan.setTargetAtTime(field.pan,t,.061)
 }
 function stop(t){
   dry.gain.setTargetAtTime(0,t,.044)
   core.stop(t+.36)
   core.onended=()=>{for(const node of [core,distance,grille,dry,pan])node.disconnect()}
 }
 return {aim,stop}
}
