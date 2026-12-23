// Fitting room for the player's body. Use the same two-link pose,
// garment shader and wardrobe path as the real cockpit and foot cameras.
// The neutral set makes construction errors visible even under the sole.
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
const base=`
import * as T from 'three'
import {U,camera,scene,renderer,uni,mesh,shader} from './src/render.js'
import {hikePose,faceTrail} from './src/hiking.js'
import {fittingVertex,fittingFragment} from './src/valley/people/materials.js'
import {fieldKit} from './src/valley/people/fieldKit.js'
import {loadCargo,unloadCargo} from './src/cargo.js'
window.fitShots=async (options)=>{
  const gl=renderer.getContext()
  let failures=[]
  uni('sunProjection',new T.Matrix4().makeTranslation(10,10,10))
  uni('sleeveSun',null)
  uni('sleeveFrame',new T.Matrix4())
  uni('fieldGear',new T.Vector4())
  const m=Array.from({length:15},()=>new T.Matrix4())
  uni('joints',m)
  const width=options.width||900,height=options.height||Math.round(width*9/16)
  const aa=Math.max(1,Math.min(3,options.ss||1))
  renderer.setSize(aa*width,aa*height)
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')
  const start=performance.now()
  const visibility=options.light&&Uint8Array.from(atob(options.light),c=>c.charCodeAt(0))
  const g=fieldKit(visibility)
  const gear=loadCargo([[g,null,'fieldkit']])
  const data=structuredClone(gear.shipment,{transfer:gear.transfer})
  const [[coat]]=unloadCargo(data)
  const mat=shader(fittingVertex,fittingFragment)
  const ob=mesh(coat,mat)
  const faces=coat.index
  let limited=false
  const created=performance.now()-start
  const detail=[]
  const images={}
  for(const [label,input] of Object.entries(options.views)){
     const v={...options,...input},p={x:0,y:1.72,z:0,pitch:v.pitch??-1.39,yaw:0,bob:0,mode:'walk',vy:v.vy||0}
     const h=faceTrail(p)
     if(v.parts){
        const idx=[]
        for(let i=0;i<faces.count;i+=3){
           const tag=coat.attributes.piece.getX(faces.getX(i))
           if(v.parts.includes(tag))idx.push(faces.getX(i),faces.getX(i+1),faces.getX(i+2))
        }
        coat.setIndex(idx)
        limited=true
     }else if(limited){coat.setIndex(faces);limited=false}
     Object.assign(h,{gait:v.gait||0,speed:v.speed||0,air:v.air||0,fold:v.fold||0,turn:v.turn||0})
     const t=v.t??12.643
     hikePose(m,p,t)
     if(v.held&&globalThis.heldFixture)globalThis.heldFixture(m,t,p,v)
     const from=v.from||[0,1.676-.482*h.fold,.304+.086*h.speed/8]
     const to=v.to||[0,from[1]+Math.sin(p.pitch),from[2]+Math.cos(p.pitch)]
     if(v.local!=null) {
        const joint=m[v.local]
        const world=a=>new T.Vector3(...a).applyMatrix4(joint).toArray()
        from.splice(0,3,...world(from));to.splice(0,3,...world(to))
     }
     const sight=new T.Vector3(...to).sub(new T.Vector3(...from))
     U.eye.value.set(...from)
     U.sun.value.set(...(v.sun||[-.738,.94,.459])).normalize()
     U.day.value=v.day??1;U.gold.value=v.gold??.33
     U.fieldGear.value.set(v.wet??0,v.held?1:0,0,v.flex??(v.speed||0)/7.625)
     U.torch.value.w=v.held?.73:0
     U.civicHour.value=v.hour??16.71
     U.clock.value=t
     camera.aspect=width/height
     camera.fov=v.fov||65
     camera.up.set(...(v.up||[0,1,0]))
     camera.lookAt(sight)
     camera.updateProjectionMatrix()
     camera.updateMatrixWorld()
     scene.background=new T.Color().setRGB(...(v.colour||[.051,.052,.056]))
     const at=performance.now()
     renderer.render(scene,camera)
     ctx.drawImage(renderer.domElement,0,0,width,height)
     images[label]=canvas.toDataURL('image/jpeg',.991).slice(23)
     const status=gl.getError()
     if(status||gl.isContextLost())failures.push([label,status])
     detail.push([label,+(performance.now()-at).toFixed(1)])
  }
  const report={created,failures,detail,count:coat.attributes.position.count,tri:faces.count/3,bytes:gear.bytes}
  return {images,report}
}
`
const first={
  high:{},low:{fold:1},left:{fold:1,gait:.37,speed:1.31},run:{speed:7.31,gait:.019},
  front:{from:[.201,1.083,2.341],to:[0,.719,0],fov:40},
  profile:{from:[1.872,.917,1.191],to:[0,.756,0],fov:39,sun:[.39,.87,.358],fold:1},
  upper:{local:9,from:[-.291,-.252,.391],to:[0,-.244,0],fov:62},
  boot:{local:5,from:[.203,.159,.273],to:[0,-.02,.061],fov:42}
}
async function run(page,options){
   const code=(await build({stdin:{contents:base+(options.extra||''),resolveDir:process.cwd()},bundle:true,write:false,target:'es2022'})).outputFiles[0].text
   await page.goto('http://localhost/?logdepth')
   await page.addScriptTag({content:code})
   const request=options.views||first
   for(const k of Object.keys(request))if(request[k]===true)request[k]=first[k]||{}
   if(options.ao)options.light=readFileSync('assets/oilskin.bin').toString('base64')
   const {images,report}=await page.evaluate(opts=>window.fitShots(opts),{...options,views:request})
   assert(/^[\w-]+$/.test(options.out))
   const dir='qa/works/tmp/'+options.out
   mkdirSync(dir,{recursive:true})
   for(const [label,image] of Object.entries(images)){
      assert(/^[\w-]+$/.test(label))
      writeFileSync(dir+'/'+label+'.jpg',Buffer.from(image,'base64'))
   }
   console.log(options.out,JSON.stringify(report))
   assert(!report.failures.length)
}
const input=createInterface({input:process.stdin,terminal:false})
const lines=input[Symbol.asyncIterator]()
process.env.MERIDIAN_MESA??='1'
const flags=launchOptions()
flags.args=flags.args.filter(a=>!['--no-sandbox','--disable-dev-shm-usage'].includes(a))
const browser=await chromium.launch(flags)
try{
 const page=await browser.newPage()
 await page.route('**/*',r=>r.fulfill({body:'<!doctype html><body>',contentType:'text/html'}))
 page.on('pageerror',e=>console.error(String(e).slice(0,400)))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1100))})
 for await(const line of lines){
   if(!line.trim())continue
   if(line==='quit')break
   try{await run(page,line[0]==='{'?JSON.parse(line):{out:line})}catch(e){console.log(e.message?.slice(0,770))}
 }
}finally{input.close();await browser.close()}
