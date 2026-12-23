// Keep the full periodic cache in CPU memory. A crown exists during
// only the first ~90 ms and is resolved in the near field. Compact
// separate batches for the sheet and free droplets before upload.
// The GPU performs the exact phase and shelter tests in both views.
import {arrivalPhase} from './cloudburst.js'
import {apron,shoreline,width,length} from '../works/bounds.js'
const {abs,floor,fround}=Math
export function impactLevel(x,z,level){
 // The player's feet cross the quay as a continuous threshold. The
 // crown sits on the actual cast surface below that threshold.
 const v=z-shoreline.z
 if(v<apron.top||v>apron.bottom)return level
 const u=x-shoreline.x
 if(u<apron.west||u>apron.east||abs(level-shoreline.y)>.003)return level
 if(abs(u)>width)return level-.006
 return level-(v< -length?.0045:v>length?.0205:0)
}
export class Rebounds {
 constructor(cache){
   this.cache=cache
   this.sheets=new Float32Array(cache.anchors.length)
   this.spray=new Float32Array(cache.anchors.length)
   this.hits=this.drops=0
 }
 collect(x,y,z,clock,rain){
   const a=this.cache.anchors,b=this.spray,c=this.sheets
   clock=fround(clock)
   const time=clock-4096*floor(clock/4096)
   const edge=1.131*fround(rain)+.00025
   let h=0,d=0
   for(let i=0;i<a.length;i+=4){
      const dx=a[i]-x,dy=a[i+1]-y,dz=a[i+2]-z
      const dist=dx*dx+dy*dy+dz*dz
      if(dist>158.)continue
      const seed=a[i+3]
      const rate=1.5+floor(seed*12)/16
      const phase=fround(fround(time*rate)+arrivalPhase(seed))
      const whole=floor(phase)
      const progress=phase-whole
      const active=seed*31+whole*(159/256)
      // Retain events within a highp ulp of a wrap for devices that
      // fuse the multiply/add in the matching shader.
      const wrap=progress>.998||progress<.002
      if(!wrap&&active-floor(active)>edge)continue
      const age=progress/rate
      if(!wrap&&age>.243)continue
      b[d++]=a[i];b[d++]=a[i+1];b[d++]=a[i+2];b[d++]=seed
      if(dist>42.5||(!wrap&&age>.096))continue
      c[h++]=a[i];c[h++]=a[i+1];c[h++]=a[i+2];c[h++]=seed
   }
   this.drops=d>>2
   this.hits=h>>2
 }
}
