// Remove individual layers between visibility and the main eye draw in
// a disposable studio. Read back the final pixels including lens response.
import {writeFileSync,mkdirSync} from 'node:fs'
import {views} from './angles.js'
import {matchingView} from '../../lookouts/locations.js'
import assert from 'node:assert/strict'
export async function audit(page,o){
 const dir='qa/'+o.out
 assert(/^[\w-]+$/.test(o.out))
 mkdirSync(dir,{recursive:true})
 const log=[]
 for(const name of o.cameras){
  const view=typeof name==='string'?(views.find(q=>q.slug===name)||matchingView(new URLSearchParams({look:name}))):name
  assert(view&&/^[\w.-]+$/.test(view.slug),'Unknown view '+name)
  const result=await page.evaluate(({v,scale,modes})=>{
   const {settings,stand,p,frame,renderer:r,scene,U}=check
   const cv=r.domElement,gl=r.getContext()
   stand({...v,weather:v.weather||0})
   Object.assign(settings,{scale,fov:v.fov||63,cycle:0,lamp:false})
   if(v.pose)Object.assign(p,v.pose)
   if(v.settings)Object.assign(settings,v.settings)
   let base
   function render(mode){
    const old=r.render
    let main=0,was=0,mirror=0,removed=0
    r.render=function(s,c){
     if(s!==scene||U.casting.value)return old.call(this,s,c)
     if(U.mirroring.value){mirror++;return old.call(this,s,c)}
     main++
     was=U.reflectance.value
     if(mode==='surface')U.reflectance.value=0
     const hidden=[]
     if(['land','sky','world'].includes(mode))for(const obj of s.children){
      if(!obj.visible||!obj.layers.isEnabled(0))continue
      const kind=obj.userData.kind
      if(mode==='land'&&kind!=='surface'||mode==='sky'&&kind!=='sky'||mode==='world'&&
        (scene.userData.pumphouse.all.includes(obj)||/Waterworks/.test(obj.name)))continue
      hidden.push(obj)
      obj.visible=false
     }
     removed+=hidden.length
     try{return old.call(this,s,c)}
     finally{for(const obj of hidden)obj.visible=true;U.reflectance.value=was}
    }
    const t=performance.now()
    try{frame(t,undefined,v.time||3.731)}finally{r.render=old}
    const cpu=performance.now()-t
    const buf=new Uint8Array(4*cv.width*cv.height)
    gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,buf)
    const dt=performance.now()-t
    if(gl.getError()||gl.isContextLost()||main!==1)throw Error('Unexpected render state '+main)
    if(!base)base=buf
    let n=0,a=0,b=0,d=0,sum=0,max=0
    let bounds=[cv.width,cv.height,-1,-1]
    for(let i=0;i<buf.length;i+=4){
      const w=Math.max(Math.abs(buf[i]-base[i]),Math.abs(buf[i+1]-base[i+1]),Math.abs(buf[i+2]-base[i+2]))
      if(!w)continue
      n++;sum+=w;max=Math.max(max,w)
      if(w>2)a++
      if(w>6)b++
      if(w>18){
        d++
        const x=(i/4)%cv.width,y=cv.height-1-Math.floor(i/4/cv.width)
        bounds=[Math.min(x,bounds[0]),Math.min(y,bounds[1]),Math.max(x,bounds[2]),Math.max(y,bounds[3])]
      }
    }
    return {mode,main,mirror,removed,was,cpu:Math.round(cpu),ms:Math.round(dt),
     n,a,b,d,max,bounds,mean:sum/(cv.width*cv.height),image:cv.toDataURL('image/jpeg',.967).slice(23)}
   }
   const results=modes.map(render)
   return {view:v.slug,eye:U.eye.value.toArray(),w:cv.width,h:cv.height,results}
  },{v:view,scale:o.scale||1,modes:o.modes||['base','check','surface','land']})
  for(const r of result.results){
    writeFileSync(dir+'/'+view.slug+'-'+r.mode+'.jpg',Buffer.from(r.image,'base64'))
    delete r.image
  }
  log.push(result)
  writeFileSync(dir+'/lake.json',JSON.stringify(log))
 }
 return {log,summary:log.map(({view,results:a})=>view+' '+a[0].mirror+' '+a.map(x=>x.b).join('/')).join(', ')}
}
