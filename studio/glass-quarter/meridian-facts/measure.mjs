import {execFileSync as exec} from 'node:child_process'
import {writeFileSync as save, readFileSync as load} from 'node:fs'
import {strict as assert} from 'node:assert'
import {begin, playBall, swing} from '../meridian2/src/derby.js'
import {fieldDoor,park} from '../meridian2/src/ballpark.js'
import {setHeightMap} from '../meridian2/src/land.js'
import {book} from '../meridian2/src/bell/song/score.js'
import {schedule} from '../meridian2/src/borough/line.js'
import {ringSheet} from '../meridian2/src/borough/lakeside/strikes.js'
import {recordCar} from '../meridian2/src/borough/lakeside/resonance.js'

const ff=(args,input)=>exec('ffmpeg',['-hide_banner','-loglevel','error',...args],{input,maxBuffer:30*1024*1024})
const decoded=ff(['-i','../meridian2/assets/height.png','-pix_fmt','rgba','-f','rawvideo','pipe:1'])
assert.equal(decoded.length,2048*2048*4)
setHeightMap(decoded)
const trace=(aim,arc)=>{
  const p={...fieldDoor,mode:'walk',y:park.y+1.72}
  assert(begin(p))
  const a=p.derby
  a.arc=arc
  a.aim=aim*Math.PI/180
  a.time=a.duration-.137
  swing(p)
  let fence=null,board=null
  const pts=[]
  for(let i=0;i<3500&&a.stage!=='result';i++){
    playBall(p,1/240,0,0)
    if(!a.hit)continue
    const xy=[a.flight,...['x','y','z'].map(k=>a.ball[k])].map(x=>Number(x.toFixed(5)))
    if(a.hit.home||a.hit.wall)fence??=xy
    if(a.hit.board)board??=xy
    if(i%4===0||!pts.length||a.stage==='result'||xy===fence||xy===board)pts.push(xy)
  }
  console.log({aim,arc,fence,board,...a.records[0]})
  assert.equal(a.stage,'result')
  return {aim,arc,pts,fence,board,...a.records[0]}
}
const game=[trace(-30,24),trace(30,24),trace(0,29)]
assert.equal(game[0].result,'Home run')
assert.equal(game[1].result,'Off the wall')
assert(game[2].board)
const hz=44100,channels=(n)=>new Float32Array(Math.round(n*hz))
function at(signal,j){let k=Math.floor(j);return (signal[k]||0)*(1-j+k)+(signal[k+1]||0)*(j-k)}
function play(out,t,signal,rate,v,offset=0,hold=Infinity,dur=Infinity){
  const start=Math.round(t*hz)
  const count=Math.min(Math.ceil((signal.length-offset)/rate),out.length-start,Math.ceil(dur*hz))
  for(let i=0;i<count;i++)out[i+start]+=v*at(signal,offset+rate*i)*Math.exp(-Math.max(0,i/hz-hold)/.152)
}
function normal(a,level){
  const peak=a.reduce((max,v)=>Math.max(Math.abs(v),max),0)
  assert(peak>.01)
  return a.map(x=>x*level/peak)
}
const source=ff(['-i','../meridian2/assets/harp.mp3','-f','f32le','-ar',String(hz),'-ac','1','pipe:1'])
const harp=new Float32Array(source.buffer,source.byteOffset,source.byteLength/4)
const phrase=book[0].events.filter(e=>e.t<3.2)
const start=phrase.filter(e=>e.hand===1).map(e=>e.t)
const piano=channels(4.4)
for(const note of phrase){
 const i=Math.min(18,Math.max(0,Math.round((note.midi-33)/3)))
 const rate=2**((note.midi-33-3*i)/12)
 const hold=Math.min(3.41,note.span+.111)
 play(piano,note.t,harp,rate,note.v*(note.hand?.401:.348),i*hz*4,hold,Math.min(3.989/rate,hold+1.089))
}
const car=recordCar()
const bridge=schedule.legs.find(l=>l.begin.name==='Basin Bridge')
const cue=ringSheet().filter(e=>e.t>bridge.leave-4&&e.t<bridge.leave+7&&['gong','bar','whistle'].includes(e.kind))
const tram=channels(6.85)
const times=[]
for (const event of cue.slice(0,6)){
 const t=event.t-cue[0].t+.2
 times.push(t)
 play(tram,t,car.get(event.kind),24000/hz*event.rate,event.level)
}
assert.equal(cue.length,7)
console.log('Signals',cue.map(e=>e.kind),times)
const both=channels(4.4+6.85)
both.set(normal(piano,.75))
both.set(normal(tram,.60),piano.length)
ff(['-y','-f','f32le','-ar',String(hz),'-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','192k','-metadata','title=One Bell — Palm Court and Basin Bridge','-metadata','artist=Meridian • The Glass Quarter','One-Bell.mp3'],Buffer.from(both.buffer))
ff(['-y','-i','../meridian2/qa/guideLive/motive.wav','-c:a','libmp3lame','-b:a','224k','-metadata','title=The First Crossing — Sky organ','Sky-organ.mp3'])
save('data.json',JSON.stringify({game,start,times:times.map(t=>t+4.4)}))
