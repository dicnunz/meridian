import {admissions,handwheel,rackAction,stationOrder,gauges,readGauges,frequency,series,turnTime} from '../../src/works/admission.js'
import {rates,offset} from '../../src/works/crank.js'
import {worksPoint,bearings} from '../../src/works/bounds.js'
import {glandSample} from '../../src/works/resonance.js'
import assert from 'node:assert/strict'

let grabs=0,attempts=0
for(let i=0;i<4;i++){
  const [x,y,z]=worksPoint(handwheel.x[i],1.72,bearings[i]+handwheel.z+.865)
  const player={x,y,z,mode:'walk',pitch:Math.atan2(handwheel.y-1.72,.865),yaw:0,now:4.01}
  assert(!rackAction({...player,yaw:Math.PI}))
  assert(!rackAction({...player,pitch:.189}))
  assert(!rackAction({...player,mode:'drive'}))
  assert(!rackAction({...player,z:z-1.711}))
  assert(!rackAction({...player,z:z+2}))
  const act=rackAction(player)
  if(!rates[i]){
     assert(!act)
     continue
  }
  assert.equal(act.id,i)
  assert.equal(act.label,'Stop pump')
  assert(act.use())
  grabs++
  assert(!act.use())
  assert(!rackAction(player))
  const line=admissions[i]
  for(let k=1;k<72;k++){
     assert(!rackAction({...player,now:player.now+k*turnTime/72}))
     attempts++
  }
  const a=line.clock(11.8)
  assert(Math.abs(line.clock(1491)-a)<1e-12)
  assert.equal(line.loss(11.8,2),1)
  assert.equal(line.loss(11.8,3),1)
  player.now=12.7
  const start=rackAction(player)
  assert.equal(start.label,'Start pump')
  assert(start.use())
  assert.equal(line.loss(12.7,3),1)
  assert.equal(line.loss(21,3),0)
  assert(Math.abs(line.clock(21)-21+12.7-4.01)<1e-12)
  grabs++
}
let seed=54382
const next=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
let velocity=0,phase=0,air=0,water=0,active=0,max=0,stops=0,back=0
const bank=stationOrder(),u=gauges()
const origin=41123.52
const limits=[origin,origin+1,Infinity,origin+2]
let last=origin
let status=[origin,origin,origin,origin]
for(let k=0;k<48017;k++){
   const dt=1/(24+next()*478)
   const t=last+dt
   for(let id=0;id<4;id++){
      const line=bank[id]
      if(!line)continue
      if(t>=limits[id]){
         assert(line.set(t))
         if(next()<.35)back++
         limits[id]=t+1.107+(back%2?.274:7.24)*next()**1.45
         max=Math.max(max,line.recordings)
         stops++
      }
   }
   readGauges(u,t,bank)
   for(let id of [0,1,3]){
      const line=bank[id]
      const now=line.clock(t)
      const omega=1-line.loss(t,2)
      const eps=.00031
      const v=(line.clock(t+eps)-line.clock(t-eps))/(2*eps)
      velocity=Math.max(velocity,Math.abs(omega-v))
      assert(now>=status[id]-1.e-10&&now-status[id]<=dt+1e-9)
      status[id]=now
      if(!line.active)continue
      const tau=u.engineOverride.value[id]-1
      const age=(series-1.01)*next()/frequency
      const q=age*frequency,lo=Math.floor(q),i=lo*4+id,a=q-lo
      const blend=f=>f.value[i]*(1-a)+a*f.value[i+4]
      const cycle=(tau-age+blend(u.travelHistory))*rates[id]+offset[id]
      phase=Math.max(phase,Math.abs(cycle-(line.clock(t-age)*rates[id]+offset[id])))
      air=Math.max(air,Math.abs(blend(u.bleedHistory)-line.loss(t-age,1)))
      water=Math.max(water,Math.abs(blend(u.jetHistory)-line.loss(t-age,3)))
      active++
   }
   last=t
}
const sounds=[false,true].map(c=>{
   const data=glandSample(c,turnTime)
   const peak=Math.max(...data.map(Math.abs))
   const rms=Math.sqrt(data.reduce((a,b)=>a+b*b,0)/data.length)
   assert(peak<.46&&rms>.012&&rms<.11)
   return {peak,rms}
})
console.log({grabs,attempts,stops,active,max,velocity,phase,air,water,sounds})
assert(max<=14&&velocity<.00001&&phase<.011&&air<.013&&water<.0021)
