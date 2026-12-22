// Move continuously over a sub-texel world point. Recentring the contact
// volume must not let the shadow crawl. Each pass must restore the draw
// ranges in case a mirror uses a cheaper level in the same frame.
import * as THREE from 'three'
import {closeSun} from '../../src/works/closeSun.js'
import {worksUniforms} from '../../src/works/transfer.js'
import assert from 'node:assert/strict'
const v=(...args)=>new THREE.Vector3(...args)
function check(size){
 const u={...worksUniforms(),day:{value:1}}
 u.quaySun.value={station:true}
 const solar=v(.685,.482,-.34).normalize()
 const point=v(8.6,.92,10.08)
 const scene=new THREE.Scene()
 const make=(name,settings={})=>{
    const geometry=new THREE.BoxGeometry(.66,.24,.36)
    geometry.translate(...point)
    geometry.computeBoundingBox()
    geometry.setDrawRange(3,12)
    geometry.userData.levels=[18,9,6]
    const ob=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial())
    ob.userData.base=ob.material
    ob.userData.options=settings
    ob.name=name
    scene.add(ob)
    return ob
 }
 const present=make('repairs',{custody:true})
 const glass=make('glazing',{transparent:true})
 const motor=make('motor',{animated:true})
 const tools=make('toolSteel')
 const actors=[present,glass,motor,tools]
 const depth={caster:true},sample=v(),previous=v(),counts={calls:0}
 const renderer={
   info:{render:counts},
   setRenderTarget(t){assert(t.width===size&&t.height===size)},
   render(children,cam){
     assert(children===scene&&cam.isOrthographicCamera)
     assert(!glass.visible&&!motor.visible&&present.visible&&tools.visible)
     assert.equal(present.geometry.drawRange.count,18)
     assert.equal(present.material,depth)
     assert.equal(tools.material,depth)
     counts.calls+=2
   }
 }
 const map=closeSun(u,scene,actors,depth,size)
 let n=0,steps=0
 const checkSaved=()=>{
   for(let a of actors){
      assert.equal(a.material,a.userData.base)
      assert.deepEqual(a.geometry.drawRange,{start:3,count:12})
      assert(a.visible)
   }
 }
 for(let j=0;j<=1200;j++){
    steps++
    const eye=v(6.812+.00097*j,1.682+.024*Math.sin(j*.157),8.62+j*.00239)
    if(!map.update(renderer,eye,solar))continue
    checkSaved()
    sample.copy(point).applyMatrix4(u.detailFrame.value)
    for(const k of ['x','y','z'])assert(sample[k]>.0&&sample[k]<1.)
    if(n>0)for(const k of ['x','y']){
       const pixels=(sample[k]-previous[k])*size
       assert(Math.abs(pixels-Math.round(pixels))<1e-6)
    }
    previous.copy(sample)
    n++
 }
 if(size>0){
    assert(n>3&&n<9)
    assert(u.closeRadius.value===1/size)
    assert(map.update(renderer,point,solar.clone().negate()))
 }
 u.day.value=0
 assert(!map.update(renderer,point,solar))
 assert.equal(u.toolSun.value,u.quaySun.value)
 assert.equal(u.closeRadius.value,0)
 checkSaved()
 console.log({size,frames:steps,refreshes:n,draws:map.stats.draws})
 map.dispose()
}
for(let s of [1792,1152,0])check(s)
