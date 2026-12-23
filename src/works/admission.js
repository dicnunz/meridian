// Steam admission at the gauge racks. Every sample is a function of
// the time the spindle was turned. The mass of the wheel carries it
// after isolation. The delivery leg empties after the pressure falls.
// Commands can overlap and reverse while the wheel is coasting.
import {readFeeders} from './feeder.js'
import {driveCycle} from './wattPlan.js'
import {shoreline,bearings} from './bounds.js'
const clip=x=>Math.max(0,Math.min(1,x))
export const closedSet=2
export const handwheel=Object.freeze({
 x:Object.freeze(bearings.map((_,i)=>-2.624+((i+1)%4-1.5)*.439)),
 y:1.249,z:3.512,r:.136,angle:-Math.PI*2.449
})
export const turnTime=1.081
export const reachTime=.384,releaseTime=.426
// The hand can meet the turning crank over the whole orbit only if
// the shoulder stays within two arm lengths of every point on it.
// Check in the stance of the hiker, at the actual side of the rack.
export function onCentre(p,ux,uy,uz){
 const h=p.hiker
 if(!h||h.speed>1.22||h.fold>.091||h.air>.08||h.lift>.001||p.zoom>1.41||p.scope)return false
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 if(c<.65||uz<.365||uy<-.553||uy>-.385)return false
 const lateral=c*.22+s*.034-ux-.023,vertical=-uy-.392
 const depth=uz+s*.22-c*.034-.152
 const orbit=Math.hypot(lateral,vertical)+handwheel.r
 // Stand off a close handle or incline towards one a little further
 // away. The live shoulder solver allows .11 m at this height.
 return depth>.142&&orbit<.439&&Math.hypot(orbit,Math.max(.193,depth-.084))<.49
}
const delays=[.0,.127,.216,.424]
const spans=[turnTime,1.938,5.847,6.232]
const ramp=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const offset=delays[2],duration=spans[2]
// Integral of smoothstep. This makes rotation monotone and invariant
// to frame pacing, with an exact rest angle once the tail is spent.
function turn(t){
 if(t<=0)return 0
 if(t>=duration)return t-duration*.5
 const a=t/duration
 return t*a*a*(1-.5*a)
}
function spindle(){
 let events=[],settled=0,rest=0,closed=false,last=-Infinity
 function set(t){
    if(!Number.isFinite(t)||t<0||t-last<turnTime+.021)return false
    // Only the most recent twelve seconds can affect a parcel of
    // steam still inside the hall. Collapse the tail analytically.
    while(events.length&&events[0].time<t-14){
       const q=events.shift()
       settled+=q.sign
       rest+=q.sign*(q.time+offset+duration*.5)
    }
    closed=!closed;last=t
    events.push({time:t,sign:closed?1:-1})
    return true
 }
 function loss(t,k){
    let value=settled
    for(let j=events.length-1;j>=0;j--){
       const q=events[j]
       value+=q.sign*ramp((t-q.time-delays[k])/spans[k])
    }
    return clip(value)
 }
 function clock(t){
    let elapsed=t*(1-settled)+rest
    for(let j=0;j<events.length;j++){
       const q=events[j]
       elapsed-=q.sign*turn(t-q.time-offset)
    }
    return elapsed
 }
 return {
   set,clock,loss,ready:t=>t-last>turnTime+.021,
   get last(){return last},get active(){return events.length>0},get closed(){return closed},
   get recordings(){return events.length}
 }
}
export const stationOrder=()=>bearings.map((_,i)=>i===closedSet?null:spindle())
export const admissions=stationOrder()

// Coordinates are in the bay's local frame. Approach the gauge rack
// from the service side. Looking past it or at the upper clock face
// should not offer to turn anything.
export function rackAction(player,registry=admissions){
 if(player.mode!=='walk'||player.lift||player.climb||player.pod||player.carStep)return
 const dx=player.x-shoreline.x
 if(dx< -4.905||dx>-.838)return
 const z=player.z-shoreline.z-handwheel.z
 const id=Math.floor((z+19.2)/9.6)
 const line=registry[id]
 if(!line||!line.ready(player.now))return
 const uz=z-bearings[id],ux=handwheel.x[id]-dx,uy=handwheel.y+shoreline.y-player.y
 if(uz<.117||uz>1.437||Math.abs(ux)>1.049||Math.abs(uy)>.92)return
 const a=player.yaw,b=player.pitch
 const along=ux*Math.sin(a)+uz*Math.cos(a)
 const proj=along*Math.cos(b)+uy*Math.sin(b)
 const length=Math.hypot(ux,uy,uz)
 if(length>1.546||proj<.856*length||proj<.0)return
 const miss=Math.sqrt(Math.max(0,length*length-proj*proj))
 if(miss>.264+.108*length)return
 return {id,label:line.closed?'Start pump':'Stop pump',subtle:true,use:()=>{
   const grip=onCentre(player,ux,uy,uz)
   const at=player.now+(grip?reachTime:0)
   if(!line.set(at))return false
   player.valveUntil=at+turnTime+releaseTime
   player.valveHand=grip?{id,at,x:shoreline.x+handwheel.x[id],y:handwheel.y+shoreline.y,
     z:shoreline.z+bearings[id]+handwheel.z,close:line.closed,yaw:player.yaw}:null
   return true
 }}
}

export const series=36,frequency=6
const fields=['engineOverride','governorLoss','wheelClosure','steamCut','streamCut','downstreamCut','splashCut']
function storage(size=1){return {value:new Float32Array(size*4)}}
export function gauges(){
 const u={boardAmps:storage(),boardMeters:storage(),crankState:storage(4),travelHistory:storage(series),bleedHistory:storage(series),jetHistory:storage(series)}
 for(let f of fields)u[f]=storage()
 return u
}
export function readGauges(u,t,registry=admissions){
 for(let id=0;id<4;id++){
    const line=registry[id]
    if(!line?.active){
       driveCycle(u.crankState.value,id,t,0)
       continue
    }
    const now=line.clock(t)
    u.engineOverride.value[id]=now+1
    u.wheelClosure.value[id]=line.loss(t,0)
    u.steamCut.value[id]=line.loss(t,1)
    u.governorLoss.value[id]=line.loss(t,2)
    driveCycle(u.crankState.value,id,now,u.governorLoss.value[id])
    u.streamCut.value[id]=line.loss(t,3)
    u.downstreamCut.value[id]=line.loss(t-.471,3)
    u.splashCut.value[id]=line.loss(t-.862,3)
    for(let k=0;k<series;k++){
       const then=t-k/frequency
       const key=4*k+id
       u.travelHistory.value[key]=line.clock(then)-now+k/frequency
       u.bleedHistory.value[key]=line.loss(then,1)
       u.jetHistory.value[key]=line.loss(then,3)
    }
 }
 readFeeders(u,t)
}

export const valveUniforms=`
#ifndef VALVE_UNIFORMS
#define VALVE_UNIFORMS 1
uniform vec4 crankState[4];
uniform vec4 engineOverride,governorLoss,wheelClosure,steamCut;
uniform vec4 streamCut,downstreamCut,splashCut;
#endif
`
export const openSpindle=`
 if(code==10){
    float a=wheelClosure[j]*${handwheel.angle.toFixed(8)};
    mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
    vec2 centre=vec2(vec4(${handwheel.x.map(x=>x.toFixed(5))})[j],${handwheel.y});
    p.xy=centre+spin*(p.xy-centre);
    n.xy=spin*n.xy;
    return;
 }
`
