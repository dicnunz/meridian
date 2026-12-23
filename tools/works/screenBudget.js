// Compare submitted indices with identical views. Counters describe
// geometry work in the room only, never the cost of an entire frame.
import * as T from 'three'
import assert from 'node:assert/strict'
import {construct} from '../../src/works/design.js'
import {verdure} from '../../src/works/growth.js'
import {hedgeGeometry} from '../../src/works/leaves.js'
import {stockRoom,chooseSet} from '../../src/works/locker.js'
import {parcelSections} from '../../src/works/partition.js'
import {windowGroups,spaceForMotion} from '../../src/works/sight.js'
import {crop} from '../../src/works/sections.js'
import {worksGeometry} from '../../src/works/transfer.js'
import {wallView} from '../../src/works/openings.js'
import {readFileSync} from 'node:fs'
import {views} from './views.js'
import {handle,track} from '../valley/take.js'
const data=readFileSync('assets/rigging.dat')
const inventory=new Uint16Array(data.buffer,data.byteOffset,data.length/2)
const objects=[]
for(let p of windowGroups(verdure(construct().concat(stockRoom(inventory))))){
  if(p.options.proxy)continue
  parcelSections(p)
  const o=p.options,g=o.leaf?hedgeGeometry(p):worksGeometry(p)
  const hull=spaceForMotion(g,o)
  objects.push({name:p.name,g,o,hull})
}
const cam=new T.PerspectiveCamera(63,16/9,.026,210)
const aim=new T.Vector3(),m=new T.Matrix4(),f=new T.Frustum()
let per={},map={},points=0
for(const mirror of [false,true]){
 const walls=wallView(mirror)
 function draw(eye,target,fov,name){
   cam.position.fromArray(eye)
   aim.fromArray(target)
   cam.fov=fov
   cam.up.set(0,1,0)
   if(mirror){
     cam.position.y*=-1
     aim.y*=-1
     cam.up.y=-1
   }
   cam.lookAt(aim)
   cam.updateMatrixWorld()
   cam.updateProjectionMatrix()
   f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const hide=walls(...cam.position)
   const stat=per[(mirror?'image ':'eye ')+name]??=[0,0,0,0,0]
   stat[4]++
   for(let {g,hull,o,name:tag} of objects){
      if(mirror&&(o.siding||o.polished||o.liquid))continue
      if(!f.intersectsBox(hull))continue
      if(o.custody)chooseSet(g,mirror?1:0)
      const full=Math.max(0,g.index?.count??g.attributes.position.count)
      if(!crop(g,f))continue
      let n=Math.min(full,g.drawRange.count)
      if(g.isInstancedBufferGeometry)n*=g.instanceCount
      assert(Number.isFinite(n))
      const next=!hide?.(hull)&&crop(g,f,false,0,0,0,hide)
      let visible=next?Math.min(full,g.drawRange.count):0
      if(g.isInstancedBufferGeometry)visible*=g.instanceCount
      assert(Number.isFinite(visible)&&visible<=n)
      stat[0]+=n/3;stat[1]+=visible/3;stat[2]++;stat[3]+= +next
      map[tag]=(map[tag]||0)+(n-visible)/3
      points++
   }
 }
 const path=track(handle.path),look=track(handle.aim)
 for(let t=0;t<30;t+=.25){
   const [x,z]=path(t),[a,b]=look(t)
   draw([x,1.72,z],[x+Math.sin(a),1.72+Math.tan(b),z-Math.cos(a)],63,x< -10.8?'shop':'hall')
 }
 for(let [pos,target,fov] of Object.values(views)){
   if(pos[1]<0||Math.hypot(...pos)>59)continue
   draw(pos,target,fov,'all')
 }
}
for(let [name,[n,v,a,b,c]] of Object.entries(per))console.log(name,c,Math.round(n/c),Math.round(v/c),
   ((1-v/n)*100).toFixed(2)+'%',(a/c).toFixed(2),(b/c).toFixed(2))
console.log('objects',objects.length,points,Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,11))
