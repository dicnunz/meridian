// Save complete independent parts of a long capture. The live game never
// waits for a real-time media clock, and a slow frame cannot drop another.
import {spawn,execFileSync} from 'node:child_process'
import {renameSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'

export function recorder(dir,fps,{stream,partSize=3*fps}){
  assert(['rgb','rgb4','edit','print'].includes(stream))
  assert(Number.isInteger(partSize)&&partSize>0)
  const parts=[]
  // Retain native RGB for the final colour conversion. CRF 4 saves
  // memory during the fragmented capture while keeping every channel.
  const lossless=stream==='rgb'
  const rgb=lossless||stream==='rgb4'
  const format=stream==='edit'?'yuv444p':'yuv420p'
  const color=rgb?[
     '-c:v','libx264rgb','-crf',lossless?'0':'4','-preset',lossless?'veryfast':'medium','-pix_fmt','rgb24','-color_range','pc'
  ]:[
     '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format='+format,
     '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
     '-c:v','libx264','-crf',stream==='edit'?'8':'13','-preset',stream==='edit'?'medium':'slow','-tune','film'
  ]
  let child,done,folder,first,n=0,width=0,height=0,tick,bytes
  function begin(tag,record){
    first=tag
    folder=dir+'/'+first
    tick=record.k
    n=0
    bytes=0
    child=spawn('ffmpeg',['-hide_banner','-nostdin','-loglevel','error','-y',
      '-threads','1','-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','pipe:0',
      '-an',...color,'-threads','2','-g',String(2*fps),'-movflags','+faststart',
      '-f','mp4',folder+'.partial'],{stdio:['pipe','ignore','pipe']})
    let errors=''
    child.stderr.on('data',s=>{errors=(errors+s).slice(-1500)})
    // Also catch write failures via the callback of the specific frame.
    child.stdin.on('error',e=>{errors=String(e?.message||e)+' '+errors})
    done=new Promise(resolve=>{
      child.once('close',code=>resolve({code,errors}))
      child.once('error',e=>resolve({code:-1,errors:String(e)}))
    })
  }
  async function end(abort=false){
    if(!child)return
    const proc=child
    child=null
    proc.stdin.end()
    const {code,errors}=await done
    if(abort)return
    if(code!==0)throw Error('ffmpeg failed with '+code+' '+errors)
    const probe=execFileSync('ffprobe',['-v','error','-select_streams','v:0',
      '-show_entries','stream=width,height,pix_fmt,nb_frames,avg_frame_rate,duration',
      '-of','json',folder+'.partial'])
    const [stat]=JSON.parse(probe).streams
    assert.equal(+stat.nb_frames,n)
    assert.equal(stat.width,width)
    if(rgb)assert.equal(stat.pix_fmt,'gbrp')
    assert.equal(stat.height,height)
    assert.equal(stat.avg_frame_rate,fps+'/1')
    assert(Math.abs(stat.duration-n/fps)<.0001)
    const file=first+'.mp4'
    const len=statSync(folder+'.partial').size
    renameSync(folder+'.partial',folder+'.mp4')
    const info={file,first,tick,n,width,height,bytes,encoded:len,format:stat.pix_fmt}
    parts.push(info)
    return info
  }
  return {
    parts,
    async append(data,tag,record){
      if(!width){
        width=record.width
        height=record.height
      }
      assert.deepEqual([record.width,record.height],[width,height])
      if(!child)begin(tag,record)
      await new Promise((resolve,reject)=>child.stdin.write(data,e=>e?reject(e):resolve()))
      n++;bytes+=data.length
      record.part=first
      record.sample=n-1
      if(n===partSize)return end()
    },
    end
  }
}
