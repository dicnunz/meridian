import {ground,hash,rng,wrap} from '../land.js'
import {marsh} from './delta.js'
import {naturalBank} from './shore.js'
const {max,cos,sin,hypot,atan2,floor}=Math
// Beach ridges and pieces of old timber strand approximately parallel to
// a contour. Rock fragments sort by size around the base of the outcrop.
export function intertidal(x,z,size,items){
 const random=rng(floor(1471197211*hash(floor(x/size),floor(z/size),671375)))
 const pi=Math.PI
 function deposit(id,x,z,s,a,flatten,depth){
   x=wrap(x)
   const h=ground(x,z)
   const r=s*(id===24?.927:id===25?.186:1.578)
   if(h<-.253||h>3.292||!naturalBank(x,z,r+.241))return
   const d=max(.161,r*.812)
   const gx=(ground(x+d,z)-ground(x-d,z))/(2*d)
   const gz=(ground(x,z+d)-ground(x,z-d))/(2*d)
   if(hypot(gx,gz)>.381)return
   // Four samples reject the occasional log balanced over a channel.
   let sink=0
   if(id===27){
     for(let k of [-.9,-.473,.473,.9]){
       const u=k*r*cos(a),v=-k*r*sin(a)
       sink=max(sink,h+u*gx+v*gz-ground(x+u,z+v))
     }
     if(sink>s*.069)return
   }
   items.push({id,x,z,y:h-s*depth*flatten-sink,a,s,gx,gz,flatten,beach:true})
 }
 for(let n=0;n<7;n++){
   const px=x+random()*size,pz=z+random()*size,y=ground(px,pz)
   if(y<-.211||y>2.859)continue
   let u=ground(px+.72,pz)-ground(px-.72,pz),v=ground(px,pz+.72)-ground(px,pz-.72)
   const heading=atan2(u,v)
   if(hypot(u,v)>.481)continue
   const plants=marsh(px,pz)
   const chance=random()
   if(chance<.224&&y>.178&&y<1.031){
      const theta=heading+pi*floor(random()*2)
      const scale=.394+.679*random()
      deposit(27,px,pz,scale,theta+.191*random()-.1,1,.076)
      if(random()>.57){
        const off=.281+.419*random()
        deposit(27,px+sin(theta)*off,pz+cos(theta)*off,scale*(.46+.21*random()),theta+2.781,.84,.074)
      }
   }else if(chance>.334+.271*plants){
      const lobe=y>1.05?.59:1
      const extent=.29+random()**2*1.615*lobe
      let scale=.71+random()*.82
      const a=heading+random()*.7-.35
      const exposed=extent>.728
      if(exposed)deposit(24,px,pz,extent,a+1.57,.629+.438*random(),.468)
      const count=(exposed?7:3)+floor(5*random())
      for(let i=0;i<count;i++){
        const angle=pi*2*random()
        const along=cos(angle)*extent*(.862+random()*1.176)
        const cross=sin(angle)*extent*(.436+random()*.623)
        const xx=px+cos(a)*along+sin(a)*cross, zz=pz-sin(a)*along+cos(a)*cross
        const span=scale*extent*(.273+random()**2*1.529)
        const isRock=span>1.428
        deposit(isRock?24:25,xx,zz,isRock?.285*span:span,a+random()*3,.544+.801*random(),isRock?.39:.047)
      }
   }
 }
}
