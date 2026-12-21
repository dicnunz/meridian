import {expose} from './frame.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {views} from './angles.js'
import {launch} from './browser.js'
const [out='qa/first',filter='*',w='1024',scale='1',passes='2',query='']=process.argv.slice(2)
const names=filter.split(',')
const list=filter==='*'?views:names.map(key=>views.find(v=>v.slug===key.trim()))
assert(list.length && list.every(Boolean),'Choose locations from angles.js')
const width=+w,height=Math.round(+w*9/16)
fs.mkdirSync(out,{recursive:true})
const run=await launch({width,height,query:'still&look=court'+query})
const {page,hash,errors,warnings}=run
const results={hash,width,height,scale,errors,warnings,images:[]}
function store(){fs.writeFileSync(out+'/report.json',JSON.stringify(results,null,2))}
try{
 results.load=await run.ready()
 results.renderer=await page.evaluate(()=>{
  const gl=check.renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
  return dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
 })
 console.log(results.renderer)
 for(const v of list){
  const t=performance.now()
  const result=await expose(page,v,scale,passes)
  const {image,...row}=result
  row.seconds=(performance.now()-t)*.001
  fs.writeFileSync(out+'/'+v.slug+'.jpg',Buffer.from(image,'base64'))
  results.images.push(row)
  store()
  console.log(row.name,row.mode,row.w,row.h,row.seconds.toFixed(2),row.timings.at(-1),row.percentile)
  assert(!row.error && !row.errorsInShader && !row.lost && row.pose.every(Number.isFinite))
  assert(row.percentile[4]-row.percentile[0]>18,'Unexpected blank canvas')
  assert.equal(errors.length,0)
 }
}finally{store();await run.finish()}
