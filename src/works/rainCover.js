import {shoreline,width as W,length as L,loft,porte} from './bounds.js'
import {front,span,lipZ} from './portico.js'
import {annex as A} from './walkways.js'
import {receiving as S} from './dockplan.js'

const back=L+porte.back,frontEdge=L+porte.front,end=frontEdge+porte.gutter
const fall=(porte.top-porte.low)/(frontEdge-back),centre=(back+end)*.5
const entry=[shoreline.x+porte.x,shoreline.y+2.38,shoreline.z+centre,porte.width/2,2.76,(end-back)*.5]
function southGlass(x,z){
 if(z<=back||z>=end||Math.abs(x-porte.x)>=entry[3])return -1e4
 return Math.max(porte.low,porte.top-fall*(z-back))
}
export function entranceCover(p){
 const y=p.y-shoreline.y
 return y>-.36&&y<southGlass(p.x-shoreline.x,p.z-shoreline.z)?entry:null
}
const bay=[shoreline.x+S.x,shoreline.y+2.1,shoreline.z+S.z,S.half+.27,2.32,S.run+.246]
export function bayCover(p){
 const u=p.x-bay[0]
 return Math.abs(u)<bay[3]&&Math.abs(p.z-bay[2])<bay[5]&&p.y>shoreline.y-.4&&p.y<shoreline.y+4.36+.169*u?bay:null
}
// Fixed roofs in the survey frame, independent of which side of the
// doorway the observer is standing on. Test the whole vertical range,
// from the pump pit to the ridge above the trusses.
export function canopyHeight(x,z){
 const f=Math.abs(x),q=Math.abs(z)
 if(f<W+.411&&q<L+.363){
   if(f<3.84)return 16.39-.188*(f-1.92)
   return 11.403+(W-f)*.425
 }
 if(x>A.west-.275&&x<A.east+.416&&q<A.end+.266){
   if(z>A.shed[0]-.135&&z<A.shed[1]+.135)return 6.947+.119*(x-A.west)
   return loft+.055
 }
 if(z>lipZ&&z< -L-.221&&Math.abs(x-front)<span+.282){
   const r=(x-front)/(span+.282)
   return 4.614-.833*r*r
 }
 if(z>back&&Math.abs(x-porte.x)<entry[3])return southGlass(x,z)
 if(Math.abs(x-S.x)<bay[3]&&Math.abs(z-S.z)<bay[5])return 4.361+.169*(x-S.x)
 return -1e4
}
const n=x=>x.toFixed(6)
export const shelter=`
bool belowPlant(vec3 point){
  vec3 p=point-vec3(${n(shoreline.x)},${n(shoreline.y)},${n(shoreline.z)});
  vec2 a=abs(p.xz);
  if(a.y>36.5||a.x>20.||p.y>17.1)return false;
  if(a.x<${n(W+.411)}&&a.y<${n(L+.363)}){
     float ceiling=a.x<3.84?16.39-.188*(a.x-1.92):11.403+(${n(W)}-a.x)*.425;
     return p.y<ceiling;
  }
  if(p.x>${n(A.west-.275)}&&p.x<${n(A.east+.416)}&&a.y<${n(A.end+.266)}){
     if(p.z>${n(A.shed[0]-.135)}&&p.z<${n(A.shed[1]+.135)})return p.y<6.947+.119*(p.x-(${n(A.west)}));
     return p.y<${n(loft+.055)};
  }
  float f=(p.x-${n(front)})/${n(span+.282)};
  if(p.z>${n(lipZ)}&&p.z<${n(-L-.221)}&&abs(f)<1.)return p.y<4.614-.833*f*f;
  if(p.z>${n(back)}&&p.z<${n(end)}&&abs(p.x-${n(porte.x)})<${n(entry[3])}){
     return p.y<max(${n(porte.low)},${n(porte.top)}-${n(fall)}*(p.z-${n(back)}));
  }
  vec2 q=p.xz-vec2(${n(S.x)},${n(S.z)});
  return abs(q.x)<${n(bay[3])}&&abs(q.y)<${n(bay[5])}&&p.y<4.361+.169*q.x;
}
`
