// Sample the game's spatial Web Audio scene at the recorded ear positions.
// All clocks below are explicit. The picture may take hours to acquire on a
// software renderer, so the wall clock of the capturing tab cannot be used.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import {readFileSync,writeFileSync,mkdirSync,openSync,closeSync,writeSync} from 'node:fs'
import {createHash} from 'node:crypto'
const name=process.argv[2]||'master',roll=process.argv[3]||name+'Mix',sampleRate=Number(process.argv[4]||48000)
assert(/^[\w-]+$/.test(name)&&/^[\w-]+$/.test(roll))
assert([44100,48000].includes(sampleRate))
const path='qa/works/tmp/'+name+'/'
const out='qa/works/tmp/'+roll+'/'
mkdirSync(out,{recursive:true})
const walkFile=readFileSync(path+'walk.json')
const {stride,contacts,summary}=JSON.parse(walkFile)
const {plan,rate}=JSON.parse(readFileSync(path+'take.json'))
const {outputFiles}=await build({bundle:true,write:false,entryPoints:['tools/valley/pickup.js'],format:'iife'})
const browser=await chromium.launch(launchOptions(['--disable-gpu']))
const block=sampleRate
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.type(),m.text()))
  page.on('pageerror',e=>console.error(e))
  await page.addScriptTag({content:outputFiles[0].text})
  const sheet=await page.evaluate(v=>window.takeSound(v),{sampleRate,plan,rate,stride,contacts,summary})
  const {channels,pairs,length}=sheet
  assert.equal(channels,2*pairs.length)
  assert.equal(length,Math.round(sampleRate*plan.seconds))
  const file=out+'pickup.f32',fd=openSync(file,'w')
  const hash=createHash('sha256')
  try{
    for(let start=0;start<length;start+=block){
       const count=Math.min(length-start,block)
       const s=await page.evaluate(({start,count})=>window.printSound(start,count),{start,count})
       const data=Buffer.from(s,'base64')
       assert.equal(data.byteLength,count*channels*4)
       hash.update(data)
       let n=0
       while(n<data.length)n+=writeSync(fd,data,n,data.length-n)
    }
  }finally{closeSync(fd)}
  const receipt={...sheet,name,sampleRate,layout:'interleaved f32le',sha:hash.digest('hex'),
    walk:createHash('sha256').update(walkFile).digest('hex'),
    script:createHash('sha256').update(outputFiles[0].contents).digest('hex')}
  writeFileSync(out+'pickup.json',JSON.stringify(receipt,null,1))
  console.log({file,rate:sampleRate,length,pairs,drive:sheet.drive,contacts:sheet.contacts,actions:sheet.actions,sha:receipt.sha})
}finally{await browser.close()}
