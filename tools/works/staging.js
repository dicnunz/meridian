import {admissions,readGauges} from '../../src/works/admission.js'
import {sashes} from '../../src/works/wetSashes.js'
import {bedWidth,bedHeight} from '../../src/works/folio.js'
import * as T from 'three'
import {stockRoom,chooseSet} from '../../src/works/locker.js'
import {windowGroups} from '../../src/works/sight.js'
import {verdure} from '../../src/works/growth.js'
import {hedgeCaster,hedgeGeometry,detailLeaf,leafDetailAt} from '../../src/works/leaves.js'
import {scuff} from '../../src/works/scuff.js'
import {plantMaps} from '../../src/works/lamina.js'
import {wetStone} from '../../src/works/puddles.js'
import {condensate,beadVertex,beadFragment} from '../../src/works/beads.js'
import {steamGeometry,steamVertex,steamFragment} from '../../src/works/steam.js'
import {dustGeometry,fleckVertex,fleckFragment} from '../../src/works/dust.js'
import { construct } from '../../src/works/design.js'
import { scanArray,plateImage,angularImage,apparatus } from '../../src/works/scans.js'
import {imprintCount} from '../../src/soles.js'
import {closeSun} from '../../src/works/closeSun.js'
import { worksGeometry,worksUniforms,orthographicSun } from '../../src/works/transfer.js'
import {decodeBanks} from '../../src/works/receivers.js'
import { plantAtmosphere } from '../../src/works/atmosphere.js'
import { pipeVertex,workSurface,workGlass,workLiquid,casterVertex,workLeaf } from '../../src/works/light.js'
const v3=(a)=>new T.Vector3(...a)
export async function stage({packed=false,quality=0,size=2560,w=1024,h=576,scale=1,debug=0,sheet=null,boots=false,steam=true,journals=true,turns=[]}={}){
 const renderer=new T.WebGLRenderer({antialias:scale===1,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.setSize(Math.floor(w*scale),Math.floor(h*scale))
 const env=new T.Scene(),cam=new T.PerspectiveCamera(62,w/h,.025,180)
 const shadow=orthographicSun(size)
 const u=Object.assign(worksUniforms(),{
  shoeCount:{value:0},shoeBox:{value:new T.Vector4()},
  shoeData:{value:Array.from({length:imprintCount},()=>new T.Vector4())},
  sun:{value:v3([1,1,-.48]).normalize()},storm:{value:0},gold:{value:0},
  day:{value:1},clock:{value:5.04},civicHour:{value:16.11}
 })
 u.motePlane={value:new T.Vector2(1/h,1)}
 const fog=plantAtmosphere(u,quality?194:344,quality?114:194,quality?3:6,!packed)
 const url=file=>'https://works.test/assets/'+file
 const field=steam?fetch(url('cumulus.png')).then(r=>r.blob()).then(blob=>createImageBitmap(blob)).then(bitmap=>{
   const canvas=new OffscreenCanvas(2048,1024)
   const ctx=canvas.getContext('2d')
   ctx.drawImage(bitmap,0,0)
   bitmap.close()
   const noise=new T.Data3DTexture(new Uint8Array(ctx.getImageData(0,0,2048,1024).data.buffer),128,128,128)
   noise.magFilter=noise.minFilter=T.LinearFilter
   noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping
   noise.needsUpdate=true
   return noise
 }):null
 const reflect=angularImage(url,quality)
 const settling=wetStone(url,quality),nursery=plantMaps(url,quality)
 const maps=scanArray(url,quality),plates=plateImage(url,quality)
 const tools=apparatus(url,quality),stockSheet=plateImage(url,Math.min(quality,1),'folio',bedWidth,bedHeight)
 const curves=journals?new Uint8Array(await(await fetch(url('journal.bin'))).arrayBuffer()):false
 const stock=new Uint16Array(await (await fetch(url('rigging.dat'))).arrayBuffer())
 const source=construct().concat(stockRoom(stock))
 const banks=sheet?decodeBanks(url,sheet,source,u):null
 const defs={ TEST_PLANT:1,...(quality?{ECONOMY:1}:{}) }
 const materials=new Map()
 const things=[]
 const depth=new T.ShaderMaterial({colorWrite:false,side:T.DoubleSide,
   uniforms:{clock:u.clock,wheelClosure:u.wheelClosure,crankState:u.crankState},vertexShader:casterVertex,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})
 const leafDepth=depth.clone();leafDepth.uniforms=u;leafDepth.vertexShader=hedgeCaster
 const reflection=new T.WebGLRenderTarget(Math.max(w,848),Math.max(h,477),{
  minFilter:T.LinearMipMapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,
  type:packed?T.UnsignedByteType:T.HalfFloatType,format:T.RGBAFormat,
 })
 const mirror=new T.PerspectiveCamera()
 for(let part of windowGroups(verdure(source))){
  const options=part.options
  const key=options.custody?'shop':options.leaf?'leaf':options.glass?'glass':options.polished?'floor':options.liquid?'liquid':'solid'
  let mat=materials.get(key)
  if(!mat){
   mat=new T.ShaderMaterial({
     uniforms:u,defines:{...defs,...(options.leaf?{VINE:1}:options.custody?{STORES:1}:{}),...(options.liquid?{FLUME:1}:{}),...(options.polished?{POLISHED:1}:{})},
     side:T.DoubleSide,vertexShader:pipeVertex,fragmentShader:options.leaf?workLeaf:options.glass?workGlass:options.liquid?workLiquid:workSurface,
     transparent:!!options.transparent,depthWrite:!options.transparent,
     forceSinglePass:true,
   })
   materials.set(key,mat)
  }
  let object=new T.Mesh(options.leaf?hedgeGeometry(part):worksGeometry(part,curves),mat)
  object.userData.base=mat
  object.name=part.name
  if(part.name==='leaded')sashes(object,u,quality)
  env.add(object)
  object.userData.options=options
  things.push(object)
 }
 const grain=new T.Mesh(dustGeometry(quality),new T.ShaderMaterial({
   side:T.FrontSide,blending:T.AdditiveBlending,depthWrite:false,transparent:true,forceSinglePass:true,
   uniforms:u,defines:{TEST_PLANT:1},vertexShader:fleckVertex,fragmentShader:fleckFragment
 }))
 grain.userData.options={transparent:true,liquid:true}
 grain.renderOrder=1.88
 env.add(grain);things.push(grain)
 if(steam){
   u.cloudNoise={value:await field}
   const stream=new T.Mesh(steamGeometry(quality),new T.ShaderMaterial({
     side:T.FrontSide,depthWrite:false,transparent:true,forceSinglePass:true,
     uniforms:u,defines:{TEST_PLANT:1},vertexShader:steamVertex,fragmentShader:steamFragment
   }))
   stream.userData.options={transparent:true,liquid:true}
   stream.renderOrder=1.86
   env.add(stream);things.push(stream)
 }
 const beads=condensate(quality)
 const drops=new T.Mesh(beads.geometry,new T.ShaderMaterial({
   side:T.FrontSide,depthWrite:false,transparent:true,forceSinglePass:true,
   uniforms:u,defines:{TEST_PLANT:1},vertexShader:beadVertex,fragmentShader:beadFragment
 }))
 drops.renderOrder=1.87
 drops.userData.options={transparent:true,liquid:true}
 env.add(drops);things.push(drops)
 const water=await settling
 Object.assign(u,await tools,water.uniforms,await nursery)
 u.worksScan.value=await maps
 u.foundryType.value=await plates
 u.angularField.value=await reflect
 u.printedStock.value=await stockSheet
 if(banks)await banks
 const errors=[]
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{
   let v=gl.getShaderInfoLog(vs),f=gl.getShaderInfoLog(fs)
   errors.push(v+' '+f)
   console.error('GLSL',v,f)
 }
 renderer.info.autoReset=false
 const litter=scuff(things,water.film,u,quality)
 let scattered=false
 const contact=closeSun(u,env,things,depth,quality===2?0:quality?1152:1792)
 let previousHour=-1,previousTime=-1
 const clear=new T.Color()
 const target=document.createElement('canvas')
 target.width=w;target.height=h
 const two=target.getContext('2d',{alpha:false})
 two.imageSmoothingQuality='high'
 for(let [id,t] of turns)if(!admissions[id]?.set(t))throw Error('Inaccessible cock '+id)
 globalThis.paint=({pose,pulse=null,time=2.2,weather=0,level=1,contrast=debug})=>{
  const [eye,aim,fov,hour]=pose
  const t=(hour-12.5)*Math.PI/12
  u.sun.value.set(Math.sin(t),Math.max(.14,Math.cos(t)*.76),-.48).normalize()
  u.clock.value=time
  readGauges(u,time)
  u.shoeCount.value=0
  if(boots===1){
   u.shoeCount.value=9
   u.shoeBox.value.set(2.733-eye[0],-10.02-eye[2],8.73-eye[0],-9.18-eye[2])
   for(let j=0;j<9;j++){
     const s=j%2?1:-1,d=.39+.641*j
     u.shoeData.value[j].set(2.751+d-eye[0],-9.6+.109*s-eye[2],1.571+.061*s,s*(7+.851*Math.exp(-d*.206)))
   }
  }
  u.civicHour.value=hour
  u.gold.value=1-T.MathUtils.smoothstep(Math.cos(t),0,.99)
  u.storm.value=weather
  u.day.value=T.MathUtils.smoothstep(Math.cos(t),-.24,.29)
  u.worksState.value.set(level,sheet?sheet.size/sheet.rows:0,contrast,1)
  if(boots===3&&time>=4&&!scattered){
    litter.contact(4.687,18.626,0,1,4,4.23)
    scattered=true
  }
  litter.update(cam.position.fromArray(eye),time,weather,u.sun.value)
  const start=performance.now()
  renderer.info.reset()
  if(previousHour!==hour||previousTime!==time){
    previousTime=time
    shadow.fit(u.sun.value,u)
    for(const p of things){
      const opt=p.userData.options
      p.visible=!opt.transparent&&!opt.liquid
      if(!p.visible)continue
      if(opt.leaf)detailLeaf(p.geometry,false)
      if(opt.custody)chooseSet(p.geometry,1)
      p.material=opt.leaf?leafDepth:depth
    }
    renderer.setRenderTarget(shadow.target)
    renderer.render(env,shadow.cam)
    for(const p of things)if(p.userData.base)p.material=p.userData.base
    previousHour=hour
  }
  cam.position.fromArray(eye)
  contact.update(renderer,cam.position,u.sun.value,pulse?new T.Vector4(...pulse):null,leafDepth)
  cam.fov=fov
  cam.lookAt(v3(aim))
  cam.updateMatrixWorld()
  cam.updateProjectionMatrix()
  u.motePlane.value.set(2/(h*scale*cam.projectionMatrix.elements[5]),1.)
  mirror.copy(cam)
  mirror.position.y=-eye[1]
  mirror.up.set(0,-1,0)
  mirror.lookAt(v3([aim[0],-aim[1],aim[2]]))
  mirror.updateMatrixWorld()
  u.quayProject.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  u.worksMirror.value=true
  u.worksEye.value.copy(mirror.position)
  u.basinImage.value=null
  renderer.setRenderTarget(reflection)
  clear.setRGB(.867,.952,1.072).multiplyScalar(u.day.value+.746*u.arcLight.value.w)
  renderer.setClearColor(clear)
  for(const p of things){
    p.visible=!p.userData.options.polished&&!p.userData.options.liquid
    if(p.userData.options.leaf)detailLeaf(p.geometry,false)
    if(p.userData.options.custody)chooseSet(p.geometry,1)
  }
  renderer.render(env,mirror)
  for(const p of things){
    p.visible=true
    if(p.userData.options.leaf)leafDetailAt(p.geometry,p.userData.options,cam.position,quality,false)
    if(p.userData.options.custody)chooseSet(p.geometry,Math.min(2,quality))
  }
  u.worksMirror.value=false
  u.worksEye.value.copy(cam.position)
  if(boots===2&&time<5&&time>3.64){
    if(!water.film.kicks.length)water.film.sole(3.43,18,-1,-1,3.995,3.5,weather)
    u.shoeCount.value=1
    u.shoeData.value[0].set(3.43-eye[0],18-eye[2],-1,-7.884)
    u.shoeBox.value.set(3.16-eye[0],17.73-eye[2],3.69-eye[0],18.26-eye[2])
  }
  water.update(cam.position,time,weather,true)
  beads.update(cam.position,time,water.film)
  renderer.setRenderTarget(null)
  u.basinImage.value=reflection.texture
  fog.update(renderer,cam)
  renderer.setClearColor(clear.clone().multiplyScalar(.94))
  renderer.render(env,cam)
  const gl=renderer.getContext()
  if(errors.length)throw Error(errors.join('\n').slice(0,2000))
  const end=performance.now()
  two.drawImage(renderer.domElement,0,0,w,h)
  const jpg=target.toDataURL('image/jpeg',.973).split(',')[1]
  return {jpg,gl:gl.getError(),lost:gl.isContextLost(),time:[end-start,performance.now()-end],...renderer.info.render}
 }
 return {mem:renderer.info.memory,parts:things.length}
}
