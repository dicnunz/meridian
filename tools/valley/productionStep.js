import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
import {walkTest} from './foot.js'
import {audit as movement} from './groundTruth.js'
export async function meet(page,opts={}){
 const tag=opts.tag||'test'
 assert(/^[\w-]+$/.test(tag))
 if (!opts.original) {
   const app=await build({
     stdin:{contents:`
       import {pace,eyeMotion,spring} from './src/valley/stride.js'
       import {glide} from './src/valley/slide.js'
       Object.assign(globalThis.marchParts,{pace,eyeMotion,spring,glide})
     `,resolveDir:process.cwd()},
     write:false,bundle:true,minify:true,
   })
   await page.addScriptTag({content:app.outputFiles[0].text})
 }
 const out={}
 if(!opts.noGround) {
   out.motion=await movement(page,opts)
   console.log(out.motion.summary)
 }
 if(opts.audit){
   assert(/^[\w-]+$/.test(opts.audit))
   const check=await import('./'+opts.audit+'.js?ts='+Date.now())
   out.special=await check.audit(page,opts)
   console.log(out.special.summary||'ok')
 }
 if(!opts.noWalk)out.walk=await walkTest(page)
 writeFileSync('qa/works/tmp/'+tag+'.json',JSON.stringify(out))
 console.log('done',tag)
}
