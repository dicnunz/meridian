// A coat check keyed by the person, not a transient draw index. Wait
// for a sustained shower before opening. Carry a closed umbrella while
// the road is still wet. Changes of direction reverse the current motion.
import {hash,smooth} from '../land.js'
const {min,max}=Math
export function carries(id){return hash(id,621,308)>=.156}
export function unfurl(){
  const walkers=new Map()
  let cleared=-Infinity
  function attend(id,t,wet,road,cloud,snow){
    if(!carries(id)||snow>.49)return
    let w=walkers.get(id)
    if(w&&(t<w.t-.0001||t-w.t>1.55)){
      walkers.delete(id)
      w=null
    }
    if(!w){
       const willing=hash(id,671,231)
       if(wet<.001&&road<.047&&cloud<.22+.29*willing)return
       const urge=.019+.214*willing*willing
       const already=wet>urge
       w={urge,open:already,phase:already?1:0,t,at:t,lift:0,fan:0,
          delay:.374+2.914*hash(id,451,59),speed:.671+.465*hash(id,739,7),
          stand:3.817+17.523*hash(id,103,143),rock:6.283*hash(id,93,712)}
       walkers.set(id,w)
    }
    const dt=max(0,t-w.t)
    w.t=t
    const crossed=w.open?wet<w.urge*.259:wet>w.urge
    if(!crossed)w.at=t
    else if(t-w.at>(w.open?w.stand:w.delay)){
       w.open=!w.open
       w.at=t
    }
    w.phase=w.open?min(1,w.phase+dt*w.speed):max(0,w.phase-dt*w.speed*.738)
    w.lift=smooth(0,.681,w.phase)
    w.fan=smooth(.542,1,w.phase)
    w.pull=4*w.fan*(1-w.fan)
    return w
  }
  function trim(t){
    if(t>=cleared&&t-cleared<.627)return
    for(const [k,state] of walkers)if(t-state.t>1.55||state.t>t+.001)walkers.delete(k)
    cleared=t
  }
  return {attend,trim,count:()=>walkers.size}
}
// The ten gores fold around the crown. Every point travels on the arc
// of its rib. The sliding runner underneath follows the stretchers.
export function ribs(p,frame,runner,end){
  const r=new Float32Array(p.length)
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2]
    const d=Math.hypot(x,z)
    if(j>=frame){
       if(j>=runner&&j<end)r[j+2]=.253
       continue
    }
    if(d<.009){
       if(y<.714)r[j+2]=.253
       continue
    }
    // Alternating pleats tuck into the gap between adjacent ribs.
    const phi=Math.atan2(x,z)
    const slope=1.037-y
    const length=Math.hypot(d,slope)
    const fold=(.054-.029*Math.cos(10*phi))*(.397+length)
    r[j]=Math.atan2(d,slope)-Math.asin(min(.875,fold))
    r[j+1]=d
  }
  return r
}
export const ribsVertex=`
  attribute vec3 hinge;
  uniform vec3 shelterPose;
  vec3 dome(vec3 p){
     float closed=1.-shelterPose.x;
     if(hinge.y>.0001){
       float a=hinge.x*closed;
       float x=cos(a),y=sin(a),drop=1.037-p.y;
       float span=x*hinge.y-y*drop;
       p.xz*=span/hinge.y;
       p.y=1.037-(drop*x+hinge.y*y);
       // Wind flexes the outer hem only. The cap stays on the pole.
       float wave=sin(shelterPose.z+6.*p.x-3.11*p.z+3.973*clock);
       p.y+=span*span*(.006+.027*storm)*wave;
     }else p.y-=hinge.z*closed;
     p.y*=shelterPose.y;
     return p;
  }
`
