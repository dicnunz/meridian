import {createRequire} from 'node:module'
import {oneFile} from '../meridian2/tools/isolated.js'
import {launchOptions} from '../meridian2/tools/chromium.js'
import {createInterface} from 'node:readline'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const {chromium}=createRequire(new URL('../meridian2/package.json',import.meta.url))('playwright')
const now=()=>Math.round(performance.now()/1000)
process.env.MERIDIAN_MESA='1'
const filename='../meridian2/Meridian.html'
const sha=createHash('sha256').update(readFileSync(filename)).digest('hex')
console.log('Engine',sha)
const options=launchOptions()
options.args=options.args.filter(a=>!a.startsWith('--no-sandbox'))
const browser=await chromium.launch(options)
const lines=createInterface({input:process.stdin,terminal:false})
try{
 const page=await browser.newPage({viewport:{width:512,height:288}})
 const local=await oneFile(page,filename)
 const errors=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 page.on('console',e=>{if(e.type()==='error')console.log('Console',e.text().slice(0,140))})
 page.setDefaultTimeout(460000)
 await page.goto(local.root+'?still&site=0&look=ridge',{waitUntil:'commit'})
 console.log('Loaded page',now())
 await page.waitForFunction(()=>window.ready)
 console.log('Ready',now(),await page.evaluate(()=>{
  const {renderer,p,settings,ground}=check
  const gl=renderer.getContext()
  const deb=gl.getExtension('WEBGL_debug_renderer_info')
  return [p.x,p.y,p.z,p.yaw,p.pitch,ground(5.7,-25181.5),gl.getParameter(deb.UNMASKED_RENDERER_WEBGL)]
 }))
 async function capture(row,quality){
   const {image,err,size}=await page.evaluate(({row,quality})=>{
     const {p,frame,renderer,ground,settings}=check
     const [x,y,z,yaw,pitch,roll,fov,hour,tm,weather=0]=row
     Object.assign(p,{mode:'fly',deck:null,x,y,z,yaw,pitch,roll,heading:yaw,v:0,vx:0,vz:0,vy:0,zoom:1,wet:false})
     Object.assign(settings,{cycle:0,weather,scale:'1',fov,hour,lamp:false})
     frame(performance.now(),undefined,tm)
     const gl=renderer.getContext()
     return {image:renderer.domElement.toDataURL('image/jpeg',quality).split(',')[1],err:gl.isContextLost()||gl.getError(),size:[renderer.domElement.width,renderer.domElement.height]}
   },{row,quality})
   if(errors.length||err)throw Error('GL '+err+' '+errors.join(','))
   return {data:Buffer.from(image,'base64'),size}
 }
 async function run(ts){
  let [src,width,tag,video]=ts.split(' ')
  let tasks=JSON.parse(readFileSync('work/'+src+'.json','utf8'))
  const widthN=Number(width)
  const dest='work/'+tag
  const q=video?0.991:.913
  await page.setViewportSize({width:widthN,height:Math.round(widthN*9/16)})
  let enc
  if(video){
   enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-vf','scale=1920:1080:flags=lanczos+accurate_rnd:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,sidedata=mode=delete:type=ICC_PROFILE,format=yuv420p,setsar=1','-c:v','libx264','-profile:v','high','-level:v','4.1','-threads','2','-preset','medium','-crf','14','-g','60','-maxrate','40M','-bufsize','44M','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','iec61966-2-1','-movflags','+faststart+write_colr',dest+'.mp4'],{stdio:['pipe','ignore','inherit']})
  }
  const at=now()
  for(let i=0;i<tasks.length;i++){
   const {data,size}=await capture(tasks[i],q)
   if(size[0]!==widthN)throw Error("unexpected resolution "+JSON.stringify(size))
   if(video){if(!enc.stdin.write(data))await once(enc.stdin,'drain')}
   else writeFileSync(dest+'-'+('00'+i).slice(-3)+'.jpg',data)
   if(i%8===0||i===tasks.length-1)console.log(tag,i+1,tasks.length,size.join(' x '),now()-at)
  }
  if(enc){enc.stdin.end();let code=await once(enc,'exit');if(code[0])throw Error('encoder '+code)}
  console.log('Finished',tag,now()-at, 'seconds',local.requests.length,'requests')
 }
 for await(const line of lines){
  if(line==='quit')break
  if(line)try{await run(line.trim())}catch(e){console.error(e)}
 }
}finally{await browser.close()}
