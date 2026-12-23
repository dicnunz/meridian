// Validate every field in a saved stick pass and its associated
// fragments. The input samples and GL pictures have different clocks.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const input=process.argv[2]||'master'
const sparse=process.argv.includes('--sample')
const root=join('qa/works/tmp',input)
const load=key=>JSON.parse(readFileSync(join(root,key+'.json')))
const frames=load('frames'),parts=load('parts')
const {plan,rate,fps,steps}=load('take')
const {stride,contacts,summary}=load('walk')
assert.equal(summary.actions.length,1)
const [at,label,id]=summary.actions[0]
assert.equal(label,'Stop pump')
assert.equal(id,1)
assert(at>plan.start+plan.use[0][0])
assert.equal(stride.length,Math.round(rate*plan.seconds))
assert.equal(summary.count,stride.length)
assert(summary.maxStep<.046&&summary.maxError<.14)
assert(contacts.length>60&&contacts.length===summary.contacts)
const surfaces={}
let fastTurn=0,fastRise=0,shelter=0
for(let i=0;i<stride.length;i++){
  const p=stride[i]
  assert(p.slice(0,9).every(Number.isFinite))
  if(!i)continue
  let q=stride[i-1]
  let spin=Math.hypot(p[4]-q[4],p[5]-q[5])*rate*180/Math.PI
  let lift=Math.abs(p[2]+p[3]-q[2]-q[3])*rate
  if(p[9]!==q[9])shelter++
  fastTurn=Math.max(spin,fastTurn)
  fastRise=Math.max(lift,fastRise)
}
for(let i=0;i<contacts.length;i++){
 const c=contacts[i]
 assert.equal(c.serial,contacts[0].serial+i)
 if(i){
   assert(c.time>contacts[i-1].time)
   assert(c.side!==contacts[i-1].side)
 }
 const kind=[c.groundType,c.wet>.5?'wet':'dry',c.inside?'inside':'outside'].join('-')
 surfaces[kind]=(surfaces[kind]||0)+1
}
assert(shelter>=1&&summary.length>65)
assert(fastTurn<98,'unplanned look speed')
assert.equal(frames.length,steps.length)
assert.equal(summary.frames,frames.length)
assert.equal(new Set(frames.map(f=>f.sha)).size,frames.length,'repeated picture')
if(!sparse)assert.equal(frames.length,fps*plan.seconds)
let i=0,open=0,native=0,previous,masterBytes=0,perFrame=0
for(let q of parts){
 const path=join(root,q.file)
 assert.equal(statSync(path).size,q.encoded)
 const probe=JSON.parse(execFileSync('ffprobe',['-loglevel','error','-select_streams','v:0',
   '-show_entries','stream=width,height,nb_frames,pix_fmt,avg_frame_rate,duration','-of','json',path])).streams[0]
 assert.equal(probe.width,frames[0].width)
 assert.equal(probe.height,frames[0].height)
 assert.equal(probe.avg_frame_rate,fps+'/1')
 assert.equal(probe.pix_fmt,q.format)
 assert.equal(q.n,+probe.nb_frames)
 assert(Math.abs(probe.duration-q.n/fps)<.00001)
 assert.equal(q.tick,frames[i].k)
 assert.equal(q.first,frames[i].name)
 masterBytes+=q.encoded
 for(let n=0;n<q.n;n++,i++){
    let f=frames[i]
    assert.equal(f.sample,n)
    assert.equal(f.part,q.first)
    assert.equal(f.k,steps[i])
    if(!sparse)assert.equal(f.k,i*(rate/fps))
    assert(Math.abs(f.clock-(plan.start+f.t))<.00001)
    assert.equal(f.width,probe.width)
    assert.equal(f.height,probe.height)
    assert(!f.fast&&f.fov===plan.fov&&f.calls>20&&f.triangles>150000)
    assert.equal(f.lamp,plan.light[0]<=f.t&&f.t<plan.light[1])
    assert(f.eye.every(Number.isFinite)&&f.cam.every(Number.isFinite))
    assert(f.rack.every((x,k)=>x>=0&&x<=1&&(!previous||x>=previous.rack[k])))
    if(previous){
      assert(f.metres>=previous.metres&&f.clock>previous.clock)
      const dot=f.cam[8]*previous.cam[8]+f.cam[9]*previous.cam[9]+f.cam[10]*previous.cam[10]
      const turn=Math.acos(Math.min(1,Math.max(-1,dot)))
      perFrame=Math.max(perFrame,turn)
    }
    if(f.shutter>0)open++
    if(f.native)native++
    previous=f
 }
}
assert.equal(i,frames.length)
assert(frames.at(-1).rack.every(v=>v===1))
assert(frames.some(v=>v.grip>=2))
if(!sparse){
 assert(open>i*.7&&open===native)
 assert(perFrame<.12)
}
const hash=createHash('sha256').update(frames.map(f=>f.sha).join('')).digest('hex')
console.log({input,width:frames[0].width,height:frames[0].height,fps,frames:i,parts:parts.length,
 duration:i/fps,masterBytes,open,native,rate,inputs:stride.length,length:summary.length,maxError:summary.maxError,
 fastTurn,fastRise,shelter,contacts:contacts.length,surfaces,hash})
