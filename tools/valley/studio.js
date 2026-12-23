// Keep a real game running between look-development passes. Replace
// shader strings only in this disposable test instance. Changes to the
// finished game are always checked from an independent production build.
import {walkTest} from './foot.js'
import {installMeter,collecting,tally} from './meter.js'
import {monitor} from './sampler.js'
import {launch} from './browser.js'
import {expose} from './frame.js'
import {views} from './angles.js'
import {createInterface} from 'node:readline'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const width=+(process.argv[2]||1120)
const base=(process.argv[3]||'').split(',').filter(Boolean)
const input=createInterface({input:process.stdin,terminal:false})
// Attach before the first awaited build or browser startup so a queued
// camera sweep cannot disappear into the readline event stream.
const queued=input[Symbol.asyncIterator]()
const safe=/^[A-Za-z0-9_.-]+$/
const defaults={width,height:Math.round(width*9/16),query:'still&look='+(process.argv[4]||'court')}
const targets=new Map()
async function read(name){
 const [file,key]=name.split(':')
 if(!file.match(/^[a-zA-Z0-9_/.-]+$/)||file.includes('..')||!key)throw Error('expected src-relative module:export')
 const {outputFiles}=await build({entryPoints:['src/'+file+'.js'],bundle:true,write:false,platform:'node',format:'esm',target:'node24'})
 const src=Buffer.from(outputFiles[0].contents).toString('base64')
 const value=(await import('data:text/javascript;base64,'+src))[key]
 if(!value||typeof value!=='string') throw Error('Not a string export, '+name)
 return value
}
async function watch(name){
 const old=await read(name)
 targets.set(name,old)
 console.log('loaded',name,old.length)
}
for(const name of base)await watch(name)
const profile=process.env.STUDIO_BOOT
if(profile){
 assert(safe.test(profile))
 defaults.before=monitor
 defaults.instrument=true
}
const app=await launch(defaults)
const {page,errors}=app
try{
 const elapsed=await app.ready()
 if(profile){
  const trace=await page.evaluate(()=>({boot:window.__qaBoot,...window.__renderTrace}))
  const report={test:profile,scene:defaults.query,time:elapsed,hash:app.hash,errors:app.errors,...trace}
  const dir='qa/works/tmp/profiling'
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'/'+profile+'.json',JSON.stringify(report,null,1))
 }
 await page.evaluate(()=>{
  const renderer=check.renderer
  const original=renderer.render
  const materials=globalThis.rehearsal=new Map()
  function link(scene){
   scene.traverse(node=>{
    if(!node.material)return
    for(const m of [node.material,node.userData.complete,node.userData.reduced]){
     if(m?.fragmentShader)materials.set(m.id,m)
    }
   })
  }
  link(check.scene)
  renderer.render=function(scene,camera){
   link(scene)
   return original.call(this,scene,camera)
  }
 })
 console.log('Studio ready')
 for await(const str of queued){
  try{
   if(!str.trim())continue
   if(str==='exit'||str==='quit')break
   const o=str.startsWith('{')?JSON.parse(str):{shots:str.split(' ')[0],out:str.split(' ')[1],scale:+str.split(' ')[2]||1}
   if(o.audit){
     assert(safe.test(o.audit),'Unknown audit')
     const {audit}=await import('./'+o.audit+'.js?stamp='+Date.now())
     const result=await audit(page,o)
     writeFileSync('qa/lab/'+o.audit+'.json',JSON.stringify(result,null,1))
     console.log('audit',o.audit,result?.summary||'done')
   }
   if(o.walk){
     const record=await walkTest(page,o.walk==='quick')
     writeFileSync('qa/lab/live-walk.json',JSON.stringify(record,null,1))
   }
   if(o.watch)for(const key of o.watch.split(','))await watch(key)
   if(o.lens||o.flags)console.log('switches',await page.evaluate(({lens,flags})=>{
      const change=(uniforms,v)=>{
        const values={}
        for(const [name,value] of Object.entries(v||{})){
          const u=uniforms[name]
          if(!u)throw Error('Unknown uniform '+name)
          if(value!==null){
            if(Array.isArray(value))u.value.fromArray(value)
            else if(['number','boolean'].includes(typeof u.value))u.value=value
            else throw Error('Use vector data')
          }
          values[name]=u.value
        }
        return values
      }
      return [change(check.lens.uniforms,lens),change(check.U,flags)]
   },o))
   if(o.plant)console.log(await page.evaluate(s=>{
     const {scene}=check
     const engine=scene.userData.pumphouse
     if(!engine)return {missing:true}
     const a=engine.all[0].material.uniforms
     if(typeof s==='number')a.worksState.value.z=s
     const info={telemetry:engine.direct?.counts,fitting:engine.contact?.stats}
     return Object.assign(info,Object.fromEntries(['eye','worksEye','sun','worksState','flight','siteMetric','worksMirror','clock','day','gold','storm'].map(key=>[key,a[key].value])))
   },o.plant))
   if(o.stats)console.log(await page.evaluate(()=>{
    const {renderer:r,scene:s,cascadeStats:c}=check
    const count={}
    for(const n of s.children)if(n.visible&&n.geometry){
      const name=n.userData.kind||n.name||'unnamed'
      const tri=Math.ceil((n.geometry.index?.count||n.geometry.attributes.position.count)/3)
      const a=count[name] ||= [0,0]
      a[0]++
      a[1]+=tri*(n.count||n.geometry.instanceCount||1)
    }
    return {programs:r.info.programs.length,materials:rehearsal.size,calls:r.info.render.calls,triangles:r.info.render.triangles,cascades:c,top:Object.entries(count).sort((a,b)=>b[1][1]-a[1][1]).slice(0,14)}
   }))
   if(o.find)console.log(await page.evaluate(find=>[...rehearsal.values()].filter(m=>m.fragmentShader.includes(find)).map(m=>[m.id,m.fragmentShader.length,!!m.defines?.ECONOMY]).slice(0,60),o.find))
   if(!o.frozen)for(const [name,old] of targets){
    let fresh=await read(name)
    if(old===fresh)continue
    const touched=await page.evaluate(({old,fresh})=>{
     const affected=[]
     const trim=v=>v.replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,' ')
     for(const m of rehearsal.values()){
      let changed=false
      for(const key of ['fragmentShader','vertexShader']){
       let source=m[key]
       if(!source)continue
       for(const [a,b] of [[old,fresh],[trim(old),trim(fresh)]]){
         if(source.includes(a)){
          m[key]=source.split(a).join(b)
          changed=true
          break
         }
       }
      }
      if(changed){
       m.dispose()
       m.needsUpdate=true
       affected.push(m.id)
      }
     }
     return affected
    },{old,fresh})
    console.log('updated',name,touched.length,createHash('sha256').update(fresh).digest('hex').slice(0,10))
    if(touched.length)targets.set(name,fresh)
    else console.log('Missing target',name)
   }
   if(o.shots){
    const folder=o.out||'studio'
    assert(safe.test(folder))
    const dir='qa/'+folder
    mkdirSync(dir,{recursive:true})
    for(const t of o.shots.split(',')){
      const v={...views.find(v=>v.slug===t),...o.view}
      assert(v.slug&&safe.test(v.slug),'Unknown camera')
      if(o.profile){
        await installMeter(page)
        await collecting(page,true,o.profile==='sync')
      }
      const result=await expose(page,v,o.scale||1,o.passes||2,!!o.lossless)
      if(o.profile){
         const frames=await collecting(page,false)
         console.log('profile',tally(frames))
         writeFileSync(dir+'/'+v.slug+'-cost.json',JSON.stringify(frames))
      }
      const {image,...log}=result
      const file=Buffer.from(image,'base64')
      const ext=o.lossless?'.png':'.jpg'
      if(o.lossless){
        assert(file.toString('hex',0,8)==='89504e470d0a1a0a','Missing PNG header')
        assert(file.readUInt32BE(16)===log.w&&file.readUInt32BE(20)===log.h,'Wrong canvas size')
      }
      log.sha256=createHash('sha256').update(file).digest('hex')
      log.source=app.hash
      writeFileSync(dir+'/'+v.slug+ext,file)
      writeFileSync(dir+'/'+v.slug+'.json',JSON.stringify(log))
      console.log(folder,v.slug,log.timings.at(-1),log.percentile,log.calls,log.triangles,log.error,log.lost,log.errorsInShader)
      assert(!log.error&&!log.lost&&!log.errorsInShader,'Bad WebGL state')
    }
   }
   console.log('ok',errors.length)
  }catch(error){console.error(error.message?.slice(0,400)||'unexpected error')}
 }
}finally{await app.finish();input.close()}
