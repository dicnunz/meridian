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
  import {soundStorm} from './src/thunder.js'
  import {rng} from './src/land.js'
  window.playStorm=async(distance,pan,inside=false)=>{
    const rate=32000,n=rate*19
    const ctx=new OfflineAudioContext(2,n,rate)
    const master=ctx.createGain()
    master.gain.value=.56
    master.connect(ctx.destination)
    const noise=ctx.createBuffer(2,rate*6,rate),random=rng(912)
    for(let c=0;c<2;c++){
      const buffer=noise.getChannelData(c)
      for(let k=0;k<buffer.length;k++)buffer[k]=2*random()-1
    }
    const p={now:0},source={strength:.96,seed:61841},delay=distance/343
    let triggers=0
    const thunder=soundStorm(ctx,master,noise)
    for(let k=0;k<19*30;k++){
      const t=k/30
      p.now=t
      p.thunder={source,age:t-.2333,distance,pan,delay}
      if(thunder(p,t,true,inside))triggers++
    }
    const out=await ctx.startRendering()
    let peak=0,first=20,last=0,tail=0
    const rms=[]
    for(let c=0;c<2;c++){
      const buffer=out.getChannelData(c)
      let energy=0
      for(let j=0;j<n;j++){
        const v=Math.abs(buffer[j])
        energy+=v*v
        peak=Math.max(peak,v)
        if(v>.000128){first=Math.min(first,j/rate);last=Math.max(last,j/rate)}
        if(j>n-rate*.5)tail=Math.max(tail,v)
      }
      rms.push(Math.sqrt(energy/(rate*6)))
    }
    return {distance,pan,delay,peak,first,last,tail,triggers,inside,rms}
  }
`,
  },
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: source.outputFiles[0].text })
  const list = []
  for (const args of [
    [746, -0.79],
    [1430, 0.68],
    [1430, 0.68, true],
    [3015, 0],
  ]) {
    const v = await page.evaluate((args) => playStorm(...args), args)
    list.push(v)
    console.log(JSON.stringify(v))
    assert(v.first > v.delay + 0.231 && v.first < v.delay + 0.292)
    assert(v.peak > 0.021 && v.peak < 0.51)
    assert(v.last > v.first + 3.1)
    assert.equal(v.tail, 0)
    assert.equal(v.triggers, 1)
    if (v.pan < -0.3) assert(v.rms[0] > v.rms[1])
    if (v.pan > 0.3) assert(v.rms[0] < v.rms[1])
  }
  assert(list[1].peak > list[2].peak * 1.96)
  assert(list[0].peak > list[1].peak)
  assert(list[1].peak > list[3].peak)
} finally {
  await browser.close()
}
