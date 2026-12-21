import {construct} from '../../../src/works/design.js'
import {stride} from '../../../src/works/casting.js'
import {surfaces,M} from '../../../src/works/material.js'
import {electric,lampGas} from '../../../src/works/addresses.js'
import {atlasSize,defaultDensity,parcelLight} from '../../../src/works/charts.js'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [base='qa/works/lux',density=defaultDensity,size=atlasSize]=process.argv.slice(2)
fs.mkdirSync(base,{recursive:true})
const parts=construct()
const metadata=parcelLight(parts,+size,+density)
console.log(metadata)
const data=new Float32Array(8+metadata.faces*36+electric.length*10)
let f=0
const put=(...a)=>{data.set(a,f);f+=a.length}
put(7925,metadata.faces,metadata.size,metadata.rows,electric.length,metadata.density,metadata.area,1)
const check=new Uint8Array(metadata.size*metadata.rows)
let used=0
for(const g of parts){
 if(!g.regions)continue
 let a=g.data
 for(let i=0;i<g.count;i++){
   const q=i*4*stride,code=Math.round(a[q+11]),info=surfaces[code]
   const [x,y,w,h,r]=g.regions.subarray(i*5,i*5+5)
   for(let j=0;j<h;j++)for(let k=0;k<w;k++){
     const t=metadata.size*(y+(r?k:j))+x+(r?j:k)
     assert(t<check.length&&!check[t],'reused or invalid lightmap sample '+t)
     check[t]=1
     used++
   }
   for(let j=0;j<4;j++){
      const s=q+j*stride
      put(a[s],a[s+1],a[s+2],a[s+3],a[s+4],a[s+5])
   }
   const shine=code===M.chart.id?.306:1-info.metal*.714
   const emit=code===M.globe.id||code===M.lamp.id?1:0
   put(x,y,w,h,r,a[q+8]**2*shine,a[q+9]**2*shine,a[q+10]**2*shine,emit,code,0,0)
 }
}
assert.equal(used,metadata.area)
for(const p of electric)put(p.x,p.y,p.z,p.r,p.p,p.focus,...lampGas[p.kelvin],0)
assert.equal(data.length,f)
assert(!data.some(x=>!Number.isFinite(x)))
const out=Buffer.from(data.buffer)
metadata.hash=createHash('sha256').update(out).digest('hex')
fs.writeFileSync(base+'/forms.bin',out)
fs.writeFileSync(base+'/sheet.json',JSON.stringify(metadata))
console.log('packed',(100*metadata.area/check.length).toFixed(2)+'%',metadata.hash.slice(0,20))
