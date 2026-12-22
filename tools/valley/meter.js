// Profiling is installed only in a QA browser after the production
// program has started. It never attaches on a visitor's device.
export async function installMeter(page){
 await page.evaluate(()=>{
  if(window.__frameCost)return
  const {renderer,scene}=check,gl=renderer.getContext()
  const forward=renderer.render,draw=renderer.renderBufferDirect
  const active=window.__frameCost={passes:[],sync:false,enabled:false}
  let entry=null
  const stats=()=>renderer.info.render
  const round=v=>Math.round(v*10)/10
  renderer.renderBufferDirect=function(camera,pipeline,geometry,material,object,group){
   if(!entry)return draw.call(this,camera,pipeline,geometry,material,object,group)
   const name=object.name||object.userData?.kind||geometry.name||('mat-'+material.id)
   const a=entry.rows[name]??=[0,0,0]
   const before=stats().triangles
   const t=performance.now()
   const result=draw.call(this,camera,pipeline,geometry,material,object,group)
   a[1]+=stats().triangles-before
   a[0]++
   a[2]+=performance.now()-t
   return result
  }
  const pixel=new Uint8Array(16)
  renderer.render=function(tree,camera){
   if(!active.enabled)return forward.call(this,tree,camera)
   const target=renderer.getRenderTarget()
   const pass={target:target?[target.width,target.height,target.texture.name]:['screen'],
     type:tree===scene?'field':tree?.children?.length>4?'local':'pass',
     layer:camera.layers.mask,mirror:!!check.U.mirroring?.value,ortho:camera.isOrthographicCamera||false,rows:{}}
   const prior=entry
   active.passes.push(entry=pass)
   const t=performance.now()
   const result=forward.call(this,tree,camera)
   pass.cpu=round(performance.now()-t)
   pass.draws=stats().calls
   pass.triangles=stats().triangles
   if(active.sync){
     // gl.finish alone does not necessarily force the browser GPU
     // channel to complete. Read one pixel on compatible targets only.
     if(!target||target.texture.type===1009&&target.textures.length===1)
       gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
     else gl.finish()
   }
   pass.sync=round(performance.now()-t)
   entry=prior
   return result
  }
 })
}
export async function collecting(page,on,sync=false){
 return page.evaluate(({on,sync})=>{
   const a=window.__frameCost
   a.enabled=on;a.sync=sync
   const list=a.passes
   a.passes=[]
   return list
 },{on,sync})
}
export function tally(entries){
 const rows={}
 let calls=0,tris=0
 for(let p of entries){
   for(let [k,[draws,n,ms]] of Object.entries(p.rows)){
      const v=rows[k]??=[0,0,0]
      calls+=draws;tris+=n
      v[0]+=draws;v[1]+=n;v[2]+=ms
   }
 }
 const top=Object.entries(rows).sort((a,b)=>b[1][1]-a[1][1]).slice(0,8)
  .map(([k,v])=>[k,v[0],v[1],+v[2].toFixed(1)])
 return {calls,tris,top}
}
