import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const source = await build({
  bundle: true,
  write: false,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
  import {airMotor} from './src/airSound.js'
  import {boardFloat,flyFloat,airView,trimFlight} from './src/flying.js'
  import {ports} from './src/airroute.js'
  const totalTime=287.13
  window.testRide=async()=>{
    const freq=32000
    const ctx=new OfflineAudioContext(2,Math.ceil((totalTime+3)*freq),freq)
    const master=ctx.createGain()
    master.gain.value=.56
    master.connect(ctx.destination)
    const bursts=ctx.createBuffer(2,freq*6,freq)
    let seed=4219
    for(let i=0;i<2;i++){
      const ch=bursts.getChannelData(i)
      for(let j=0;j<ch.length;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        ch[j]=seed/2147483648-1
      }
    }
    function noise(f,q,type,dest){
      const n=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain()
      n.buffer=bursts;n.loop=true
      b.frequency.value=f;b.type=type;b.Q.value=q
      n.connect(b);b.connect(g);g.gain.value=0;g.connect(dest);n.start()
      return {n,b,g}
    }
    let notes=0
    function tone(f,v,type,dest){
      const o=ctx.createOscillator(),g=ctx.createGain()
      o.type=type;o.frequency.value=f;g.gain.value=v
      o.connect(g);g.connect(dest);o.start();notes++
      return {o,g}
    }
    const motor=airMotor(ctx,master,tone,noise)
    const p={yaw:0,dist:0,now:0}
    boardFloat(p,ports[0])
    trimFlight(p)
    for(let j=0;j<Math.floor(totalTime*24);j++){
      const age=j/24
      p.now=age
      if(j%583===0)airView(p)
      flyFloat(p,1/24,0,0,0,false)
      p.yaw=p.heading+Math.cos(age*.361)
      motor(p,age)
    }
    p.plane=null
    motor(p,totalTime)
    const out=await ctx.startRendering()
    const channels=[]
    for(let n=0;n<2;n++){
      let peak=0,sum=0,dry=0,silent=0,tails=0
      const ch=out.getChannelData(n)
      for(let i=0;i<ch.length;i++){
        const v=Math.abs(ch[i])
        peak=Math.max(peak,v)
        sum+=v*v
        if(i>5*freq&&i<(totalTime-3)*freq){
          silent=v<.0001?silent+1:0
          dry=Math.max(dry,silent)
        }
        if(i>ch.length-.38*freq)tails=Math.max(tails,v)
      }
      channels.push({peak,rms:Math.sqrt(sum/ch.length),dry,duration:ch.length/freq,tails})
    }
    return {notes,channels}
  }
`,
  },
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: source.outputFiles[0].text })
  const report = await page.evaluate(() => testRide())
  console.log(report)
  for (const c of report.channels) {
    assert(c.peak > 0.043 && c.peak < 0.79)
    assert(c.rms > 0.005 && c.rms < 0.1)
    assert(c.dry < 90)
    assert(c.tails < 0.0001)
  }
  assert.equal(report.notes, 7)
} finally {
  await browser.close()
}
