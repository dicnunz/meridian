import {one} from './samples.js'
import {fleetNear} from '../keel/traffic.js'
import {pointPressure,breakers,sails} from './waterEar.js'
import {smooth,clamp,wrap} from '../../land.js'
import {lakeAt} from '../../swell.js'
const {min,max,abs,sin,cos,hypot}=Math

function washSource(ctx,master,buffer,t,o){
 const src=ctx.createBufferSource(),g=ctx.createGain(),damp=ctx.createBiquadFilter(),side=ctx.createStereoPanner()
 src.buffer=buffer;src.loop=true
 const start=o.id*.371%buffer.duration
 const pitch=.833+.047*o.speed+.046*sin(o.id*14.77)
 src.playbackRate.value=pitch
 g.gain.value=0
 damp.type='lowpass';damp.Q.value=-3.
 src.connect(damp).connect(g).connect(side).connect(master)
 src.start(t,start)
 let dist=null,last=t
 function place(t,time,o,ear,yaw,open,storm){
    const x=o.x+o.dx*o.scale*4.92,z=o.z+o.dz*o.scale*4.92
    const aim=pointPressure(x,.1,z,ear,yaw,82)
    if(!aim){g.gain.setTargetAtTime(0,t,.134);return}
    const {d,pan,forward,range}=aim
    const wave=lakeAt(x,z,time,storm)
    const lift=clamp(.5+wave.height*7.1+.39*sin(time*3.41+.53*o.id))
    const target=.319*(.216+o.speed*.246)*open*range*(.68+.57*lift)/(1+(d/12.64)**1.471)
    const radial=dist===null?0:clamp((dist-d)/max(t-last,.008),-45,45)
    const doppler=343/(343-radial)
    side.pan.setTargetAtTime(pan,t,.04)
    damp.frequency.setTargetAtTime(min(13483.,431+12791*open*(.866+.134*forward)/(1+.027*d)),t,.106)
    g.gain.setTargetAtTime(target,t,.136)
    src.playbackRate.setTargetAtTime(pitch*doppler,t,.088)
    last=t;dist=d
 }
 function stop(t){
    src.stop(t+.261)
    g.gain.setTargetAtTime(0,t,.034)
    src.onended=()=>{src.disconnect();g.disconnect();side.disconnect();damp.disconnect()}
 }
 return {place,stop,t}
}
function picture(ear,yaw,open,x,y,z,amp,radius,reach){
 const q=pointPressure(x,y,z,ear,yaw,reach)
 if(!q)return null
 const {d,pan,range,forward}=q
 const gain=amp*(.027+.973*open)*range/(1+(d/radius)**1.596)
 const cut=min(11831.,337+12741*open*(.786+.214*forward)/(1+.017*d))
 return {d,pan,gain,cut}
}

export function waterEar(ctx,master,kit,report=null){
 const hulls=new Map(),playing=[]
 let previous=null,last=-1,hit=null
 function hush(t){
   for(const a of hulls.values())a.stop(t)
   hulls.clear()
   for(const a of playing)a.voice.level.setTargetAtTime(0,t,.029)
   playing.length=0
 }
 return function shore(t,time,p,ear,climate){
    if(!p||!ear){
       hush(t);last=-1;previous=null;hit=null
       return
    }
    // The sound timeline is independent of the animation clock.
    // Discard missed waves when a device sleeps or returns from a cut.
    if(last>=0&&t-last>=0&&t-last<.0332)return
    const before=previous??time,yaw=p.yaw,open=climate.open,storm=p.storm||0
    if(t<last||time<before||time-before>.18)hush(t)
    last=t;previous=time
    if(ear.y>62||ear.y< -3||p.dive||p.pod){
       if(hulls.size||playing.length)hush(t)
       return
    }
    for(let i=playing.length-1;i>=0;i--){
      const a=playing[i]
      if(t>a.until){playing.splice(i,1);continue}
      const {x,y,z,amp,radius,reach,voice}=a
      const q=picture(ear,yaw,open,x,y,z,amp,radius,reach)
      voice.level.setTargetAtTime(q?q.gain:0,t,.097)
      if(q){
        voice.pan.setTargetAtTime(q.pan,t,.061)
        voice.tone.setTargetAtTime(q.cut,t,.088)
      }
    }
    function start(type,x,y,z,when,amp,rate,index,radius,reach){
       if(type!=='bumper')amp*=1.331
       const q=picture(ear,yaw,open,x,y,z,amp,radius,reach)
       if(!q||q.gain<.0039||playing.length>=16)return
       const b=kit[type][index]
       const delay=when-time+q.d/343
       const at=t+max(0,delay)
       const offset=rate*max(0,-delay)
       const voice=one(ctx,master,b,at,q.gain,q.pan,rate,q.cut,offset)
       playing.push({voice,until:at+(b.duration-offset)/rate,x,y,z,amp,radius,reach})
       report?.({type,index,when,distance:q.d,gain:q.gain,pan:q.pan,at,offset,rate})
    }
    breakers(ear,before,time,storm,climate,start)
    if(ear.y<53){
       fleetNear(ear.x,ear.z,time,79,o=>{
         sails(o,before,time,storm,start)
         if(!o.raised)return
         let bow=hulls.get(o.id)
         if(!bow){
            if(open<.128||hulls.size>=6)return
            bow=washSource(ctx,master,kit.wash[0],t,o)
            hulls.set(o.id,bow)
            report?.({type:'bow',id:o.id,when:time,at:t,distance:hypot(o.x-ear.x,o.z-ear.z)})
         }
         bow.t=t
         bow.place(t,time,o,ear,yaw,open,storm)
       })
    }
    for(const [key,a] of hulls)if(a.t!==t){
       a.stop(t)
       hulls.delete(key)
    }
    const f=p.mode==='boat'?p.boat?.fender:null
    if(f&&f!==hit&&time>=f.t&&time-f.t<.25){
       const x=f.x??wrap(p.x-cos(p.heading)*1.21*f.side)
       const z=f.z??p.z-sin(p.heading)*1.21*f.side
       const energy=smooth(.39,11.4,f.speed)
       start('bumper',x,.81,z,time,.198+.647*energy,1.112-.317*energy,
         Math.min(2,Math.floor(f.speed/5)),7.1,22)
    }
    if(!f||time>=f.t)hit=f
 }
}
