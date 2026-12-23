import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {launchOptions} from '../chromium.js'
const src=await build({entryPoints:['tools/valley/windowProbe.js'],write:false,bundle:true,format:'iife',globalName:'instrument'})
const browser=await chromium.launch(launchOptions())
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('console',m=>{
    if(m.type()==='error')errors.push(m.text())
    console.log(m.text().slice(0,540))
 })
 await page.addScriptTag({content:src.outputFiles[0].text})
 const rows=await page.evaluate(()=>instrument.test())
 console.table(rows)
 assert.deepEqual(errors,[])
 let checked=0
 for(let r of rows){
    assert(!r.error&&r.worst<=2*255/2048&&!r.wrong&&r.live)
    checked+=r.n
 }
 console.log(checked,'channels compared')
}finally{await browser.close()}
