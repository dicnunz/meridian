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
 const channel=(name,n)=>{
   const a=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n)
   g.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
   return a
 }
 const anchor=channel('rooted',3),stem=channel('stem',4),dye=channel('dye',3)
 const fields=[anchor,stem,dye]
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
    anchor.setXYZ(this.n,plant.x,plant.y,plant.z)
    stem.setXYZW(this.n,Math.cos(plant.a),Math.sin(plant.a),plant.h,plant.r)
    dye.setXYZ(this.n,plant.age,plant.b,limit)
  },
  emit(){
    model.visible=this.n!==0
    g.instanceCount=this.n
    if(!this.n)return
    for(const field of fields){
      field.clearUpdateRanges()
      field.addUpdateRange(0,field.itemSize*this.n)
      field.needsUpdate=true
    }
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
