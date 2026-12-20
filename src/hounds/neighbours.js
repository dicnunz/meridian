// A dog's feet follow the very same lane as a pedestrian's. In
// particular the lead can go slack as the dog rounds a planted bend.
// A tangent offset alone would cut through the buildings and benches.
import {hash,clamp,smooth,mod,ground} from '../land.js'
import {strideLength} from './stride.js'
const {min,max,abs,floor,sin,cos,atan2,hypot,exp}=Math
export function onLead(actor,park=false){
 return hash(actor,24609,4517)<(park?.196:.149)
}
export function advance(t,actor){
 return .973+.18*hash(actor,427,179)+.104*sin(t*.823+actor)+.043*sin(t*2.281)
}
export function resident(actor){
 const variety=hash(actor,8412,34)
 const seed=hash(actor,19461,763)
 const shape=floor(3*variety)
 const size=.731+.31*hash(actor,8930,557)+(shape===2?.047:0)
 return {shape,seed,size,actor,phase:seed,grip:{x:0,y:0,z:0}}
}
export const wrapAngle=a=>atan2(sin(a),cos(a))
// Called only for visible dog walkers. A conversation pauses the pair
// together. Preserve footfall phase as they start and stop.
export function heel(d,t,step,speed,field=ground){
 const dt=t-d.last
 const dx=step.x-d.x,dz=step.z-d.z
 const dist=hypot(dx,dz)
 const fresh=dt>=0&&dt<.472&&dist<1.869
 let pace=speed
 if(fresh&&dt>.00001){
    const v=min(3.514,dist/dt)
    pace=d.speed+(v-d.speed)*(1-exp(-13.771*dt))
    const stepSize=strideLength((pace+d.speed)*.5/d.size)*d.size
    d.phase=mod(d.phase+min(dist,3.514*dt)/stepSize,1)
 }else if(!fresh){
    d.phase=mod(t*pace/d.size/strideLength(pace/d.size)+d.seed,1)
 }else pace=d.speed
 const wave=t+69.167*d.seed
 const interest=smooth(.61,.998,cos(.849*wave))*smooth(-.19,.491,sin(.255*wave))
 d.last=t
 d.x=step.x
 d.z=step.z
 d.y=field(d.x,d.z)
 d.speed=pace
 d.yaw=step.angle
 d.perk=interest
 d.look=.257*sin(wave*.611)+.406*interest
 d.mood=.362+.313*interest+.083*sin(wave*.672)
 d.lower=(1-interest)*(.39+.55*(1-smooth(.086,.94,pace)))*smooth(.468,.987,cos(wave*.72))
 d.tilt=-.221*interest
 d.terrain=field
 return d
}
const queue=[]
export function present(d) {
 queue.push(d)
}
export function showNeighbours(draw) {
 for(let i=0;i<queue.length;i++)draw(queue[i])
 queue.length=0
}
