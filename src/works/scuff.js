// A stiff, curled leaf catches air briefly. Model lift about the rib,
// torsion about the petiole and much stronger damping on damp stone.
// Each blade retains its place after it settles.
import * as T from 'three'
import {contours} from './venation.js'
import {tubEdge} from './beds.js'
import {obstructed} from './drift.js'
import {leafContacts} from './leafContacts.js'
const {cos,sin,abs,floor,min,max}=Math
const hz=120,h=1/hz
const clamp=x=>max(0,min(1,x))
const ease=t=>t*t*(3-2*t)
const block=(p,x,z)=>obstructed(x,z,p.len*.689)||tubEdge(x,0,z,p.len*.689)
function blade(buffer,k){
 const a=buffer.array
 const size=a[k+3],theta=Math.atan2(a[k+10],a[k+8])
 const type=-a[k+15]-16
 return {
    buffer,k,len:size,theta,wide:a[k+7],wear:a[k+11],
    x:a[k]+a[k+8]*size*.52,z:a[k+2]+a[k+10]*size*.52,
    vx:0,vz:0,vy:0,y:0,speed:0,tumble:0,spin:0,
    dye:[a[k+12],a[k+13],a[k+14]],phase:(type-floor(type))*Math.PI*2,
    first:floor(type)*136,t:0,wet:0
 }
}
function colour(p,wet){
 const a=p.buffer.array,k=p.k+12
 const exposure=1-.193*wet
 p.wet=wet
 a[p.k+11]=p.wear*(1-.783*wet)
 a[k]=p.dye[0]*exposure
 a[k+1]=p.dye[1]*exposure
 a[k+2]=p.dye[2]*exposure
}

// Evaluate the underside of the same 33x5 folded leaf that is rendered
// by measuredBlade. The lowest visible point, wherever it falls on the
// rim during a roll, is supported by the stone.
export function support(p,across,along,up){
 if(!across&&!along)return 0
 const age=p.wear*(1-.783*p.wet),roll=.082+.378*age,ridge=.042+.133*age
 const curl=.011+.093*age+.028*sin(p.phase)
 let low=1e9
 for(let j=p.first,end=j+132;j<end;j+=4){
   const a=contours[j],step=(contours[j+1]-a)*.25
   const t=contours[j+2],rise=t*(curl*t+.022),m=contours[j+3]
   const base=t*along
   for(let i=0;i<=4;i++){
      const q=a+i*step,x=q*p.wide,r=abs((q-m)*p.wide)
      const fan=max(0,r*(r*roll+ridge)+rise)
      low=min(low,base+x*across+up*fan)
   }
 }
 return -low*p.len
}
function pose(p){
 const k=p.k,a=p.buffer.array
 const f=ease(clamp(p.y/(.054+.32*p.len)))
 const tilt=f*(.716*sin(p.phase+p.tumble*.798)-.21*p.vy)
 const turn=f*(1.448*sin(p.phase*.6+p.tumble)+.407*sin(p.tumble*1.877))
 const c=cos(p.theta),s=sin(p.theta),u=sin(tilt),v=cos(tilt)
 const r=sin(turn),m=cos(turn)
 const dx=c*v,dz=s*v
 const bottom=support(p,v*r,u,m*v)
 const reach=p.len*.52
 a[k]=p.x-reach*dx
 a[k+1]=.00074+p.y+bottom
 a[k+2]=p.z-reach*dz
 a[k+4]=-s*m-c*u*r
 a[k+5]=v*r
 a[k+6]=c*m-s*u*r
 a[k+8]=dx
 a[k+9]=u
 a[k+10]=dz
}
function advance(p){
 const on=p.y===0&&p.vy<=0
 const drag=on?.902-.165*p.wet:.978
 p.vx*=drag
 p.vz*=drag
 p.spin*=drag
 p.tumble+=p.speed*h
 p.theta+=h*p.spin
 let x=p.x+h*p.vx,z=p.z+h*p.vz
 if(block(p,x,z)){
   const openX=!block(p,x,p.z),openZ=!block(p,p.x,z)
   const alongX=openX&&(!openZ||abs(p.vx)>abs(p.vz))
   if(alongX)p.x=x
   else p.vx*=-.233
   if(openZ&&!alongX)p.z=z
   else p.vz*=-.233
   p.spin*=-.47
 }else{p.x=x;p.z=z}
 if(!on){
   // Vertical drag rises as the blade falls broadside. Capillary
   // adhesion removes the last bounce at the water's edge.
   p.vy-=h*(9.81+.989*p.vy*abs(p.vy))
   p.y=max(0,p.y+h*p.vy)
   if(!p.y)p.vy=p.vy< -1.04?-p.vy*.197*(1-p.wet):0
 }
 return p.y>0||p.vy>0||p.vx*p.vx+p.vz*p.vz>.00018||abs(p.spin)>.084
}
export function scuff(objects,film,u,level=0){
 const beds=[],rows=[],active=new Set(),changed=new Set(),contacts=[]
 const shade=leafContacts(u,level)
 const stats={hit:0,blown:0,stuck:0,lifted:0,settled:0,events:0}
 for(const o of objects){
   if(!o.userData.options.drift)continue
   const g=o.geometry
   const group=g.attributes.leafRoot.data
   group.setUsage(T.DynamicDrawUsage)
   const blades=[]
   for(let i=0;i<group.array.length;i+=16)blades.push(blade(group,i))
   beds.push({g,group})
   rows.push(...blades)
 }
 let weather=-1,previous=null,draft=null
 // A contact can land between two draws. Its physical clock, not the
 // first frame that notices it, determines distance and rotation.
 function contact(x,z,angle,side,t,speed){
   if(contacts.length>23)contacts.shift()
   contacts.push({x,z,angle,side,t,speed})
 }
 function launch(p,t,u,v,lift,spin){
   p.t=floor(t*hz)
   p.vx=u;p.vz=v;p.vy=lift
   p.spin=spin
   p.speed=9.61+abs(spin)*.647
   p.tumble=0
   active.add(p)
   if(lift>.39)stats.lifted++
 }
 function strike({x,z,angle,side,t,speed}){
   const s=sin(angle),c=cos(angle)
   const gait=min(1,.116+.187*speed)
   stats.events++
   for(const p of rows){
     const dx=p.x-x,dz=p.z-z
     if(abs(dx)>.562||abs(dz)>.562||p.y>.13)continue
     const a=dx*c+dz*s,b=dx*s-dz*c
     const u=a/(.158+.159*gait+p.len*.31),v=(b-.064)/(.251+.138*gait+p.len*.28)
     const fraction=1-u*u-v*v
     if(fraction<=0)continue
     const off=a<0?-1:a>0?1:side
     const damp=max(p.wet,film.wet(p.x,p.z,weather))
     if(damp>.93&&abs(a)<.052&&abs(b)<.141){
        stats.stuck++
        continue
     }
     const dry=1-.917*damp
     const power=dry*ease(fraction)*(.443+1.171*gait)
     if(power<.029)continue
     const puff=.834+.214*sin(p.phase*3.57)
     const sideForce=power*off*(.592+.639*abs(u)+.231*cos(p.phase))
     const forward=power*(.643+1.044*v+.381*puff)
     const lift=power*puff*(.61+.926*dry)
     stats.hit++
     launch(p,t,c*sideForce+s*forward,s*sideForce-c*forward,lift,off*power*(7.62+5.571*sin(p.phase)))
   }
 }
 // Gusts through the lake and orchard doors reach only a few loose,
 // unpinned leaves in the exposed strip. The wet ones stay put.
 function blow(n,eye){
   const t=n*1.25
   const gust=sin(1.347*n)*.65+cos(1.379+.257*n)*.55+.636*weather
   if(gust<.729||eye.y>6.19)return
   for(const p of rows){
     if(p.wet>.192||abs(p.z-eye.z)>10||active.has(p))continue
     const side=p.x>7.27&&abs(p.z+7.2)<1.319
     const lake=abs(p.z)>22.987&&abs(p.x-4.73)<1.714
     if(!side&&!lake)continue
     if(sin(p.x*37.6+p.z*3.11+p.phase+n*1.28)<.976)continue
     const mass=.891+p.len*3.13
     const force=(gust-.512)*(.522+.41*cos(p.phase*7.98))/mass
     if(force<.199)continue
     const sideways=sin(.976*p.phase)*.532
     const wind=side?0:p.z>0?1:-1
     stats.blown++
     launch(p,t,side?-force:sideways*force,side?sideways*force:-wind*force,1.364*force,force*11.04*sideways)
   }
 }
 const moved=new Set(),asleep=[]
 function simulate(now){
   for(const p of active){
     const limit=min(p.t+216,now)
     let moving=now>=p.t
     while(p.t<limit&&moving){
       p.t++
       moving=advance(p)
       if(p.y<.002)p.wet=max(p.wet*.987,film.wet(p.x,p.z,weather))
     }
     if(!moving||p.t<now){
       p.vx=p.vz=p.vy=p.y=p.spin=0
       stats.settled++
       active.delete(p)
       asleep.push(p)
     }
     moved.add(p)
   }
 }
 const point=new T.Vector3()
 function update(eye,t,storm,sun){
   if(!rows.length)return
   const now=floor(t*hz)
   const distant=eye.x< -3||eye.x>17||abs(eye.z)>32||eye.y>7.181
   if(distant&&!contacts.length&&!active.size){draft=null;shade.bounds.w=0;return}
   const humid=Math.round(storm*32)/32
   if(humid!==weather){
     weather=humid
     for(const p of rows){
       const wet=film.wet(p.x,p.z,weather)
       if(abs(wet-p.wet)>.013){
         colour(p,wet)
         changed.add(p.buffer)
       }
     }
   }
   // Resolve queued impulses on their own ticks, even when two
   // separate contacts arrive during one slow draw.
   const n=floor(t*.8)
   let gust=draft!==null&&draft+1===n
   draft=n
   const before=stats.hit+stats.blown
   for(let i=0;i<contacts.length;){
     if(contacts[i].t>t+.00001){i++;continue}
     const hit=contacts.splice(i,1)[0]
     if(hit.t<t-.8)continue
     if(gust&&n*1.25<hit.t){
       simulate(n*150)
       blow(n,eye)
       gust=false
     }
     simulate(floor(hit.t*hz))
     strike(hit)
   }
   if(gust){
     simulate(n*150)
     blow(n,eye)
   }
   simulate(now)
   for(const p of moved){
     colour(p,p.wet)
     pose(p)
     changed.add(p.buffer)
   }
   const refresh=previous===null||before!==stats.hit+stats.blown
   for(const {group,g} of beds){
     if(!changed.has(group))continue
     group.needsUpdate=true
     const a=group.array
     // Retain generous bounds during flight. An often-kicked blade may
     // eventually travel well beyond its original sill or doorway.
     const box=g.boundingBox
     for(let i=0;i<a.length;i+=16){
       point.fromArray(a,i)
       const d=a[i+3]*1.27
       box.expandByPoint(point.addScalar(-d))
       box.expandByPoint(point.addScalar(2*d))
     }
     box.getBoundingSphere(g.boundingSphere)
   }
   changed.clear()
   previous=now
   shade.update(eye,rows,sun,refresh,active,asleep)
   moved.clear();asleep.length=0
 }
 return {update,contact,stats,active,rows,shade}
}
