import * as T from 'three'
import {camera,mesh,shader} from '../render.js'
import {inflorescence} from './reeds.js'
import {shoot,wetlandLight} from './emergent.js'
import {beds,sizes} from './corridor.js'
function bind(mat,species,level){
 const g=new T.InstancedBufferGeometry()
 const data=inflorescence(species,level)
 const capacity=sizes[species][level]
 for(const [name,array,dim] of [['position',data.p,3],['normal',data.n,3],
        ['uv',data.uv,2],['surfaceCode',data.attr,2]]){
   g.setAttribute(name,new T.Float32BufferAttribute(array,dim))
 }
 g.setIndex(data.index)
 const anchor=new T.InstancedInterleavedBuffer(new Float32Array(capacity*10),10).setUsage(T.DynamicDrawUsage)
 g.setAttribute('rooted',new T.InterleavedBufferAttribute(anchor,3,0))
 g.setAttribute('stem',new T.InterleavedBufferAttribute(anchor,4,3))
 g.setAttribute('dye',new T.InterleavedBufferAttribute(anchor,3,7))
 const model=mesh(g,mat,2)
 model.visible=false
 model.name='Wetland '+species+'-'+level
 Object.assign(model.userData,{always:true,kind:'marsh'})
 // Fine stems can cast onto adjacent reeds and onto the beach. Outside
 // the inner ring the root-density contact mask suffices.
 if(level<2)model.layers.enable(1)
 return {
  capacity,n:0,
  write(plant,limit){
    const q=anchor.array,i=this.n*10
    q[i]=plant.x;q[i+1]=plant.y;q[i+2]=plant.z
    q[i+3]=Math.cos(plant.a);q[i+4]=Math.sin(plant.a)
    q[i+5]=plant.h;q[i+6]=plant.r;q[i+7]=plant.age;q[i+8]=plant.b;q[i+9]=limit
  },
  emit(){
    model.visible=this.n!==0
    g.instanceCount=this.n
    if(!this.n)return
    anchor.clearUpdateRanges()
    anchor.addUpdateRange(0,10*this.n)
    anchor.needsUpdate=true
  }
 }
}
export function wetland(){
 const mat=shader(shoot,wetlandLight,{mask:'void main(){gl_FragColor=vec4(0.);}'})
 const parts=sizes.flatMap((bins,index)=>bins.map((size,level)=>bind(mat,index,level)))
 const select=beds(),forward=new T.Vector3()
 return (eye,fast)=>{
   camera.getWorldDirection(forward)
   const yaw=Math.atan2(forward.x,-forward.z),elevation=Math.asin(forward.y)
   const field=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)
   if(select(eye,yaw,elevation,field,fast,parts))for(const part of parts)part.emit()
 }
}
