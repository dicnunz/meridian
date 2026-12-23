// Temporary studio injection for comparing a new relief against a
// packed game's controls and final postprocessing without a relaunch.
// Production packages this layer with all of the other scan maps.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export async function audit(page){
 const summary=await page.evaluate(async data=>{
   const site=check.scene.userData.pumphouse
   const u=site.all[0].material.uniforms.worksScan
   const t=u.value,old=t.image
   const w=old.width,slice=w*w*4
   if(old.depth<28||old.depth>29||!old.data)throw Error('Unexpected scan format')
   const im=new Image()
   im.src='data:image/webp;base64,'+data
   await im.decode()
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=w
   const ctx=canvas.getContext('2d',{alpha:false})
   ctx.drawImage(im,0,0,w,w)
   const bytes=new Uint8Array(slice*29)
   bytes.set(old.data)
   const loss=ctx.getImageData(0,0,w,w).data
   bytes.set(loss,28*slice)
   let pits=0
   for(let i=2;i<slice;i+=4)if(loss[i]>10)pits++
   const tex=new t.constructor(bytes,w,w,29)
   for(const k of ['wrapS','wrapT','minFilter','magFilter','generateMipmaps','anisotropy'])tex[k]=t[k]
   tex.needsUpdate=true
   u.value=tex
   t.dispose()
   return {width:w,depth:tex.image.depth,pits,bytes:bytes.length}
 },readFileSync('assets/fractures.webp').toString('base64'))
 assert(summary.pits>summary.width*summary.width*.01)
 return {summary}
}
