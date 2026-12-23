import * as T from 'three'
import {floor,wrap} from './land.js'
import {Shower} from './valley/cloudburst.js'
import {impactLevel,Rebounds} from './valley/rebounds.js'
import {hitVertex,hitFragment} from './valley/rainSheet.js'
import {mesh,shader,U} from './render.js'

// One program for the sheet and its ballistic fragments. Each draw
// receives only the events that can contribute in that time interval.
export function rainMesh(sheets){
 const positions=[],uv=[],indices=[]
 if(!sheets){
    for(let n=0;n<5;n++){
       const k=4*n
       for(let i=0;i<4;i++){
          positions.push(n,n*2.39996,0)
          uv.push(i===0||i===3?-1:1,i<2?-1:1)
       }
       indices.push(k,k+1,k+2,k,k+2,k+3)
    }
 }else{
    const slices=48
    for(let j=0;j<slices;j++){
       const a=j*2*Math.PI/slices
       const k=3*j,l=3*((j+1)%slices)
       for(let u of [0,.641,1]){
          positions.push(6,a,u)
          uv.push(0,u)
       }
       for(let i=0;i<2;i++)indices.push(k+i,l+i,k+i+1,l+i,l+i+1,k+i+1)
    }
 }
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 return g
}
export function pavementRain(){
 const source=new Shower(),active=new Rebounds(source)
 const material=shader(hitVertex,hitFragment,{transparent:true,depthWrite:false,forceSinglePass:true})
 function batch(data,sheet){
    const g=rainMesh(sheet)
    const anchors=new T.InstancedBufferAttribute(data,4)
    g.instanceCount=0
    anchors.setUsage(T.DynamicDrawUsage)
    g.setAttribute('impact',anchors)
    const splash=mesh(g,material,9)
    splash.userData.kind='weather'
    splash.userData.always=true
    splash.visible=false
    return n=>{
       g.instanceCount=n
       splash.visible=n>0
       if(n){
          anchors.clearUpdateRanges()
          anchors.addUpdateRange(0,n*4)
          anchors.needsUpdate=true
       }
    }
 }
 const sheet=batch(active.sheets,true),spray=batch(active.spray,false)
 const height=(x,z)=>impactLevel(wrap(x),z,floor(wrap(x),z))
 return (p,enabled)=>{
   if(!enabled){sheet(0);spray(0);return}
   const eye=U.eye.value
   source.update(eye.x,eye.z,height)
   active.collect(eye.x,eye.y,eye.z,U.clock.value,U.rainAir.value.x)
   sheet(active.hits)
   spray(active.drops)
 }
}
