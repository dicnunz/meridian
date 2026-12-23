// Packing shared by the QA cameras, the habitat renderer and the light
// solver. Local positions and normals remain unaffected by projection.
import {dressStone} from './arris.js'
import * as T from 'three'
import {paneInputs} from '../valley/rainGlass.js'
import {gauges} from './admission.js'
import {prepareSections} from './sections.js'
import {registerCurve} from './journal.js'
import {forge} from './forge.js'
export function worksGeometry(part,curves){
 const g=new T.BufferGeometry()
 const streams=part.ink?part:forge(part)
 if(!part.ink)dressStone(streams,part.options)
 const {data,ink,facing}=streams
 const vertices=new T.InterleavedBuffer(data,7)
 const put=(id,n,offset)=>g.setAttribute(id,new T.InterleavedBufferAttribute(vertices,n,offset))
 put('position',3,0);put('uv',2,3);put('receipt',2,5)
 g.setAttribute('normal',new T.BufferAttribute(facing,3,true))
 g.setAttribute('pigment',new T.BufferAttribute(ink,4))
 if(part.options.animated)registerCurve(g,part.name,data,curves)
 g.setIndex(new T.BufferAttribute(part.indices,1))
 g.computeBoundingBox();g.computeBoundingSphere()
 if(part.options.levels){
   g.userData.levels=part.options.levels
   g.setDrawRange(0,part.options.levels[0])
 }
 prepareSections(g,part.options)
 g.name=part.name
 return g
}
export function worksUniforms(){
 const u={
  foundryType:null, angularField:null, printedStock:null, worksScan:null, quaySun:null, basinImage:null,
  arcLight:new T.Vector4(0,1,0,0),arcMetric:new T.Vector4(1/1792,1/1792,.043,0),
  detailFrame:new T.Matrix4(),toolSun:null,closeRadius:0,
  foundryFrame:new T.Matrix4(),quayProject:new T.Matrix4(),
  worksEye:new T.Vector3(),worksMirror:false,
  stepEnds:new T.Matrix4().multiplyScalar(0),
  siteMetric:new T.Vector4(1/3072,1/3072,.026,0),
  worksState:new T.Vector4(1,0,0,1), // exposure, bake weight, debug, local density
  switchTime:0, foundryBounce:null, foundryGas:null, foundryLamp:null
 }
 return Object.assign(gauges(),paneInputs(),Object.fromEntries(Object.entries(u).map(([key,value])=>[key,{value}])))
}
export function orthographicSun(size=3072){
 const cam=new T.OrthographicCamera(-40,40,40,-40,4,150)
 const target=new T.WebGLRenderTarget(size,size,{
  minFilter:T.NearestFilter,magFilter:T.NearestFilter,
  depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType),stencilBuffer:false,
 })
 const depth=target.depthTexture
 depth.name='Foundry sun'
 depth.compareFunction=T.LessEqualCompare
 depth.magFilter=depth.minFilter=T.LinearFilter
 const center=new T.Vector3(-2.4,6,6.31),point=new T.Vector3()
 const bias=new T.Matrix4().makeScale(.5,.5,.5).setPosition(.5,.5,.5)
 function fit(dir,u){
   cam.position.copy(center).addScaledVector(dir,88)
   cam.lookAt(center)
   cam.updateMatrixWorld()
   let x=0,y=0
   for(let i=0;i<8;i++){
     point.set(i&1?19:-25,i&2?18:-6,i&4?51:-34)
     point.applyMatrix4(cam.matrixWorldInverse)
     x=Math.max(x,Math.abs(point.x));y=Math.max(y,Math.abs(point.y))
   }
   cam.left=-(x+1);cam.right=-cam.left;cam.top=y+1;cam.bottom=-cam.top
   cam.updateProjectionMatrix()
   u.foundryFrame.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
   u.quaySun.value=depth
   u.siteMetric.value.set(1/size,1/size,(x+y+2)/size,0)
 }
 return {cam,target,fit,dispose:()=>target.dispose()}
}
