import {createRequire} from 'node:module'
import {statSync,mkdirSync,existsSync,readFileSync,writeFileSync,appendFileSync,renameSync,statfsSync} from 'node:fs'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
const {build:pack}=createRequire(new URL('../../meridian2/package.json', import.meta.url))('esbuild')
const started=Date.now()
export default async function record(st,name,option="scout",label=name,ow,frames){
 const {scene:a}=await import('./'+name+'.mjs?h='+Date.now())
 const isTake=option==='take'||option==='test',audioOn=isTake||option==='listen'
 const fps=a.fps||60, width=+ow||(isTake?a.width:640),height=a.portrait?width*16/9:width*9/16
 const [outW,outH]=a.out??(a.portrait?[1080,1920]:[1920,1080])
 assert(Number.isInteger(height)&&outW/outH===width/height)
 if(isTake&&option!=='test')assert(width>=outW&&height>=outH)
 const uhd=outW*outH>2100000
 const total=frames?+frames:Math.round(fps*a.duration)
 const base=(isTake?'takes/':'work/')+label
 if(existsSync(base+'.mkv'))throw Error('Already shot: '+label)
 if(option==='take')assert(statfsSync('.').bavail*statfsSync('.').bsize>150e6)
 const plan=isTake?Array.from({length:total},(_,k)=>k):
  [...new Set((a.samples||Array.from({length:Math.ceil(a.duration)},(_,k)=>k)).map(t=>Math.min(total-1,Math.round(t*fps))))].sort((a,b)=>a-b)
 const t0=st.now()
 const start=(!st.page||isTake||option==="listen")?await st.load(a.url,688,387):"Scout"
 const {page,local,errors,outsiders,ev,size,now}=st
 assert(page,'load page before record')
 const bundle=await pack({entryPoints:['studio/'+name+'.mjs'],write:false,bundle:true,globalName:'Capture',format:'iife',platform:'browser'})
 const src=bundle.outputFiles[0].text
 await page.addScriptTag({content:src})
 await size(width,height)
 const pre=a.preroll??.576
 const extent=total/fps
 const born=await ev(async ({pre,extent,audioOn,fps})=>{
   window.idx=-1;window.rate=fps
   window.ctl=window.Capture.scene
   if(audioOn)window.head=recording(pre+extent+0.256)
   const init=await ctl.setup()
   window.tapelog=[]
   if(audioOn){
    // Preroll at the starting position to stabilize near-field signals.
    draw()
    await new Promise(resolve=>setTimeout(resolve,200))
    await head.march(pre*.33); draw()
    await head.march(pre*.66); draw()
   }
   return [init || state(),window.innerWidth,document.querySelector('#audio').getAttribute('aria-pressed')]
 },{pre,extent,audioOn,fps})
 console.log('Action',name,option,born,width,height,fps,total,'started',now()-t0)
 assert(!errors.length && !outsiders.length)
 const receipt={game:st.build,transition:a.cuts,config:st.hash(src),capture:label,option,name,title:a.title,width,height,out:[outW,outH],fps,total,pre,url:a.url,start,born,time:new Date().toISOString(),log:[]}
 let mask
 if(a.mask)mask=await page.addStyleTag({content:a.mask})
 const path=base+'.json'
 let enc,done
 if(isTake) {
  let filters=['scale='+outW+':'+outH+':flags=lanczos+accurate_rnd:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709','sidedata=mode=delete:type=ICC_PROFILE','format=yuv420p','setsar=1']
  let opts=['-hide_banner','-loglevel','error','-nostdin','-y','-xerror','-threads','1','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-vf',filters.join(','),'-c:v','libx264','-profile:v','high','-level:v',uhd?'5.2':'4.2','-threads:v','2','-preset','slow','-crf',String(a.crf||15.5),'-pix_fmt','yuv420p','-g',String(fps),'-maxrate',a.maxrate??(uhd?'86M':'42M'),'-bufsize',uhd?'124M':'56M','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
  if(a.cuts?.length)opts.push('-force_key_frames',a.cuts.join(','))
  opts.push(base+'.writing.mkv')
  enc=spawn('ffmpeg',opts,{stdio:['pipe','ignore','inherit']})
  done=once(enc,'exit')
  enc.stdin.on('error',e=>console.error(e))
 }
 const ts=now()
 let prev,dup=0
 try{
  for(const [k,n] of plan.entries()){
   const mark=performance.now()
   const result=await ev(async({n,pre,quality,screen})=>{
    if(window.head)await head.march(pre+n/rate)
    let sample
    for(let i=idx+1;i<=n;i++){
     sample=ctl.control(i,i/rate,1/rate)
     if(!(i%24)&&i!==n&&ctl.intermediate)draw()
    }
    window.idx=n
    draw()
    if(ctl.post)ctl.post(n,n/rate)
    const im=screen ? {state:state(),size:[r.domElement.width,r.domElement.height]} : shot(quality)
    im.extra=sample
    return im
   },{n,pre,screen:!!a.mask,quality:isTake?1:.946})
   if(errors.length||outsiders.length||result.size[0]!==width||result.size[1]!==height)throw Error(JSON.stringify([n,errors,outsiders,result.size]))
   const b=a.mask?await page.screenshot({type:'jpeg',quality:isTake?100:95}):Buffer.from(result.image,'base64')
   if(b.length<2500)throw Error('Short image '+b.length)
   const hash=st.hash(b)
   if(hash===prev)dup++
   prev=hash
   if(enc){
    if(enc.exitCode!=null)throw Error('FFmpeg failed')
    if(!enc.stdin.write(b))await once(enc.stdin,'drain')
   } else writeFileSync(base+'-'+String(n).padStart(4,'0')+'.jpg',b)
   const cost=Math.round(performance.now()-mark)
   receipt.log.push({n,hash,p:result.state,sim:result.extra,ms:cost})
   if(!enc||k%20===0||k===plan.length-1){
    const report=[name,k+1,plan.length,'frame',n,cost+'ms','elapsed',now()-ts,'dupes',dup,JSON.stringify(result.extra)?.slice(0,250)]
    console.log(...report)
    writeFileSync(path,JSON.stringify(receipt))
   }
  }
  if(mask)await mask.evaluate(node=>node.remove())
  if(enc){
   enc.stdin.end()
   const [code]=await done
   assert.equal(code,0)
  }
  if(audioOn){
   const data=Buffer.from(await ev(()=>head.sound()),'base64')
   writeFileSync(base+'.f32',data)
   assert(data.length>=(pre+extent)*48000*8 && data.length<(pre+extent+.3)*48000*8)
  }
  receipt.elapsed=now()-t0
  receipt.drawTime=now()-ts;receipt.identical=dup
  receipt.net=local.requests.length
  assert(!errors.length&&!outsiders.length)
  if(enc)renameSync(base+'.writing.mkv',base+'.mkv')
  writeFileSync(path,JSON.stringify(receipt))
  console.log('Cut',label,option,receipt.elapsed,receipt.drawTime,'at',new Date().toISOString())
 }catch(e){if(enc&&enc.exitCode==null)enc.stdin.end();throw e}
}
