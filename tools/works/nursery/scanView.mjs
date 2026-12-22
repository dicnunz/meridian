import {build} from 'esbuild'
import {chromium} from 'playwright'
import {launchOptions} from '../../chromium.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import {views} from '../views.js'
const code=await build({entryPoints:['tools/works/nursery/tray.js'],format:'iife',globalName:'tray',bundle:true,write:false,target:'es2020'})
const flags=launchOptions()
flags.args=flags.args.filter(a=>!['--no-sandbox','--disable-dev-shm-usage'].includes(a))
const browser=await chromium.launch(flags)
try{
 const page=await browser.newPage()
 page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,1400))})
 page.on('pageerror',console.log)
 await page.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><title>Specimen tray</title>'})
   if(path==='/underleaf.webp')return route.fulfill({path:'assets/underleaf.webp'})
   return route.abort()
 })
 await page.goto('https://works.test/')
 await page.addScriptTag({content:code.outputFiles[0].text})
 const result=await page.evaluate(poses=>tray.test(poses),[views.tumble,views.amber,views.russet])
 mkdirSync('qa/works/tmp/flora',{recursive:true})
 writeFileSync('qa/works/tmp/flora/tray.jpg',Buffer.from(result,'base64'))
}finally{await browser.close()}
