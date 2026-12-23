// Read the actual floating point quay mirror before it is filtered by
// the film. Compare identical poses with and without the articulated
// subject, then leave the normal production texture on the floor.
import { shoreline as S } from '../../src/works/bounds.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
export async function audit(page,options={}){
  const {out='strideP',hour=16.09,x=4.611,z=17.615,yaw=.11,lamp=true,pose=-1.51,time=174.172}=options
  assert(/^[a-zA-Z0-9_]+$/.test(out))
  const dir='qa/works/tmp/'+out
  mkdirSync(dir,{recursive:true})
  const {before,after,photo,view}=await page.evaluate(({S,hour,x,z,yaw,lamp,pose,time})=>{
    const {renderer:r,U,scene,landAt,p,keys,move,frame,settings}=check
    const app=scene.userData.pumphouse
    const original=r.render
    const gl=r.getContext()
    const images={}
    const view={n:0,errors:[],changed:0}
    function capture(target){
      const {width,height}=target
      const linear=target.texture.type===1016||target.texture.type===1015
      const data=linear?new Float32Array(width*height*4):new Uint8Array(width*height*4)
      gl.readPixels(0,0,width,height,gl.RGBA,linear?gl.FLOAT:gl.UNSIGNED_BYTE,data)
      const e=gl.getError()
      if(e)view.errors.push(e)
      const canvas=document.createElement('canvas')
      canvas.width=width; canvas.height=height
      const ctx=canvas.getContext('2d')
      const px=ctx.createImageData(width,height)
      const encode=x=>linear?255*Math.sqrt(Math.max(0,1.78*x)/(1+1.78*x)):x
      for(let i=0;i<height;i++){
        let a=i*width*4
        let b=(height-1-i)*width*4
        for(let j=0;j<width;j++,a+=4,b+=4){
           px.data[b]=encode(data[a])
           px.data[b+1]=encode(data[a+1])
           px.data[b+2]=encode(data[a+2])
           px.data[b+3]=255
        }
      }
      ctx.putImageData(px,0,0)
      return {pixels:px.data,src:canvas.toDataURL('image/jpeg',.984).split(',')[1]}
    }
    r.render=function(s,cam){
      const target=r.getRenderTarget()
      let person
      if(cam?.isPerspectiveCamera&&s!==scene&&target){
        person=s.children?.find(o=>o.isGroup&&o.visible&&o.children[0]?.material?.uniforms?.grip)
      }
      if(!person)return original.call(r,s,cam)
      view.n++
      view.width=target.width;view.height=target.height
      person.visible=false
      let empty
      try{
        original.call(r,s,cam)
        empty=capture(target)
      }finally{person.visible=true}
      const result=original.call(r,s,cam)
      const subject=capture(target)
      let minX=target.width,minY=target.height,maxX=0,maxY=0
      for(let i=0;i<empty.pixels.length;i+=4){
        if(Math.abs(subject.pixels[i]-empty.pixels[i])>1||
            Math.abs(subject.pixels[i+1]-empty.pixels[i+1])>1||
            Math.abs(subject.pixels[i+2]-empty.pixels[i+2])>1){
          view.changed++
          const x=(i/4)%target.width,y=Math.floor(i/4/target.width)
          minX=Math.min(minX,x);minY=Math.min(minY,y)
          maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)
        }
      }
      view.bounds=[minX,minY,maxX,maxY]
      images.before=empty.src
      images.after=subject.src
      return result
    }
    keys.clear()
    try{
      landAt(S.x+x,S.z+z,yaw,pose)
      Object.assign(settings,{scale:1,cycle:0,hour,lamp,fov:67,weather:0})
      p.now=time
      for(let j=0;j<49;j++)move(1/120)
      p.pitch=pose
      const t0=performance.now()
      frame(t0,undefined,p.now)
      view.stats=app.escort?.stats
      view.duration=performance.now()-t0
      const gear=app.all[0].material.uniforms
      view.ends=gear.stepEnds?.value.toArray()
      view.localEye=gear.worksEye.value.toArray()
      images.photo=r.domElement.toDataURL('image/jpeg',.984).split(',')[1]
      view.error=gl.getError()
      return {...images,view}
    }finally{r.render=original}
  },{S,hour,x,z,yaw,lamp,pose,time})
  for(const [k,s] of Object.entries({before,after,photo}))if(s)writeFileSync(dir+'/'+k+'.jpg',Buffer.from(s,'base64'))
  writeFileSync(dir+'/readback.json',JSON.stringify(view,null,2))
  assert(!view.error&&!view.errors.length&&view.n&&view.changed>20,'Unreadable or empty visitor pass. See '+dir)
  assert(view.ends.length===16&&view.ends[15]===1&&view.ends.every(Number.isFinite))
  return {view,summary:{out,pixels:view.changed,bounds:view.bounds,stats:view.stats}}
}
