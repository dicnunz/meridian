import {createRequire} from 'node:module'
import {launchOptions} from '../meridian2/tools/chromium.js'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs'
import {oneFile} from '../meridian2/tools/isolated.js'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../meridian2/package.json',import.meta.url))('playwright')
const now=()=>Math.round(performance.now()/1000)
process.env.MERIDIAN_MESA='1'
const filename=resolve('../meridian2/Meridian.html')
const sha=createHash('sha256').update(readFileSync(filename)).digest('hex')
assert.equal(sha,'0de1a6b94d409240104cbf824698af464cec9f6788a28647496da0325dec8990')
const options=launchOptions()
options.args=options.args.filter(a=>!a.startsWith('--no-sandbox')&& !a.startsWith('--disable-dev-shm-usage'))
const browser=await chromium.launch(options)
const plan=JSON.parse(readFileSync('plan.json'))
const up=JSON.parse(readFileSync('work/up.json'))
const list=process.argv.slice(2)
const actions=list.map(v=>v.split(','))
const began=now()
function setup(n,nar){
 const [start,id,offset,title]=plan.findLast(r=>r[0]<=n)
 const i=n-start,src=i+offset
 let c={n,id,index:src,nar,sim:typeof id==='number'?id*5+src/30:null}
 if(id==='halo'){
   const [x,y,z,yaw,pitch,roll,fov,hour,tm]=up[src]
   const a=Math.min(Math.max(n/76,0),1)
   const s=a*a*(3-2*a)
   c.farm={x,y,z,yaw:yaw+.242*(1-s),pitch:pitch+.067*(1-s),roll:roll*.85,fov:fov+19-s*2.5,hour,tm}
 }
 return c
}
try{
 const page=await browser.newPage({viewport:{width:600,height:640}})
 const source=await oneFile(page,filename)
 const errors=[],outside=[],network=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 page.on('request',r=>{let s=r.url();if(!s.startsWith(source.root)&&!s.startsWith('data:')&&!s.startsWith('blob:'))outside.push(s.slice(0,74));if(s.startsWith(source.root))network.push(s.slice(0,118))})
 page.on('console',e=>{if(e.type()==='error')console.log('Engine error',e.text().slice(0,128))})
 page.setDefaultTimeout(420000)
 await page.goto(source.root+'?still&site=34&visit=fluke',{waitUntil:'commit',timeout:170000})
 await page.waitForFunction(()=>window.ready)
 await page.context().setOffline(true)
 const log=await page.evaluate(()=>{
  const {renderer,p,settings}=check
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const report={name:document.title,hour:settings.hour,at:[p.x,p.y,p.z,p.mode],cam:[p.yaw,p.pitch,p.roll],renderer:gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),online:navigator.onLine,shots:check.duration,origin:location.protocol}
  return report
 })
 console.log('Offline',sha,JSON.stringify(log),now()-began)
 writeFileSync('work/launch-engine.json',JSON.stringify({sha,log,network,outside},null,2))
 assert.equal(outside.length,0)
 assert.equal(log.online,false)
 assert.equal(network.length,1)
 assert.equal(log.origin,'http:')
 assert.equal(log.shots,125)
 let enc
 for(const [type,label,from,to,w,h,dw,dh] of actions){
   const width=+w,height=+h,frames=[]
   assert(width>240&&height>180)
   const nar=width/height<1
   const source=`work/${label}`
   if(type==='film'&&existsSync(source+'.mp4')){console.log('Already captured',source);continue}
   await page.setViewportSize({width,height})
   if(type==='scout'){
     for(let j=0;j<plan.length-1;j++){
       const f=plan[j][0],end=plan[j+1][0]
       if(f>=Number(to)||end<=Number(from))continue
       const visits=f===0?[0,21,51,67,82,111]:f===544?[544,565,578,592,602,624,642,672]:[f,Math.floor((end+f)/2),end-1]
       frames.push(...visits)
     }
   }else{
     for(let f=+from;f<+to;f++)frames.push(f)
     const args=['-v','error','-y','-nostdin','-threads','1','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-vf','scale='+dw+':'+dh+':flags=lanczos+accurate_rnd:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,sidedata=mode=delete:type=ICC_PROFILE,format=yuv420p,setsar=1','-c:v','libx264','-profile:v','high','-level:v','4.1','-threads','2','-preset','fast','-crf','13','-g','45','-maxrate','58M','-bufsize','64M','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart+write_colr',source+'.partial.mp4']
     enc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']})
   }
   const at=now(),receipt=[]
   for(const [i,n] of frames.entries()){
    const control=setup(n,nar)
    const {base64,error,width:w,height:h,camera}=await page.evaluate(({control,quality})=>{
      const {n,id,index,nar,sim,farm}=control
      const {p,settings,renderer,frame}=check
      settings.scale='1'
      function ease(a,b,t){let s=Math.min(1,Math.max(0,(t-a)/(b-a)));return s*s*(3-2*s)}
      if(typeof id==='number'&&id!==23){
       frame(performance.now(),sim)
      }else if(id===23){
       check.compose(sim,settings)
       // Start above the calf, then widen to carry the complete formation inside
       // the closing portrait aperture. All camera changes happen in the game.
       const q=ease(565,604,n)
       const widen=nar?1.31+.12*(1-q):.94+.208*q
       settings.fov=Math.atan(Math.tan(settings.fov*Math.PI/360)*widen)*360/Math.PI
       p.roll+=.041-.079*q
       frame(performance.now(),undefined,p.takeTime)
      }else{
       Object.assign(p,farm,{mode:'fly',deck:null,heading:farm.yaw,v:0,vx:0,vy:0,vz:0,zoom:1,wet:false})
       Object.assign(settings,{cycle:0,weather:0,fov:farm.fov,hour:farm.hour,lamp:false})
       frame(performance.now(),undefined,farm.tm)
      }
      const gl=renderer.getContext(),canvas=renderer.domElement
      return {base64:canvas.toDataURL('image/jpeg',quality).split(',')[1],error:gl.isContextLost()||gl.getError(),
        width:canvas.width,height:canvas.height,camera:[p.x,p.y,p.z,p.yaw,p.pitch,p.roll,settings.fov,settings.hour,p.now]}
    },{control,quality:enc? .991:.942})
    if(errors.length||outside.length||error||w!==width||h!==height)throw Error('Bad frame '+JSON.stringify([error,w,h,errors,outside]))
    let data=Buffer.from(base64,'base64')
    if(enc){if(!enc.stdin.write(data))await once(enc.stdin,'drain')}
    else writeFileSync(source+'-'+('00'+i).slice(-3)+'.jpg',data)
    receipt.push({n,camera,sha:createHash('sha256').update(data).digest('hex')})
    if(i%10===0||i+1===frames.length)console.log(label,i+1,frames.length,'frame',n,'seconds',now()-at)
   }
   if(enc){
    const verdict=once(enc,'exit')
    enc.stdin.end();const code=(await verdict)[0]
    if(code)throw Error('FFmpeg '+code)
    renameSync(source+'.partial.mp4',source+'.mp4')
    enc=null
   }
   writeFileSync(source+'.log.json',JSON.stringify({sha,width,height,receipt,network,outside}))
   console.log('Finished',label,'seconds',now()-at)
 }
}finally{await browser.close()}
