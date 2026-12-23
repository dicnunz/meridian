import * as T from 'three'
import {eyeBox} from './sight.js'
// One tight interval per draw. Empty intervals can skip the draw;
// islands in the middle cost a few hidden triangles but no extra
// calls, index traffic or new buffers on a change of camera.
export function prepareSections(geometry,options){
 if(!options.sections)return
 geometry.userData.sections=options.sections.map(rows=>rows.map(([start,count,a,b,c,d,e,f])=>{
    const local=new T.Box3(new T.Vector3(a,b,c),new T.Vector3(d,e,f))
    if(options.sway)local.expandByScalar(.154)
    return {start,end:start+count,local}
 }))
}
const box=new T.Box3()
export function crop(geometry,frustum,atEye=false,x=0,y=0,z=0,hidden=null){
 const u=geometry.userData
 if(!u.sections)return true
 const cells=u.sections[u.bank||0]
 let min=Infinity,max=-Infinity
 for(let i=0;i<cells.length;i++){
    const c=cells[i]
    const bound=atEye?eyeBox(box,x,y,z,c.local):c.local
    if(!frustum.intersectsBox(bound)||hidden&&hidden(c.local))continue
    min=Math.min(min,c.start)
    max=Math.max(max,c.end)
 }
 if(max<=min){
    geometry.setDrawRange(0,0)
    return false
 }
 geometry.setDrawRange(min,max-min)
 return true
}
export function fullRange(g){
 const rows=g.userData.sections?.[g.userData.bank||0]
 if(rows)g.setDrawRange(rows[0].start,rows[rows.length-1].end-rows[0].start)
}
