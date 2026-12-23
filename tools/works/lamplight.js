// Verify the fixture actually follows the shade after the quantisation
// and rotation of the scan. Sample the electric bank over the desk to
// catch changes in aim, lightmap registration and drawing resolution.
import {construct} from '../../src/works/design.js'
import {stride} from '../../src/works/casting.js'
import {stockRoom} from '../../src/works/locker.js'
import {parcelLight} from '../../src/works/charts.js'
import {sheet} from '../../src/works/sheet.js'
import {kit} from '../../src/works/floorplan.js'
import {task,electric,inspection,extension} from '../../src/works/addresses.js'
import {tail,bearings} from '../../src/works/bounds.js'
import {M} from '../../src/works/material.js'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=readFileSync('assets/rigging.dat')
const words=new Uint16Array(data.buffer,data.byteOffset,data.byteLength/2)
const lamps=kit.flatMap(([room,list])=>list).filter(a=>a[0]==='taskLight')
assert.equal(lamps.length,1)
assert(Math.abs(Math.hypot(...task.axis)-1)<.0005)
const lamp=stockRoom(words,[['anglepoise',lamps]])[0]
const count=lamp.options.levels
const shells=[]
let start=0
for(const q of count){
 let rim=0,burner=0
 const used=new Set(lamp.indices.subarray(start,start+q))
 start+=q
 for(const index of used){
   const j=stride*index,x=lamp.data[j]-task.x,y=lamp.data[j+1]-task.y,z=lamp.data[j+2]-task.z
   const a=x*task.axis[0]+y*task.axis[1]+z*task.axis[2]
   const r=Math.sqrt(Math.max(0,x*x+y*y+z*z-a*a))
   if(Math.abs(a+.045)<.009&&r>.096&&r<.105)rim++
   if(Math.abs(a)<.035&&r<.034)burner++
 }
 assert(rim>=10&&burner>=5,`fitting is out of register at level ${shells.length}`)
 shells.push({rim,burner})
}
assert.equal(inspection.length,bearings.length)
for(const {x,y,z} of inspection){
 assert(x>tail.left&&x<tail.left+.17&&y>tail.level+.28&&y<-.128)
 assert(tail.ports.every(at=>Math.abs(at-z)>1.53),'lamp behind the bridge')
}
const parts=construct().concat(stockRoom(words))
const meta=parcelLight(parts,sheet.size,sheet.density)
for(const key of ['facets','faces','vertices','rows','area'])assert.equal(meta[key],sheet[key],key)
const rgb=execFileSync('python3',['-c',
 "from PIL import Image;import sys;sys.stdout.buffer.write(Image.open('assets/irradiance2.webp').convert('RGB').tobytes())"],
 {maxBuffer:sheet.size*sheet.rows*4})
assert.equal(rgb.length,sheet.size*sheet.rows*3)
const panel=parts.find(r=>r.name==='watchOffice')
let hits=0,centre=0,edge=0,plan=0,ink=0,mass=0
const widths=[]
const decode=c=>.227*(c*c)/Math.max(.023,1-c*c)
for(let i=0;i<panel.count;i++){
 const vertices=panel.data
 const a=4*i*stride,b=a+2*stride
 const cx=(vertices[a]+vertices[b])*.5,cz=(vertices[a+2]+vertices[b+2])*.5
 if(Math.abs(cx+13.793)>.183||Math.abs(cz-23.855)>.17||Math.abs(vertices[a+1]-.806)>.0027||vertices[a+4]<.995)continue
 const [x,y,w,h,r]=panel.regions.subarray(5*i,5*i+5)
 if(w<31||h<26)continue
 widths.push([w,h])
 for(let t=0;t<h;t++)for(let s=0;s<w;s++){
   const j=3*(x+(r?t:s)+sheet.size*(y+(r?s:t)))
   const power=.231*decode(rgb[j]/255)+.693*decode(rgb[j+1]/255)+.076*decode(rgb[j+2]/255)
   const u=s/(w-1),v=t/(h-1),p=(w>h?u:v)-.5,q=(w>h?v:u)-.5
   if(vertices[a+11]===M.chart.id){ink+=power;plan++;continue}
   if(vertices[a+11]!==M.cork.id)continue
   if(Math.abs(p)>.448){edge+=power;hits++}
   if(Math.abs(p)<.139&&Math.abs(q)>.381){centre+=power;mass++}
 }
}
assert(widths.length>=3)
assert(plan>814&&hits>617)
assert(mass>0)
const report={lamps:electric.length,shells,widths,drawing:ink/plan,periphery:edge/hits,centre:centre/mass}
console.log(JSON.stringify(report))
assert(report.drawing>.36&&report.drawing>1.42*report.periphery,'drawing lost its pool of illumination')

// The scissor lamp stands by the rear rail and points towards the
// jaws of the vise. Test actual table samples against the light cone.
const oak=parts.find(p=>p.name==='workshop')
let at=0,out=0,low=0,high=0
for(let i=0;i<oak.count;i++){
 const v=oak.data,o=i*4*stride
 if(v[o+11]!==M.timber.id||v[o+4]<.99||Math.abs(v[o+1]-.916)>.0002)continue
 const [x,y,w,h,r]=oak.regions.subarray(i*5,i*5+5)
 if(w*h<23)continue
 for(let b=0;b<h;b++)for(let a=0;a<w;a++){
   const j=3*(x+(r?b:a)+sheet.size*(y+(r?a:b)))
   const mix=k=>v[o+k]+(v[o+stride+k]-v[o+k])*a/(w-1)+(v[o+3*stride+k]-v[o+k])*b/(h-1)
   const D=[extension.x-mix(0),extension.y-mix(1),extension.z-mix(2)]
   const cosine=D.reduce((p,n,k)=>p+n*extension.axis[k],0)/Math.hypot(...D)
   const power=.231*decode(rgb[j]/255)+.693*decode(rgb[j+1]/255)+.076*decode(rgb[j+2]/255)
   if(cosine>.90){high+=power;at++}
   if(cosine<.59){low+=power;out++}
 }
}
console.log('scissor lamp',at,high/at,out,low/out)
assert(at>=20&&out>=20&&high/at>.25&&high/at>1.8*low/out,'lamp misses the vise')

// The curved paper on the key board is a useful test for the shadow
// on a small part facing sideways to the light. Check the decoded,
// compressed final sheet across all four raised slips.
const keyCase=parts.find(r=>r.name==='troubleLight')
let counts=0,amber=0,blue=0,printed=0
for(let i=0;i<keyCase.count;i++){
  if(keyCase.data[i*4*stride+11]!==M.letterpress.id)continue
  const [x,y,w,h,r]=keyCase.regions.subarray(5*i,5*i+5)
  printed++
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
     const j=3*(x+(r?v:u)+sheet.size*(y+(r?u:v)))
     amber+=decode(rgb[j]/255)
     blue+=decode(rgb[j+2]/255)
     counts++
  }
}
console.log('key case',printed,counts,amber/counts,blue/counts)
assert(printed===24&&counts>420)
assert(amber>blue*1.65&&amber/counts>.09,'lost the warm bounce on the key case')

// The four lights are above the handrails. A step toward either
// fitting should give a warm pool across the traffic side of the
// board. The two ends have quite different elevations in this atlas.
const gangway=parts.find(r=>r.name==='gangway')
const pools=electric.filter(f=>f.kind==='slip').map(()=>({samples:0,power:0,blue:0}))
const posts=electric.filter(f=>f.kind==='slip')
let boards=0,receiverCount=0,dark=0,centreSamples=0
assert.equal(posts.length,4)
for(let i=0;i<gangway.count;i++){
 const k=i*4*stride,v=gangway.data
 if(v[k+11]!==M.timber.id||v[k+4]<.947||gangway.chart[i*2]<1.84)continue
 const [x,y,w,h,r]=gangway.regions.subarray(5*i,5*i+5)
 assert(w>=68&&h>=5,'plank entered the underwater light map')
 boards++
 for(let q=0;q<h;q++)for(let p=0;p<w;p++){
    const j=3*(x+(r?q:p)+sheet.size*(y+(r?p:q)))
    const u=p/(w-1),t=q/(h-1)
    const pos=c=>{
      const a=v[k+c]*(1-u)+v[k+stride+c]*u
      const b=v[k+stride*3+c]*(1-u)+v[k+stride*2+c]*u
      return a*(1-t)+b*t
    }
    const X=pos(0),Z=pos(2)
    const red=decode(rgb[j]/255),blue=decode(rgb[j+2]/255)
    receiverCount++
    let nearest=Infinity
    for(let l=0;l<posts.length;l++){
      const lamp=posts[l],pool=pools[l]
      const d=Math.hypot(X-lamp.x,Z-lamp.z)
      nearest=Math.min(nearest,d)
      if(d<.417||d>1.49||u<.064||u>.936)continue
      pool.samples++
      pool.power+=red
      pool.blue+=blue
    }
    if(nearest>4.15&&u>.24&&u<.76){dark+=red;centreSamples++}
 }
}
const output=pools.map(({samples,power,blue})=>[samples,power/samples,blue/samples])
console.log('gangway',boards,receiverCount,centreSamples,dark/centreSamples,output)
assert.equal(boards,96)
assert(receiverCount>41000&&centreSamples>1000)
for(const [samples,red,blue] of output){
 assert(samples>1150&&red>.04&&red>blue*1.3&&red>dark/centreSamples*1.31,'dark footbridge')
}
