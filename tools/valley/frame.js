export function expose(page,v,scale,passes,lossless=false){
 return page.evaluate(async({v,scale,passes,lossless})=>{
   const {settings:s,stand,p,mode,frame,renderer:r}=window.check
   const cv=r.domElement,gl=r.getContext()
   stand(v)
   if (v.cab||v.chase) {
    mode('drive')
    p.driveCam=v.chase?3:0
   }
   Object.assign(s,{scale,cycle:0,fov:v.fov||60,lamp:false})
   if(v.pose)Object.assign(p,v.pose)
   if(v.settings)Object.assign(s,v.settings)
   const intake=check.scene.userData.pumphouse
   if(intake){
     const tex=intake.all.find(a=>a.name==='Waterworks instruments')?.material.uniforms.foundryType?.value
     const other=check.U.plateGlass?.value
     if(!tex?.image||tex===other||![1024,2048,4096].includes(tex.image.width)||tex.image.width!==tex.image.height)
       throw Error('Wrong instrument sheet')
   }
   const timings=[]
   for (let k=0;k<+passes;k++){
    const a=performance.now()
    frame(a,undefined,v.time)
    const cpu=performance.now()-a
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    timings.push([Math.round(cpu*100)/100,Math.round((performance.now()-a)*100)/100])
    if(k<+passes-1) await new Promise(res=>requestAnimationFrame(res))
   }
   const canvas=document.createElement('canvas')
   canvas.width=160;canvas.height=90
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   ctx.drawImage(cv,0,0,160,90)
   const buf=ctx.getImageData(0,0,160,90).data, vals=[]
   let total=0,black=0,white=0
   for(let i=0;i<buf.length;i+=4){
    const y=(.2126*buf[i]+.7152*buf[i+1]+.0722*buf[i+2])
    total+=y
    if(y<5)black++
    if(y>250)white++
    vals.push(y)
   }
   vals.sort((a,b)=>a-b)
   const percentile=[.01,.10,.5,.9,.99].map(k=>+vals[Math.floor(k*vals.length)].toFixed(1))
   let meter=null,focus=null
   if(check.lens?.exposure&&check.lens.uniforms.eyeAdapt.value>0){
     const q=new Uint8Array(4)
     r.readRenderTargetPixels(check.lens.exposure(),0,0,1,1,q)
     meter=[...q]
     if(check.lens.exposure().width>1){
      r.readRenderTargetPixels(check.lens.exposure(),1,0,1,1,q)
      focus=[(q[0]*256+q[1])/16383.75,(q[2]*256+q[3])/16383.75]
     }
   }
   const data=cv.toDataURL(lossless?'image/png':'image/jpeg',.964)
   const image=data.slice(data.indexOf(',')+1)
   return {name:v.slug,meter,focus,mode:p.mode,pose:[p.x,p.y,p.z,p.yaw,p.pitch,p.now],w:cv.width,h:cv.height,timings,
    calls:r.info.render.calls,triangles:r.info.render.triangles,programs:r.info.programs.length,
    mean:total/vals.length,black:black/vals.length,white:white/vals.length,percentile,
    cam:check.camera.matrixWorld.elements,eye:check.U.eye.value.toArray(),sun:check.U.sun.value.toArray(),
    errorsInShader:r.info.programs.filter(x=>x.diagnostics&&!x.diagnostics.runnable).length,
    error:gl.getError(),lost:gl.isContextLost(),image}
  },{v,scale,passes,lossless})
}
