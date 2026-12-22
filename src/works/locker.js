import {stride} from './casting.js'
import {stock} from './stock.js'
import {kit} from './floorplan.js'
const rad=Math.PI/180
function spin(yaw=0,pitch=0,roll=0){
 const u=Math.sin(yaw*rad),v=Math.cos(yaw*rad)
 const c=Math.cos(pitch*rad),s=Math.sin(pitch*rad)
 const a=Math.cos(roll*rad),b=Math.sin(roll*rad)
 return (x,y,z,out,i)=>{
    const h=x*a-y*b,q=x*b+y*a
    const k=q*s+z*c
    out[i]=v*h+u*k
    out[i+1]=c*q-s*z
    out[i+2]=-u*h+v*k
 }
}
function lay(raw,cell,ret,begin){
 const [name,x,y,z,angle,pitch,roll,dye]=cell
 const tint=dye||0xffffff
 const red=((tint>>16)&255)/255,green=((tint>>8)&255)/255,blue=(tint&255)/255
 const {slot,word,count,extent:[w,h,d],uv}=stock[name]
 const turn=spin(angle,pitch,roll)
 let floor=100,west=100,east=-100,north=100,south=-100
 for(let k=0;k<count;k++){
    const a=word+7*k,b=(k+begin)*stride
    turn(raw[a]*w/65535,raw[a+1]*h/65535,raw[a+2]*d/65535,ret,b)
    west=Math.min(west,ret[b]);east=Math.max(east,ret[b])
    floor=Math.min(floor,ret[b+1])
    north=Math.min(north,ret[b+2]);south=Math.max(south,ret[b+2])
    let nx=raw[a+3]*(2/65535)-1,ny=raw[a+4]*(2/65535)-1
    const nz=1-Math.abs(nx)-Math.abs(ny)
    if(nz<0){
      const q=nx
      nx=(1-Math.abs(ny))*(q>=0?1:-1)
      ny=(1-Math.abs(q))*(ny>=0?1:-1)
    }
    const scale=1/Math.sqrt(nx*nx+ny*ny+nz*nz)
    turn(nx*scale,ny*scale,nz*scale,ret,b+3)
    ret[b+6]=uv[0]+raw[a+5]*uv[2]/65535
    ret[b+7]=uv[1]+raw[a+6]*uv[3]/65535
    ret[b+8]=red;ret[b+9]=green;ret[b+10]=blue;ret[b+11]=slot
 }
 const dx=x-(west+east)*.5,dy=y-floor,dz=z-(north+south)*.5
 for(let k=0;k<count;k++){
    const i=(begin+k)*stride
    ret[i]+=dx
    ret[i+1]+=dy
    ret[i+2]+=dz
 }
}
// Keep all resolutions on the same ribbon of material and irradiance
// coordinates. A change in triangle density cannot change the light.
export function stockRoom(words,where=kit){
 const parts=[]
 for(const [name,list] of where){
    let vertices=0
    const levels=[0,0,0]
    for(let [key] of list){
      vertices+=stock[key].count
      for(let k=0;k<3;k++)levels[k]+=stock[key].tri[k]*3
    }
    const data=new Float32Array(vertices*stride)
    const indices=new (vertices>65535?Uint32Array:Uint16Array)(levels.reduce((x,y)=>x+y,0))
    let offset=0,store=[0,levels[0],levels[0]+levels[1]]
    for(let cell of list){
      const {count,tri,word}=stock[cell[0]]
      lay(words,cell,data,offset)
      let base=word+7*count
      for(let k=0;k<3;k++)for(let i=0;i<tri[k]*3;i++){
         const a=words[base++]
         if(a===undefined||a>=count)throw Error('Damaged fitting '+cell[0]+' on shelf '+name)
         indices[store[k]++]=a+offset
      }
      offset+=count
    }
    parts.push({name,options:{custody:true,levels},data,indices,count:vertices})
 }
 return parts
}
export function chooseSet(geometry,detail){
 const level=geometry.userData.levels
 if(level)geometry.userData.bank=detail
 if(level)geometry.setDrawRange(detail===2?level[0]+level[1]:detail===1?level[0]:0,level[detail])
}
