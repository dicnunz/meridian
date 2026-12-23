import {launchOptions} from '../chromium.js'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const src=await build({entryPoints:['tools/valley/rubberProbe.js'],write:false,bundle:true,format:'iife',globalName:'wipe'})
const browser=await chromium.launch(launchOptions())
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:src.outputFiles[0].text})
 const r=await page.evaluate(n=>wipe.verify(n),Number(process.argv[2]||141))
 console.log(r)
 assert(r.lip>10240&&r.checked>440000&&r.material<.001)
 assert(r.normal<.00004&&r.cover>.004&&r.error<.003)
 assert(r.minimum>.019&&r.meshError<.025)
}finally{await browser.close()}
