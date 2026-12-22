import {sections,shoreCell,sx,sz,rush,blade,pad,flower,flags} from './shore.js'
import {mod,wrap} from '../land.js'
const {abs,min,max,floor,cos,sin,round,sqrt}=Math
export const sizes=[
 [146,655,2757],[287,1276,4160],[186,446,1660],[18,46,90],[61,151,487]
]

// A sliding tile window. Mask the reach per clump rather than trimming
// entire rows at a fixed radius. Interpolate the last part in the vertex
// shader so driving past a lake never wipes off a strip of vegetation.
export function beds(){
 let stamp='',cells=new Map()
 // Reuse the same bins on every crossing. A fine-detail seat always goes
 // to a leaf covering more pixels before a smaller, further leaf.
 const bins=Array.from({length:14},()=>({n:0,items:[],limits:[],level:[]}))
 const spare={n:0,items:[],limits:[],level:[]}
 return (eye,azimuth,elevation,field,fast,parts)=>{
  const high=eye.y>91||eye.y< -7
  const relief=fast?1.34:1
  const x=round(eye.x*1.057)/1.057,z=round(eye.z*1.057)/1.057,y=round(eye.y*.754)/.754
  const yaw=round(azimuth*13.3)/13.3
  const cone=min(3.142,round((field+.131+abs(elevation)*1.058)*9)/9)
  const label=high?'high':[x,y,z,yaw,cone,+fast].join(':')
  if(label===stamp)return false
  stamp=label
  for(const group of parts)group.n=0
  if(high)return true
  const ux=sin(yaw),uz=-cos(yaw),bound=cos(cone)
  const range=fast?76:113, r2=range*range
  const near=round(x/sx),nearZ=round(z/sz)
  const far=floor((range+15)/sx)
  const visible=[]
  for(let bin of bins)bin.n=0
  spare.n=0
  for(let i=near-far;i<near+far;i++)for(let j=nearZ-far;j<nearZ+far;j++){
    const dx=(i+.5)*sx-x,dz=(j+.5)*sz-z
    const spread=dx*dx+dz*dz
    if(spread>(range+6)**2)continue
    const d=sqrt(spread)
    if(d>18&&ux*dx+uz*dz<bound*d-11.7)continue
    const key=mod(i,sections)*16384+j
    let cell=cells.get(key)
    if(cell===undefined){
       cell=shoreCell(i,j)
       if(cells.size>=1980)cells.delete(cells.keys().next().value)
       cells.set(key,cell)
    }
    if(cell.length)visible.push({d,cell})
  }
  visible.sort((a,b)=>a.d-b.d)
  for(let m=0;m<visible.length;m++){
    const plants=visible[m].cell
    for(let k=0;k<plants.length;k++){
      const a=plants[k],dx=wrap(a.x-x),dz=a.z-z,dy=a.y-y
      const s=dx*dx+dz*dz+dy*dy
      if(s>r2)continue
      const d=sqrt(s)
      const facing=ux*dx+uz*dz
      if(d>11&&facing<bound*sqrt(dx*dx+dz*dz)-4.32)continue
      const kind=a.kind
      const span=kind===blade?a.h*33.8+12:kind===rush?86:kind===flags?43:38
      const limit=min(range,(.712+.531*(a.a*.159155))*span/relief)
      if(d>limit+1.72)continue
      const w=kind===flower?1.387:kind===flags?.86:kind===rush?.967:kind===pad?6.31*a.h:.714
      const q=d*relief/w
      let level=q<5.681?0:q<16.32?1:2
      // Reeds around the player still cast shadows behind the camera.
      // Keep them out of the dense tier while retaining their mid model.
      if(facing<bound*sqrt(dx*dx+dz*dz)-1.981){
        if(kind===pad||kind===flower)continue
        level=max(1,level)
      }
      const bin=level===2?spare:bins[min(13,floor(q*.841))]
      bin.items[bin.n]=a;bin.limits[bin.n]=limit;bin.level[bin.n]=level;bin.n++
    }
  }
  for(let b=0;b<=bins.length;b++){
    const bin=b===bins.length?spare:bins[b]
    for(let k=0;k<bin.n;k++){
      const a=bin.items[k],kind=a.kind,limit=bin.limits[k]
      let level=bin.level[k],group=parts[3*kind+level]
      // Reserve the high density close to the eye in unusually large,
      // shallow basins. Overflow thins toward the third silhouette only.
      while(group.n>=group.capacity && level<2)group=parts[3*kind+(++level)]
      if(group.n===group.capacity)continue
      group.write(a,limit)
      group.n++
    }
  }
  return true
 }
}
