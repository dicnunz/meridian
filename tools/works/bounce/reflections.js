// Check the guard bands in the original light field before installation.
// This also registers each measured position with the active shader.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {enamelField} from '../../../src/works/enamelField.js'
const root=process.argv[2]
const get=(k)=>read(join(root,k))
const rows=get('probes.log').toString().trim().split('\n').filter(k=>/^p\d/.test(k))
assert.equal(rows.length,64)
const coords=Array.from(enamelField.split('const vec2 anchor')[1].split(';')[0]
  .matchAll(/vec2\((-?[.\d]+),(-?[.\d]+)\)/g),m=>m.slice(1).map(Number))
assert.equal(coords.length,8)
const score=Array(64).fill(0)
for(const line of rows){
   const [n,x,y,z,,d]=line.trim().split(/\s+/)
   const k=Number(n.slice(1))
   assert(+d>.59,line+' position obstructed')
   assert.deepEqual(coords[k>>3],[+x,+y])
   assert(Math.abs((k%8-3.5)*6.15-Number(z))<.0001)
   score[k]=Number(d)
}
assert(score.every(Boolean))
const file=join(root,'angular.webp')
const buf=get('angular.rgb')
const dims=execFileSync('identify',['-format','%wx%h',file]).toString()
assert.equal(dims,'1536x3072')
const image=execFileSync('ffmpeg',['-v','error','-i',file,'-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:1.7e7})
assert(image.length===buf.length&&image.length===1536*3072*3)
let delta=0,tested=0,mse=0,raw=0
const range=[]
for(let k=0;k<128;k++){
   const edge=(k%8+(k>>3)*1536)*192
   let sum=0,low=255,high=0
   for(let y=0;y<192;y++)for(let x=0;x<192;x++){
      let j=3*(edge+x+y*1536)
      let a=x,b=y
      if(a<16||a>=176){a=a<16?31-a:351-a;b=191-b}
      if(b<16||b>=176){b=b<16?31-b:351-b;a=191-a}
      const v=(buf[j]+2*buf[j+1]+buf[j+2])/4
      sum+=v;low=Math.min(low,v);high=Math.max(high,v)
      for(let i=0;i<3;i++){
         mse+=(image[j+i]-buf[j+i])**2
         if(a!==x||b!==y){
            let l=3*(edge+a+b*1536)
            raw+=Math.abs(buf[j+i]-buf[l+i])
            delta+=Math.abs(image[j+i]-image[l+i])
            tested++
         }
      }
   }
   assert(high-low>=30,'blank directional page '+k)
   range.push(sum/(192*192))
}
const result={stations:score.length,minimum:Math.min(...score),rms:Math.sqrt(mse/image.length),
  samples:tested,rawMAE:raw/tested,encodedMAE:delta/tested,
  darkest:Math.min(...range),lightest:Math.max(...range)}
console.log(result)
assert(result.rms<8.5&&result.encodedMAE<3.81&&result.rawMAE<.035)
const frameHash=createHash('sha256').update(get('angular.webp')).digest('hex')
const input=JSON.parse(get('sheet.json')).hash
write(join(root,'reflect.json'),JSON.stringify({hash:frameHash,source:input,...result},null,2))
