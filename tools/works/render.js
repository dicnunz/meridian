// This small harness only isolates the real location from other towns,
// vegetation and atmospheric passes for rapid material/lighting checks.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import {launchOptions} from '../chromium.js'
import fs from 'node:fs'
import {views} from './views.js'
import assert from 'node:assert/strict'
const [out='qa/works/p0',names='aisle,approach,well,wheel,gallery',width='1024',scale='1',debug='0']=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const code=await build({entryPoints:['tools/works/staging.js'],bundle:true,write:false,target:'es2020',format:'iife',globalName:'bay'})
const flags=launchOptions()
flags.args=flags.args.filter(a=>!['--no-sandbox','--disable-dev-shm-usage'].includes(a))
const light=process.env.BANK
const directory=light?'qa/works/'+light:null
const sheet=light?JSON.parse(fs.readFileSync(directory+'/sheet.json')):null
const browser=await chromium.launch(flags)
try{
 const w=Number(width), h=Math.round(w*9/16)
 const page=await browser.newPage({viewport:{width:w,height:h}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text()); if(m.type()!=='warning')console.log(m.text().slice(0,1400))})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.route('**/*',async route=>{
  const path=new URL(route.request().url()).pathname
  const bank=/^\/assets\/irradiance([0-2])\.webp$/.exec(path)
  if(light&&bank)return route.fulfill({path:directory+'/bank'+bank[1]+'.webp'})
  if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><title>Works</title>'})
  if(/^\/assets\/[a-zA-Z0-9_-]+\.(jpg|webp|png|dat|bin)$/.test(path))return route.fulfill({path:'.'+path})
  return route.abort()
 })
 await page.goto('https://works.test/')
 await page.addScriptTag({content:code.outputFiles[0].text})
 const opts={w,h,sheet,turns:JSON.parse(process.env.TURN||'[]'),journals:process.env.CURVES!=='0',steam:process.env.STEAM!=='0',boots:+process.env.TREAD||0,packed:process.env.PACK==='1',size:+process.env.SUN||2560,scale:+scale,quality:+process.env.LEVEL||0,debug:+debug}
 console.log('ready',await page.evaluate(o=>bay.stage(o),opts))
 let index=0
 for(let key of (names==='*'?Object.keys(views):names.split(','))){
  const pose=key==='custom'?JSON.parse(process.env.POSE):[...views[key]]
  if(process.env.HOUR)pose[3]=+process.env.HOUR
  const time=(+process.env.MOMENT||1.411)+(+process.env.SPAN||0)*index
  const {jpg,...info}=await page.evaluate(p=>paint(p),{pose,pulse:process.env.PULSE?JSON.parse(process.env.PULSE):null,level:+process.env.EXP||1,weather:+process.env.WEATHER||0,time})
  if(process.env.SPAN)key+=String(index).padStart(3,'0')
  index++
  console.log(key,info.gl,info.triangles,info.calls,info.time.map(Math.round))
  assert(!info.lost&&!info.gl)
  fs.writeFileSync(out+'/'+key+'.jpg',Buffer.from(jpg,'base64'))
  fs.writeFileSync(out+'/'+key+'.json',JSON.stringify({pose,opts,info,time}))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
