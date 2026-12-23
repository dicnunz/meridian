import {readGauges} from './admission.js'
import {sashes} from './wetSashes.js'
import {attachPosts} from '../roads/delineators.js'
import {border} from './verges.js'
import {bedWidth,bedHeight} from './folio.js'
import {crop} from './sections.js'
import {wallView} from './openings.js'
import {visitor} from './visitor.js'
import {stationShadow} from './sun.js'
import {eyeBox,spaceForMotion,roomMirror} from './sight.js'
import {chooseSet} from './locker.js'
import {hedgeCaster,hedgeGeometry,detailLeaf,leafDetailAt} from './leaves.js'
import {installWater} from './tread.js'
import {scuff} from './scuff.js'
import {plantMaps} from './lamina.js'
import {wetStone} from './puddles.js'
import {dischargeMesh,spoutVertex,spoutFragment} from './spout.js'
import {condensate,beadVertex,beadFragment} from './beads.js'
import {steamGeometry,steamVertex,steamFragment} from './steam.js'
import {dustGeometry,fleckVertex,fleckFragment} from './dust.js'
import {serviceWay} from './road.js'
import {closeSun} from './closeSun.js'
import * as T from 'three'
import {renderer,U,mesh,shader,scene,camera} from '../render.js'
import {worksGeometry,worksUniforms,orthographicSun} from './transfer.js'
import {workSurface,workGlass,workLiquid,casterVertex,pipeVertex,workLeaf} from './light.js'
import {plantAtmosphere} from './atmosphere.js'
import {constructPlant} from './packet.js'
import {sheet} from './sheet.js'
import {decodeBanks} from './receivers.js'
import {scanArray,plateImage,angularImage,apparatus} from './scans.js'
import {sourcePlates,canPack} from './scanLayers.js'
import {shoreline} from './bounds.js'
import {Casting} from './casting.js'
import {M,colour} from './material.js'
import {slab} from './ramp.js'
import {ground} from '../land.js'
import {texturePlan} from '../texturePlan.js'

const job=(plates,level)=>new Promise((resolve,reject)=>{
 let source,worker,complete=false
 const end=()=>{
  if(source)URL.revokeObjectURL(source)
  worker?.terminate()
  source=worker=null
 }
 const fallback=()=>{
  if(complete)return
  complete=true
  end()
  try{resolve(constructPlant(riggingData))}catch(e){reject(e)}
 }
 if(typeof Worker!=='function'||typeof WORKSHOP_SOURCE!=='string'||location.search.includes('foreground')){
  fallback()
  return
 }
 try{
  source=URL.createObjectURL(new Blob([WORKSHOP_SOURCE],{type:'text/javascript'}))
  worker=new Worker(source)
  worker.onerror=e=>{e.preventDefault();fallback()}
  worker.onmessage=({data})=>{
   if(!data?.parts){fallback();return}
   complete=true
   end()
   resolve(data)
  }
  worker.postMessage({id:'works',landmark:'works',rigging:riggingData,plates,level})
 }catch{fallback()}
})
export function preparePlant(){
 const plan=texturePlan(new URLSearchParams(location.search).get('textures'),
   navigator.deviceMemory,window.matchMedia('(pointer: coarse)').matches)
 const url=n=>files[n]
 const u=Object.assign(worksUniforms(),{clock:U.clock,civicHour:U.civicHour,sun:U.sun,day:U.day,gold:U.gold,storm:U.storm})
 // Full material banks require about 152 MB of tiled data. Keep that job on
 // the same worker as the millwork, off the page's input thread.
 const workerSheets=canPack(plan.level)&&typeof WORKSHOP_SOURCE==='string'&&!location.search.includes('foreground')
 const build=job(workerSheets?sourcePlates(url):null,plan.level)
 const bank=workerSheets?build.then(result=>result.bank):Promise.resolve()
 const loaded=Promise.all([build,bank.then(b=>scanArray(url,plan.level,b)),plateImage(url,plan.level),
   bank.then(b=>apparatus(url,plan.level,b)),
   plateImage(url,Math.min(1,plan.level),'folio',bedWidth,bedHeight),wetStone(url,plan.level),plantMaps(url,plan.level),decodeBanks(url,sheet,null,u),angularImage(url,plan.level)])
 return async()=>{
  const [result,scans,plates,tools,leaves,water,botany,,angular]=await loaded
  Object.assign(u,tools,water.uniforms,botany)
  u.foundryType.value=plates
  u.angularField.value=angular
  u.printedStock.value=leaves
  u.worksScan.value=scans
  spawn(result.parts,u,plan,water)
 }
}
function quayLanding(){
 const g=new Casting()
 serviceWay(g)
 border(g,(x,z)=>ground(shoreline.x+x,shoreline.z+z)-shoreline.y)
 // The road surface should never cast the shadow of the distant
 // substitute onto its own high-detail surface.
 g.batch('hillside',{proxy:true,deckOnly:true},()=>{
   slab(g)
   serviceWay(g,true)
 })
 return g.finish()
}
// A low-resolution silhouette is visible on the drive down the hill.
// The detailed model is a continuous object on the same foundations.
function silhouette(){
 const g=new Casting()
 const brick=colour(M.masonry,0x793e2b)
 g.batch('stationDistant',{proxy:true},()=>{
   g.box(-2.4,-2.32,4.26,36.01,4.651,72.22,M.stone,32)
   g.box(0,5.671,0,21.926,11.34,50.783,brick,32)
   g.box(0,13.189,0,7.664,5.77,50.664,M.verdigris,32)
   for(let s of [-1,1]){
     g.roll([s*7.54,12.828,0],-.403*s,()=>g.box(0,0,0,8.75,.463,52.01,M.verdigris))
     for(let j=-3;j<=3;j++){
       g.box(s*11.068,5.947,j*7.2,.233,7.36,4.41,M.iron)
       g.box(s*11.088,1.524,j*7.2,.376,.231,5.26,M.stone)
       g.box(s*11.164,5.656,(j+.5)*7.2,.33,11.324,.984,brick)
     }
     g.box(s*11.108,.718,0,.32,1.438,51.63,M.keystone)
   }
   g.box(4.73,2.283,25.448,6.194,4.678,.228,M.soot)
   g.box(-14.37,2.06,0,6.613,4.163,50.13,brick,32)
   g.box(-14.497,4.103,0,6.803,.281,50.36,M.stone)
   for(let z of [-21.6,-16.086,-10.372,-5.061,0,4.961,10.602,15.577,21.563])
     g.box(-17.654,2.287,z,.213,2.121,2.547,M.iron,4)
   g.roll([-14.542,7.278,12.41],.118,()=>g.box(0,0,0,6.737,.289,10.33,M.green))
 })
 return g.finish()[0]
}
const distanceSurface=`
varying vec4 wPaint;
varying vec3 wNormal;
void main(){
 vec3 N=normalize(wNormal);
 float diffuse=max(.0,dot(N,sun));
 vec3 base=lit(wPaint.rgb)*(.531+.663*diffuse);
 if(wPaint.a==11.)base+=vec3(.166,.211,.236)*day;
 finish(atmos(base,vPos),1.);
}
`
function spawn(parts,u,plan,water){
 const origin=new T.Vector3(shoreline.x,shoreline.y,shoreline.z)
 const local=new T.Scene(),covered=[],all=[],paint=new Map(),reflectionMaterials=new Map()
 const shadow=orthographicSun([2816,2048,1280][plan.level])
 const mirror=new T.PerspectiveCamera()
 const gl=renderer.getContext()
 const hdr=!!gl.getExtension('EXT_color_buffer_float')
 const rt=new T.WebGLRenderTarget(1,1,{
  minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,
  type:hdr?T.HalfFloatType:T.UnsignedByteType,format:T.RGBAFormat
 })
 const depth=new T.ShaderMaterial({colorWrite:false,side:T.DoubleSide,
   uniforms:{clock:u.clock,crankState:u.crankState,wheelClosure:u.wheelClosure},vertexShader:casterVertex,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})
 const leafDepth=depth.clone();leafDepth.uniforms={clock:u.clock,nurseryCuts:u.nurseryCuts};leafDepth.vertexShader=hedgeCaster
 const fog=plantAtmosphere(u,plan.level?194:320,plan.level?114:184,plan.level?3:5,hdr)
 // Common uniforms may be created later during world streaming. Only
 // this district owns the decal plate and secondary lighting targets.
 u.motePlane={value:new T.Vector2(1/624,1)}
 const siteUniforms=Object.assign(Object.create(U),u)
 // The handheld beam can occupy the near shadow atlas. The coat must
 // retain the same shafts of light as the moving machinery and floor.
 U.marineScan=u.worksScan
 U.sleeveSun=u.quaySun
 U.sleeveFrame=u.foundryFrame
 const dustMat=shader(fleckVertex,fleckFragment,{
   side:T.FrontSide,blending:T.AdditiveBlending,depthWrite:false,transparent:true,forceSinglePass:true
 })
 dustMat.uniforms=dustMat.economy.uniforms=siteUniforms
 const dust=mesh(dustGeometry(plan.level),dustMat,1.988)
 dust.name='Waterworks airborne fibres'
 dust.userData.bays=(eye)=>{
   const dx=eye.x-shoreline.x,dy=eye.y-shoreline.y,dz=eye.z-shoreline.z
   dust.layers.mask=1
   dust.visible=!U.mirroring.value&&dx*dx+dy*dy+dz*dz<102*102
 }
 const plumes=shader(steamVertex,steamFragment,{
    side:T.FrontSide,depthWrite:false,transparent:true,forceSinglePass:true
 })
 plumes.uniforms=plumes.economy.uniforms=siteUniforms
 const vents=mesh(steamGeometry(plan.level),plumes,1.961)
 vents.name='Waterworks pressure relief'
 vents.userData.bays=eye=>{
   const dx=eye.x-shoreline.x,dy=eye.y-shoreline.y,dz=eye.z-shoreline.z
   vents.layers.mask=1
   vents.visible=!U.mirroring.value&&dx*dx+dy*dy+dz*dz<79*79
 }
 const runoff=dischargeMesh(plan.level)
 siteUniforms.discharge=runoff.discharge
 const chute=shader(spoutVertex,spoutFragment,{
   side:T.FrontSide,depthWrite:false,transparent:true,forceSinglePass:true
 })
 chute.uniforms=chute.economy.uniforms=siteUniforms
 const sheets=mesh(runoff.geometry,chute,1.973)
 sheets.name='Waterworks storm drains'
 sheets.userData.bays=eye=>{
   sheets.layers.mask=1
   sheets.visible=!U.mirroring.value&&runoff.geometry.drawRange.count>0&&Math.abs(eye.x-shoreline.x)<32&&Math.abs(eye.z-shoreline.z)<51
 }
 const beads=condensate(plan.level)
 const beadMat=shader(beadVertex,beadFragment,{
    side:T.FrontSide,depthWrite:false,transparent:true,forceSinglePass:true
 })
 beadMat.uniforms=beadMat.economy.uniforms=siteUniforms
 const drops=mesh(beads.geometry,beadMat,1.978)
 drops.name='Waterworks drops'
 // Condensation is evaluated at draw time, after the first-view survey.
 // Resolve both depth variants before any real triangles are in flight.
 drops.userData.primeTransient=true
 drops.userData.bays=eye=>{
   drops.layers.mask=1
   drops.visible=!U.mirroring.value&&Math.abs(eye.x-shoreline.x)<32&&Math.abs(eye.z-shoreline.z)<44&&eye.y<30
 }
 const shade=(key,opts)=>{
   if(paint.has(key))return paint.get(key)
   const suffix=opts.leaf?workLeaf:opts.glass?workGlass:opts.liquid?workLiquid:opts.proxy?distanceSurface:workSurface
   const mat=shader(pipeVertex,suffix,{
     transparent:!!opts.transparent,depthWrite:!opts.transparent,forceSinglePass:true,
     mask:opts.glass||opts.liquid?null:'void main(){gl_FragColor=vec4(1.);}'
   })
   mat.uniforms=mat.economy.uniforms=siteUniforms
   if(mat.caster)mat.caster.uniforms=siteUniforms
   if(opts.custody)mat.defines.STORES=mat.economy.defines.STORES=1
   if(opts.leaf){
     mat.defines.VINE=mat.economy.defines.VINE=1
     if(mat.caster)mat.caster.defines.VINE=1
   }
   if(opts.liquid){mat.defines.FLUME=1;mat.economy.defines.FLUME=1}
   if(opts.siding)mat.defines.SIDING=mat.economy.defines.SIDING=1
   if(opts.polished){mat.defines.POLISHED=1;mat.economy.defines.POLISHED=1}
   paint.set(key,mat)
   return mat
 }
 const localMat=opts=>{
  const key=opts.custody?'shop':opts.leaf?'leaf':opts.glass?'glass':'solid'
  if(reflectionMaterials.has(key))return reflectionMaterials.get(key)
  const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:pipeVertex,
   fragmentShader:opts.leaf?workLeaf:opts.glass?workGlass:workSurface,defines:{TEST_PLANT:1,ECONOMY:1,WORKS_IMAGE:1,...(opts.leaf?{VINE:1}:opts.custody?{STORES:1}:{})},
   transparent:!!opts.glass,depthWrite:!opts.glass,forceSinglePass:true,uniforms:u})
  reflectionMaterials.set(key,mat)
  return mat
 }
 let lights
 const canReflect=roomMirror(),screenBox=new T.Box3()
 const walls=wallView()
 parts.push(...quayLanding(),silhouette())
 for(let part of parts){
   const opts=part.options
   const key=opts.custody?'shop':opts.leaf?'leaf':opts.glass?'glass':opts.proxy?'far':opts.siding?'drive':opts.polished?'floor':opts.liquid?'water':'solid'
   const geometry=opts.leaf?hedgeGeometry(part):worksGeometry(part)
   if(part.guides)attachPosts(geometry,part.guides)
   const material=shade(key,opts)
   const solid=mesh(geometry,material,opts.glass?1.77:.171)
   solid.name='Waterworks '+part.name
   if(part.name==='leaded')lights=sashes(solid,siteUniforms,plan.level)
   solid.userData.lampCaster=opts.proxy||opts.glass||opts.liquid||opts.siding||opts.polished?false:(eye,volume)=>{
     let dx=shoreline.x-eye.x,dz=shoreline.z-eye.z,dy=shoreline.y-eye.y
     if(dx*dx+dy*dy+dz*dz>191*191)return false
     return volume.intersectsBox(eyeBox(screenBox,dx,dy,dz,hull))&&crop(geometry,volume,true,dx,dy,dz)
   }
   const hull=spaceForMotion(geometry,opts)
   if(opts.proxy&&!opts.deckOnly||opts.utility)solid.userData.fixedShade='local'
   solid.userData.bays=(eye,fast,frustum,sphere)=>{
     // The game frustum is in the tangent frame at the eye. Geometry
     // remains local to the intake for material and light precision.
     let dx=shoreline.x-eye.x,dz=shoreline.z-eye.z,dy=shoreline.y-eye.y
     let rr=dx*dx+dz*dz+dy*dy
     // The exterior cascades light the road and fields. Only the
     // shell casts there. The actual moving machinery and every leaf
     // have their own projection, including on the apron outside.
     const ocean=U.mirroring.value,far=rr>216*216||ocean
     const casts=((opts.proxy&&!opts.deckOnly)||opts.utility)&&!ocean&&rr<(fast?159*159:195*195)
     let mask=casts?(fast?8:2):0
     if(rr<=2430*2430&&!!opts.proxy===far){
       // Test full bounds against opaque faces only for the eye. Never
       // restrict the shadow range of a shared caster to what we can see.
       if(frustum.intersectsBox(eyeBox(screenBox,dx,dy,dz,hull))){
         const hide=!far&&!casts&&scene.userData.pumphouse?.walls?walls(-dx,-dy,-dz):null
         if(!(hide&&hide(hull))&&crop(geometry,frustum,true,dx,dy,dz,hide))mask|=1
       }
     }
     solid.layers.mask=mask
     solid.visible=mask!==0
   }
   all.push(solid)
   if(!opts.proxy&&!opts.siding){
     const proxy=new T.Mesh(geometry,localMat(opts))
     proxy.userData.options=opts
     proxy.userData.base=proxy.material
     proxy.name=part.name
     proxy.frustumCulled=!opts.animated
     local.add(proxy)
     covered.push(proxy)
   }
 }
 const litter=scuff(covered,water.film,siteUniforms,plan.level)
 const moisture={get value(){return U.rainAir.value.y}}
 installWater(water.film,moisture,litter)
 const contact=closeSun(u,local,covered,depth,[1792,1152,0][plan.level])
 const waterView=new T.Frustum()
 const escort=visitor(u,local,origin)
 const direct=stationShadow(shadow,u,local,covered,depth,leafDepth,plan.level,escort)
 const lastPose=new T.Quaternion(),lastPosition=new T.Vector3(123,456,789)
 const aim=new T.Vector3(),eye=u.worksEye.value
 let reflectedArc=0
 const prevColor=new T.Color()
 let lastImage=-233
 const closePose=new T.Vector3()
 function prepare(sun){
   closePose.copy(U.eye.value).sub(origin)
   const distance=closePose.length()
   if(distance>223)return
   const {x,y,z}=closePose
   if(x> -18.345&&x<13.6&&Math.abs(z)<31.47&&y<16.)fog.prepare(sun)
   escort.prepare(scene.userData.explorer,sun)
   const reflect=distance<64&&y>-.12&&canReflect(camera,closePose,true)
   // The workroom and the window trees share a local reflection scene.
   // Their camera has its own depth convention. Use the actual local
   // materials, including the two different vertex layouts casting onto
   // the tiled floor. Nothing is drawn or moved by this preparation.
   for(const o of covered){
     const opt=o.userData.options
     if(!opt.transparent&&!opt.liquid)sun.set(opt.leaf?leafDepth:depth,o.geometry)
     if(reflect&&!opt.polished&&!opt.liquid)sun.set(o.userData.base,o.geometry)
   }
 }
 function draw(fast){
  const pos=U.eye.value
  eye.copy(pos).sub(origin)
  const distance=eye.length()
  if(distance>58&&u.rainFilm.value)lights.release()
  if(distance>223)return
  const previous=renderer.getRenderTarget(),now=U.clock.value
  readGauges(u,now)
  water.update(eye,now,moisture.value)
  runoff.update(eye,now,U.rainAir.value.x,moisture.value)
  beads.update(eye,now,water.film,runoff.gauges)
  litter.update(eye,now,moisture.value,u.sun.value)
  camera.updateMatrixWorld()
  u.motePlane.value.set(2./(Math.max(1,U.pixels.value.y)*camera.projectionMatrix.elements[5]),1.)
  closePose.copy(eye)
  const indoors=eye.x> -18.345&&eye.x<13.6&&Math.abs(eye.z)<31.47&&eye.y<16.
  // Crossing the threshold should gradually change the balance of the
  // exterior and the adapted interior, including a drive through a door.
  const inside=Math.min(11.74-Math.abs(eye.x),26.43-Math.abs(eye.z),16.36-eye.y)
  const shop=Math.min(3.629-Math.abs(eye.x+14.183),25.089-Math.abs(eye.z),4.084-eye.y)
  u.worksState.value.x=.698+.362*Math.max(T.MathUtils.smoothstep(inside,-4.117,2.96),
     T.MathUtils.smoothstep(shop,-.4,1.52))
  escort.update(scene.userData.explorer,U.fieldGear?.value)
  direct.update(renderer,now,fast,distance)
  contact.update(renderer,eye,u.sun.value,U.stormPulse.value,leafDepth,fast)
  const arc=u.arcLight.value.w
  const mirrorReady=distance<64&&eye.y>-.12&&canReflect(camera,eye,true)
  u.worksState.value.w=mirrorReady?1-T.MathUtils.smoothstep(distance,52,64):0
  if(mirrorReady&&(
    !fast||!u.basinImage.value||Math.abs(arc-reflectedArc)>.089||now<lastImage||now-lastImage>.101||lastPosition.distanceToSquared(eye)>.21||
    1-Math.abs(lastPose.dot(camera.quaternion))>.0013)){
    const width=fast?[608,512,384][plan.level]:[1264,864,576][plan.level]
    const height=Math.round(width/Math.max(.435,camera.aspect))
    rt.setSize(width,height)
    mirror.aspect=camera.aspect;mirror.fov=camera.fov;mirror.near=.029;mirror.far=176
    mirror.updateProjectionMatrix()
    mirror.position.copy(eye);mirror.position.y=-eye.y
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion)
    mirror.up.y*=-1
    camera.getWorldDirection(aim);aim.y*=-1
    mirror.lookAt(aim.add(mirror.position))
    mirror.updateMatrixWorld()
    u.quayProject.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    waterView.setFromProjectionMatrix(u.quayProject.value)
    u.worksMirror.value=true
    eye.copy(mirror.position)
    u.basinImage.value=null
    for(const o of covered){
      const opt=o.userData.options
      o.visible=!opt.polished&&!opt.liquid
      if(opt.leaf)detailLeaf(o.geometry,false)
      if(opt.custody)chooseSet(o.geometry,fast?2:1)
      if(o.visible)o.visible=crop(o.geometry,waterView)
    }
    renderer.getClearColor(prevColor)
    const alpha=renderer.getClearAlpha()
    renderer.setRenderTarget(rt)
    renderer.setClearColor(new T.Color(.617,.752,.864).multiplyScalar(.013+.97*u.day.value+.746*arc),1)
    escort.render(renderer,mirror)
    renderer.setClearColor(prevColor,alpha)
    u.basinImage.value=rt.texture
    u.worksMirror.value=false
    eye.copy(closePose)
    reflectedArc=arc;lastImage=now;lastPosition.copy(eye);lastPose.copy(camera.quaternion)
  }
  for(const o of covered){
    if(o.userData.options.leaf){
      leafDetailAt(o.geometry,o.userData.options,eye,plan.level,fast)
    }
    if(o.userData.options.custody){
       const sphere=o.geometry.boundingSphere
       const dist=Math.max(.01,eye.distanceTo(sphere.center)-sphere.radius)
       chooseSet(o.geometry,dist>(fast?19:34)?2:dist>(fast?7.27:13.39)?1:0)
    }
  }
  renderer.setRenderTarget(previous)
  if(indoors)fog.update(renderer,camera)
 }
 scene.userData.pumphouse={walls:true,draw,prepare,all,covered,sheet,shadow,fog,direct,contact,litter,escort}
}
