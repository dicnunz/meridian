import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import {fieldAt,fanPressure,pedestalPath,boilingPath} from '../../src/works/acoustics.js'
import {worksPoint} from '../../src/works/bounds.js'
import {rates,offset,ventY,ventX,ventSpeed} from '../../src/works/crank.js'
import {roomResponse} from '../../src/works/resonance.js'

const place=(u,v,w)=>{
 const [x,y,z]=worksPoint(u,v,w)
 return {x,y,z}
}
const hall=fieldAt(place(3.97,1.72,-10.84),0)
const door=fieldAt(place(4.73,1.72,25.46),0)
const brick=fieldAt(place(-6,1.72,25.46),0)
const office=fieldAt(place(-15.665,1.72,20.94),0)
const high=fieldAt(place(-14.05,6.012,-14.8),0)
assert(hall.hall>.99&&office.office>.97&&high.office===0)
assert(door.openness>brick.openness+.4&&office.openness<.31)

let near=fieldAt(place(-13.391,1.391,23.518),.1)
const front=pedestalPath(near,1.086)
assert(front.gain>pedestalPath(office,1.089).gain*2)
assert(front.gain>pedestalPath(hall,1.089).gain*250)
assert(front.gain>pedestalPath(near,1.089,true).gain*4)
assert(Math.abs(front.pan+pedestalPath(fieldAt(place(-13.391,1.391,23.518),Math.PI+.1),1.086).pan)<.00001)
let top=0,bottom=Infinity,cycles=0,last=0
for(let k=0;k<=6000;k++){
 const p=pedestalPath(near,k*.005)
 assert(p.amplitude>.6&&p.amplitude<1.294)
 assert(Math.abs(p.pan)<.865&&p.cut>200&&p.cut<9800)
 top=Math.max(top,p.cut)
 bottom=Math.min(bottom,p.cut)
 const u=(p.amplitude-.791-.332*((p.cut-5921)/3747))
 if(u>0&&last<=0)cycles++
 last=u
}
assert(top-bottom>2400)
assert(Math.abs(cycles-30*4*14.679/(2*Math.PI))<2)
console.log('Portable fan',cycles,'blade passages, cutoffs',bottom,top)

const nearPot=fieldAt(place(-15.911,1.33,19.305),0)
const on=boilingPath(nearPot,4),off=boilingPath(nearPot,38)
assert(on.gain>.065&&on.amplitude>.99&&off.amplitude<.05&&on.cut>off.cut*2)
assert(on.pan<-.69&&boilingPath(hall,3).gain===0&&boilingPath(high,4).gain===0)
assert(on.gain>boilingPath(nearPot,4,true).gain*5)
console.log('Tea service',on.gain,off.amplitude,on.cut)
assert.equal(hall.sources.length,3)
assert(hall.sources.every(s=>s.id!==2))
for(const q of [hall,door,brick,office,high])for(let m of q.sources)for(let s of [m.bearing,m.spill,m.relief]){
  assert(s.gain>=0&&s.gain<.44)
  assert(s.cut>70&&s.cut<17000)
  assert(Math.abs(s.pan)<.95)
}
for(let i=0;i<2;i++){
 const x=i?ventX:-ventX
 const dock=fieldAt(place(x,1.72,-28.2),0)
 const side=fieldAt(place(x*.77,ventY,-21.113),0)
 const cab=fieldAt(place(x,1.72,-28.2),0,true)
 assert(dock.fans[i].gain>dock.fans[1-i].gain*2)
 assert(cab.fans[i].gain<dock.fans[i].gain*.39)
 assert(side.fans[i].pan*x>0&&side.fans[i].gain>dock.fans[i].gain)
 for(let path of [side,dock,cab])assert(path.fans[i].cut>=72&&path.fans[i].cut<=4783)
 let events=0,last=0
 for(let t=0;t<30;t+=.005){
   const v=fanPressure(x,t)
   assert(v>.2&&v<.43)
   if(last<.319&&v>=.319)events++
   last=v
 }
 assert(Math.abs(events-30*5*Math.abs(ventSpeed[i])/(2*Math.PI))<2.4)
}
for(let rate of [24000,44100,48000,96000]){
 const ir=[0,1].map(ch=>roomResponse(rate,ch))
 const power=ir.map(a=>Math.sqrt(a.reduce((x,s)=>x+s*s,0)))
 assert(power.every(a=>a>.4&&a<.77))
 assert(Math.abs(power[0]-power[1])<.09)
 assert(ir.every(v=>v.slice(0,Math.floor(rate*.009)).every(x=>!x)))
}
const pack={bundle:true,write:false,minify:true,target:'es2020'}
const workshop=await build({...pack,entryPoints:['src/workshop.js']})
const js=await build({...pack,
 banner:{js:'const WORKSHOP_SOURCE='+JSON.stringify(workshop.outputFiles[0].text)+';'},
 stdin:{resolveDir:process.cwd(),contents:`
   import {shoreline} from './src/works/bounds.js'
   import {acoustics} from './src/works/acoustics.js'
   import {shoeSound} from './src/shoeSound.js'
   import {snapshots} from './src/works/resonance.js'
   window.demo=async({rate=44100,worker=true,dump=false}={})=>{
     const ctx=new OfflineAudioContext(2,rate*26,rate)
     const master=ctx.createGain(),shoes=ctx.createGain()
     master.gain.value=.56
     master.connect(ctx.destination);shoes.connect(master)
     const boots=shoeSound(ctx,shoes)
     const start=performance.now()
     const render=await acoustics(ctx,master,shoes,worker?null:snapshots(rate))
     const ready=performance.now()
     const position=(x,y,z)=>({x:x+shoreline.x,y:y+shoreline.y,z:z+shoreline.z})
     const eye=position(4.42,1.72,-11.072)
     let count
     for(let n=0;n<=25*40;n++){
       const t=n/40,yaw=t<4?0:t<8?Math.PI:t<12?.953:0
       const ear=t<8?eye:t<12?position(-15.665,1.72,20.94):t<15?position(4.73,1.72,25.46):
        t<20?position(-9.331,5.94,13.5-(t-15)*1.811):position(4.1,1.72,69.8)
       count=render(t,t,ear,yaw)
       if(t>=15&&t<19.9&&n%15===0)
         boots(t,{groundType:n>705?'steel':'tile',side:n%30?1:-1,speed:1.811,impulse:.621},true)
     }
     const stop=performance.now()
     const out=await ctx.startRendering(),samples=[out.getChannelData(0),out.getChannelData(1)]
     const parts=samples.map(data=>{
       const a=[]
       for(let [i,j] of [[1,3.99],[5,7.99],[9,11.99],[13,14.99],[15,20],[23,26]]){
         let peak=0,power=0,diff=0,n=0
         for(let t=Math.floor(i*rate);t<Math.floor(j*rate);t++){
           peak=Math.max(peak,Math.abs(data[t]))
           power+=data[t]*data[t]
           diff=Math.max(diff,Math.abs(data[t]-data[t-1]))
           n++
         }
         a.push({rms:Math.sqrt(power/n),peak,diff})
       }
       return a
     })
     const finish=performance.now()
     if(dump){
       let bytes=new Uint8Array(samples[0].length*4),view=new DataView(bytes.buffer)
       for(let j=0;j<samples[0].length;j++)for(let c=0;c<2;c++)view.setInt16(j*4+c*2,Math.round(32767*samples[c][j]),true)
       const b64=[]
       for(let i=0;i<bytes.length;i+=24576)b64.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))))
       globalThis.record=b64.join('')
     }
     const sought=render(26,69,eye,0)
     render(27,2,eye,0)
     render(28,3,position(507,0,509),0)
     const reset=render(29,4,eye,0)
     return {parts,count,sought,reset,timing:[ready-start,stop-ready,finish-stop]}
   }
 `}})
const browser=await chromium.launch(launchOptions())
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push('web '+e))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addScriptTag({content:js.outputFiles[0].text})
 const workers=[]
 page.on('worker',w=>workers.push(w.url()))
 for(let [rate,worker] of [[44100,true],[32000,false],[48000,true]]){
  const dump=worker&&process.argv[2]&&rate===44100
  const result=await page.evaluate(o=>window.demo(o),{rate,worker,dump})
  const {parts,count,sought,reset,timing}=result
  const [a,b]=parts
  if(dump)fs.writeFileSync(process.argv[2],Buffer.from(await page.evaluate(()=>record),'base64'))
  const db=r=>Math.round(200*Math.log10(Math.max(1e-9,r)))/10
  console.log({rate,worker,timing:timing.map(Math.round),count,db:parts.map(c=>c.map(q=>db(q.rms))),steps:[a[4].peak,b[4].peak],peak:Math.max(...parts.flat().map(q=>q.peak))})
  assert(a[0].rms>b[0].rms*1.46&&b[1].rms>a[1].rms*1.46)
  assert(a[0].rms>3*a[2].rms&&b[1].rms>3*b[2].rms)
  assert(a[3].rms>a[2].rms||b[3].rms>b[2].rms)
  assert(a[4].peak>.07&&a[4].peak<.97)
  assert(parts.every(ch=>ch.every(v=>v.peak<.93&&v.diff<.34)&&ch.at(-1).peak<.000004))
  for(let [j,rate] of rates.entries()){
   const strokes=t=>Math.floor((rate*t+offset[j])*2/Math.PI)
   // The final five seconds are out of earshot.
   assert.equal(count[j],strokes(19.975)-strokes(0))
  }
  assert.deepEqual(sought,count)
  assert.deepEqual(reset,[0,0,0,0])
 }
 assert.equal(workers.length,2)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
