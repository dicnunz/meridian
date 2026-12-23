// Load the shader registry into a fresh WebGL2 context with a real
// height field. Link all three passes before packaging the texture banks.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const names=process.argv.slice(2)
const make=names.length?names:['mainland','edge']
const systems={
  deciduous:['botany','closeMaterial'],canopy:['nature','spritemat'],
  slabs:['counties/quarry','quarrySurface'],
  mainland:['render','terrain'],edge:['valley/brink','wetland'],
  street:['borough/bitumen','roadSurface'],
  umbrellas:['umbrellas','umbrellas'],
  windows:['windowpane','panes',{a:11,b:-281,floor:4,clear:4,width:5,depth:4}],
  tailor:['valley/people/materials','fittingVertex'],
  contact:['valley/contact','soleContact'],
  weather:['weather','precipitation'],
  motors:['motor','trafficSkin'],
  driver:['motors/cabin/weather','windshield']
}
for(const m of make)assert(Object.hasOwn(systems,m))
const src=`
 import * as T from 'three'
 import {scene,renderer,camera,uni,U,mesh,shader} from './src/render.js'
 import {moving,coating} from './src/valley/lacquer.js'
 import {interiorVertex,upholstery} from './src/motors/cabin/upholstery.js'
 import {quarryVertex} from './src/counties/quarry.js'
 import {roadVertex} from './src/borough/bitumen.js'
 import {fittingFragment} from './src/valley/people/materials.js'
 import {glassVertex} from './src/motors/cabin/weather.js'
 import {setHeightMap} from './src/land.js'
 ${make.map((m,i)=>"import {"+systems[m][1]+" as build"+i+"} from './src/"+systems[m][0]+".js'").join('\n')}
 window.checkPrograms=async()=>{
   const bytes=new Uint8Array(await (await fetch('/chart')).arrayBuffer())
   const map=new T.DataTexture(bytes,2048,2048)
   map.needsUpdate=true
   setHeightMap(bytes)
   uni('height',map)
   function sample(name,mat){
      const ob=mesh(new T.BufferGeometry(),mat)
      ob.name=name
   }
   ${make.map((m,i)=>m==='motors'?'sample("platoon",build'+i+'());sample("car",shader(moving,coating));sample("windscreen",shader(moving,"#define WINDSCREEN\\n"+coating));':
      (m==='deciduous'||m==='canopy')?'sample("'+m+'",build'+i+'());':
      m==='slabs'?'sample("flags",shader(quarryVertex,build'+i+'));':
      m==='street'?'sample("avenue",shader(roadVertex,build'+i+'));':
      m==='umbrellas'?'U.rainAir.value.set(1,1,0,0);U.rainLevel={value:1};U.snowfall={value:0};const gear=build'+i+'();const wearer=new T.Object3D();wearer.userData.joints=Array.from({length:15},()=>new T.Matrix4());for(let id=0;id<8;id++)gear.dress(wearer,{walk:true},id,id,10,5,2);gear.end();':
      m==='tailor'?'sample("field coat",shader(build'+i+',fittingFragment));':
      m==='driver'?'sample("seat",shader(interiorVertex,upholstery));sample("wiper",shader(glassVertex,build'+i+'));':
      'build'+i+'('+(systems[m][2]?JSON.stringify(systems[m][2]):'')+');').join('\n')}
   const gl=renderer.getContext(),log=[],done=new Set()
   for(let o of scene.children)for(let k of ['complete','reduced','caster']){
      const m=k==='caster'?o.userData.complete?.caster:o.userData[k]
      if(!m?.isShaderMaterial||done.has(m))continue
      done.add(m)
      o.material=m
      renderer.compile({traverse(fn){fn(o)},traverseVisible(fn){fn(o)},background:null,environment:null},camera,scene)
      const p=renderer.properties.get(m).currentProgram
      const ok=p&&gl.getProgramParameter(p.program,gl.LINK_STATUS)
      const item={ok,k,name:o.name||o.userData.kind||'field'}
      if(!ok){
         item.reason=p?gl.getProgramInfoLog(p.program):'program missing'
         if(p)for(let s of [p.vertexShader,p.fragmentShader]){
           const msg=gl.getShaderInfoLog(s)
           if(!msg)continue
           const pos=Number(msg.match(/ERROR: [0-9]+:([0-9]+)/)?.[1])
           item.reason+=msg+' '+gl.getShaderSource(s).split('\\n').slice(pos-3,pos+1).join('\\n')
         }
      }
      log.push(item)
   }
   return log
 }
`
const script=(await build({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,target:'es2022'})).outputFiles[0].text
process.env.MERIDIAN_MESA ??='1'
const options=launchOptions()
options.args=options.args.filter(a=>!['--no-sandbox','--disable-dev-shm-usage'].includes(a))
const browser=await chromium.launch(options)
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e))
 await page.route('**/*',route=>route.fulfill(route.request().url().endsWith('/chart')?
   {body:readFileSync('/tmp/heights'),contentType:'application/octet-stream'}:{body:'<!doctype html><body>',contentType:'text/html'}))
 await page.goto('http://localhost/')
 await page.addScriptTag({content:script})
 const log=await page.evaluate(()=>window.checkPrograms())
 const errors=log.filter(x=>!x.ok)
 console.log(log.length,'programs',JSON.stringify(errors.length?errors:log.map(q=>[q.name,q.k])))
 assert(log.length>0&&errors.length===0)
}finally{await browser.close()}
