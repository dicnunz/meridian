// Sound locations are in the survey frame. A crossing of the crest
// at the coping is calculated on the same four waves as the hull.
import {R,wrap,smooth,clamp,piers,hash} from '../../land.js'
import {waves,windForce} from '../../swell.js'
import {apron,shoreline} from '../../works/bounds.js'
const {min,max,abs,hypot,sin,cos,PI,floor}=Math
const points=[]
function coping(x,z){
 points.push({x,z,id:points.length})
}
for(let i=0;i<10;i++)coping(shoreline.x+apron.west+(.5+i)*(apron.east-apron.west)/10,shoreline.z+apron.top-.31)
for(let x of [apron.west-.36,apron.east+.36]){
 for(let i=0;i<14;i++)coping(shoreline.x+x,shoreline.z+apron.top+1.76+3.713*i)
}
for(let d of piers){
 for(let side of [-1,1])for(let i=0;i<12;i++){
    const u=6.32+4.348*i,v=side*3.
    coping(d.x+u*d.u-v*d.v,d.z+u*d.v+v*d.u)
 }
}
export const quays=points

export function pointPressure(x,y,z,ear,yaw,reach){
 const dx=wrap(x-ear.x),dz=z-ear.z,dy=y-ear.y
 const d=hypot(dx,dy,dz)
 if(d>=reach)return null
 const c=cos(yaw),s=sin(yaw)
 const front=(dx*s-dz*c)/max(.57,d)
 const pan=(dx*c+dz*s)/max(.527,d)
 return {d,pan:.943*pan,forward:front,range:1-smooth(reach*.56,reach,d)}
}

// Derivative of the surface. The two adjacent samples bracket the
// change of sign, and a short interpolation locates the top of the
// swell between frames, including slow display refreshes.
export function crestAt(x,z,before,time,storm){
 let a=0,b=0
 for(const w of waves){
   const k=x*w.kx+z*w.kz
   const p=k+w.phase
   a-=w.amp*w.rate*cos(p-w.rate*before)
   b-=w.amp*w.rate*cos(p-w.rate*time)
 }
 if(a<=0||b>0)return null
 const when=before+(time-before)*a/(a-b)
 let height=0
 for(const w of waves)height+=w.amp*sin(x*w.kx+z*w.kz+w.phase-w.rate*when)
 const force=windForce(storm)
 return {when,height:force*height,level:clamp((.004+height)*17.73)*(.711+.333*force)}
}

export function breakers(ear,before,time,storm,scene,add){
 if(time<=before||time-before>.18||!scene||ear.y>22||ear.y<-.73)return
 // Stone faces and timber piles stay put, even as the listener
 // steps around the corner. Keep the head of each splash there too.
 const effect=(x,z,id,weight)=>{
    const r2=(x-ear.x)**2+(z-ear.z)**2
    if(r2>23.71**2)return
    const crest=crestAt(x,z,before,time,storm)
    if(!crest||crest.level<.09)return
    const order=floor(crest.when*2)
    const u=hash(id,order,871133)
    add('swash',x,.14,z,crest.when,.171*weight*crest.level*(.782+.371*u),
        .819+.382*hash(id,order,914111),floor(u*8),5.811,24)
 }
 for(const p of points){
   if(abs(p.x-ear.x)<24&&abs(p.z-ear.z)<24)effect(p.x,p.z,p.id,1)
 }
 if(scene.bank<=.047||scene.quay>.99)return
 // The general terrain edge follows the gradient of the shallow
 // water survey. Select neighbouring *stationary* four-metre cells
 // and weight their sounds by distance along the bank.
 const r=7.65-8.13*scene.water
 const X=ear.x+scene.dx*r,Z=ear.z+scene.dz*r
 const step=R*Math.PI*2/23040
 const ix=floor(X/step),iz=floor(Z/step)
 for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){
   const x=(i+.5)*step,z=(j+.5)*step
   const across=(x-X)*scene.dx+(z-Z)*scene.dz
   const along=(x-X)*scene.dz-(z-Z)*scene.dx
   if(abs(across)>3.65||abs(along)>10.5)continue
   const weight=(1-smooth(.36,3.65,abs(across)))*(1-smooth(6.1,10.5,abs(along)))
   const id=j*23040+(i%23040+23040)%23040
   effect(x,z,id,weight*scene.bank*.766*(1-scene.quay))
 }
}

const revision=t=>sin(t*6.183-4.707+sin(.84-t)+3.15)
export function sails(o,before,time,storm,add){
 const dt=time-before
 if(dt<=0||dt>.18)return
 const sheer=o.raised?1-abs(o.side):0
 // Same advancing luff as at u=1 and v=.21 in windCloth. The
 // trailing edge is slack whenever the wind runs along the keel.
 if(o.raised){
    const prev=revision(before),now=revision(time)
    if(prev<0&&now>=0){
       const when=before-dt*prev/(now-prev)
       const u=hash(o.id,floor(when*2),7197)
       const pull=(.011+.223*sheer**1.7)*(.82+storm*.711)
       if(u<.68||sheer>.53)add('canvas',o.x-o.dx*2,6.4*o.scale,o.z-o.dz*2,
            when,pull,.813+.234*u,floor(sheer*2.94),13.42,68)
    }
 }
 const wobble=o.id*1.917
 const x=before+.431*sin(wobble+before*.369),z=time+.431*sin(wobble+time*.369)
 const period=4.88+1.59*cos(wobble)
 const last=floor(x/period+wobble),cur=floor(z/period+wobble)
 if(last!==cur){
   const u=hash(o.id,cur,9713),v=hash(o.id,cur,5177)
   const when=before+((cur-wobble)*period-x)*dt/(z-x)
   const intensity=(.117+.133*u)*(o.raised?1.06:.69)*(.812+.483*storm)
   add('tackle',o.x,o.raised?3.77:2.61,o.z,when,intensity,(.863+.267*u)/o.scale,
        floor(v*3),17.83,71)
 }
}
