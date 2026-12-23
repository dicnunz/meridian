import * as T from 'three'
import {rainGlass} from '../valley/rainGlass.js'

// Find the nearest illuminated surface that can intercept a view ray.
// The renderer draws every piece of glass in the hall in one batch,
// including real swinging transoms, the watch room and the ferry shed.
export function sashes(object,u,level=0){
 const boxes=[],window=rainGlass(u,level)
 const position=object.geometry.getAttribute('position')
 const p=new T.Vector3()
 for(let j=0;j<position.count;j+=4){
    const b=new T.Box3()
    for(let k=0;k<4;k++)b.expandByPoint(p.fromBufferAttribute(position,j+k))
    b.getCenter(p)
    if(p.x< -11.24&&Math.abs(p.z-17.68)<.071&&p.y<3.345)continue
    boxes.push(b.expandByScalar(.003))
 }
 const view=new T.Matrix4(),place=new T.Matrix4(),clip=new T.Frustum()
 const eye=u.worksEye.value
 object.onBeforeRender=(renderer,scene,cam,geometry,mat)=>{
    if(u.worksMirror.value||u.mirroring?.value||u.casting?.value||mat.uniforms?.paneLevel!==u.paneLevel)return
    const rain=u.rainLevel?.value??(u.storm.value>.5?u.storm.value:0)
    if(!rain&&!u.rainFilm.value)return
    view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    p.copy(cam.position).sub(eye)
    view.multiply(place.makeTranslation(p.x,p.y,p.z))
    clip.setFromProjectionMatrix(view)
    let d=8.1
    for(const box of boxes){
      const dist=box.distanceToPoint(eye)
      if(dist<d&&clip.intersectsBox(box))d=dist
    }
    window.show(renderer,cam,mat,d,u.clock.value,rain)
 }
 object.addEventListener('dispose',window.release)
 return window
}
