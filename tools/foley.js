import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { materials, soleSample, foleyRate } from '../src/shoeSound.js'
const observed = new Set()
let minimum = 1,
  silence = 0,
  maxPeak = 0
for (let key of materials) {
  for (let i = 0; i < 7; i++) {
    const data = soleSample(key, i)
    let sum = 0,
      peak = 0,
      slope = 0
    assert(data[0] === 0 && data.at(-1) === 0)
    for (let j = 0; j < data.length; j++) {
      assert(Number.isFinite(data[j]))
      peak = Math.max(peak, Math.abs(data[j]))
      sum += data[j] ** 2
      if (j) slope += (data[j] - data[j - 1]) ** 2
    }
    minimum = Math.min(minimum, Math.sqrt(sum / data.length))
    maxPeak = Math.max(maxPeak, peak)
    observed.add(slope)
    assert(sum / foleyRate > 0.0005 && peak < 0.66)
  }
}
assert.equal(observed.size, materials.length * 7)
console.log('source', { samples: observed.size, maxPeak, minimum })
const source = await build({
  bundle: true,
  write: false,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
  import {shoeSound,materials} from './src/shoeSound.js'
  window.footpath=async()=>{
    const rate=32000
    const count=materials.length*16
    const ctx=new OfflineAudioContext(2,rate*(Math.ceil(count*.252)+2),rate)
    const master=ctx.createGain()
    master.gain.value=.56
    master.connect(ctx.destination)
    const shoe=shoeSound(ctx,master)
    for(let j=0;j<count;j++){
      const impulse=.5+.5*(j%16)/15
      shoe(j*.252,{side:j%2?1:-1,speed:(impulse-.38)*12,groundType:materials[j>>4],impulse})
    }
    const out=await ctx.startRendering(),events=[]
    let peak=0,sum=0,tail=0,wrong=0
    const left=out.getChannelData(0),right=out.getChannelData(1)
    for(let j=0;j<count;j++){
      let l=0,r=0
      for(let k=0;k<rate*.143;k++){
        let i=k+Math.round(rate*j*.252)
        l+=left[i]**2
        r+=right[i]**2
      }
      if((j%2&&l>=r)||(!(j%2)&&r>=l))wrong++
      events.push(Math.sqrt((l+r)/(.286*rate)))
    }
    for(let ch of [left,right])for(let j=0;j<ch.length;j++){
      const x=ch[j]
      sum+=x*x
      peak=Math.max(peak,Math.abs(x))
      if(j>ch.length-rate*.5)tail=Math.max(tail,Math.abs(x))
    }
    return {count,peak,rms:Math.sqrt(sum/(2*left.length)),minimum:Math.min(...events),maximum:Math.max(...events),wrong,tail}
  }
`,
  },
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: source.outputFiles[0].text })
  const report = await page.evaluate(() => footpath())
  console.log(report)
  assert(report.peak < 0.42 && report.peak > 0.102)
  assert(report.minimum > 0.017 && report.maximum < 0.084)
  assert.equal(report.wrong, 0)
  assert.equal(report.tail, 0)
} finally {
  await browser.close()
}
