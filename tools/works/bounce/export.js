import {stockRoom} from '../../../src/works/locker.js'
import {construct} from '../../../src/works/design.js'
import {stride} from '../../../src/works/casting.js'
import {surfaces,M} from '../../../src/works/material.js'
import {electric,lampGas} from '../../../src/works/addresses.js'
import {atlasSize,defaultDensity,parcelLight,cuts} from '../../../src/works/charts.js'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [base='qa/works/lux',density=defaultDensity,size=atlasSize]=process.argv.slice(2)
fs.mkdirSync(base,{recursive:true})
const stock=fs.readFileSync('assets/rigging.dat')
const parts=construct().concat(stockRoom(new Uint16Array(stock.buffer,stock.byteOffset,stock.byteLength/2)))
const metadata=parcelLight(parts,+size,+density)
console.log(metadata)
const data=new Float32Array(8+(metadata.faces+metadata.vertices)*36+electric.length*13+2+metadata.facets*3)
let f=0
const put=(...a)=>{data.set(a,f);f+=a.length}
put(7925,metadata.faces+metadata.vertices,metadata.size,metadata.rows,electric.length,metadata.density,metadata.area,3)
const check=new Uint8Array(metadata.size*metadata.rows)
let used=0,seams=0
for(const g of parts){
 if(!g.regions)continue
 let a=g.data
 const grids=cuts(g).map(c=>({...c,id:++seams}))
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
   const shine=code===M.chart.id?.306:code===M.faience.id?.354:code===M.letterpress.id?.504:1-info.metal*.714
   const emit=code===M.globe.id||code===M.lamp.id?1:0
   const grid=grids.length?grids.find(c=>i>=c.at&&i<c.at+c.nx*c.ny):null
   if(grid)assert(w===1&&h===1&&[M.canvas.id,M.drill.id,M.twill.id].includes(code))
   // A small round inlay is cut into triangles around its centre.
   // Mark that seam in the reserved field of the transport surface.
   const disc=code===M.chart.id&&[0,1,2].every(k=>a[q+k]===a[q+3*stride+k])&&
      Math.hypot(...[0,1,2].map(k=>a[q+k]-a[q+stride+k]))<.026
   put(x,y,w,h,r,a[q+8]**2*shine,a[q+9]**2*shine,a[q+10]**2*shine,emit,code,grid?.id||0,grid?.loop?grid.ny:disc?1:0)
 }
}
for(const g of parts){
 if(!g.options.custody)continue
 for(let i=0;i<g.count;i++){
    const a=g.data,s=i*stride
    const x=Math.floor(a[s+12]*metadata.size),y=Math.floor(a[s+13]*metadata.size)
    const t=y*metadata.size+x
    assert(t<check.length&&!check[t],'invalid vertex receiver')
    check[t]=1
    used++
    for(let j=0;j<4;j++)put(a[s],a[s+1],a[s+2],a[s+3],a[s+4],a[s+5])
    // A diffuse reflection estimate for the metal, timber and rubber
    // in the shop. The viewer evaluates the detailed physical maps.
    put(x,y,1,1,0,.166*a[s+8],.147*a[s+9],.124*a[s+10],0,120+a[s+11],0,0)
 }
}
assert.equal(used,metadata.area)
for(const p of electric)put(p.x,p.y,p.z,p.r,p.p,p.focus,...lampGas[p.kelvin],0,...(p.axis||[0,0,0]))
put(metadata.faces,metadata.facets)
for(const g of parts)if(g.options.custody){
 for(let i=0;i<g.options.levels[0];i++)put(metadata.faces+g.first+g.indices[i])
}
assert.equal(data.length,f)
assert(!data.some(x=>!Number.isFinite(x)))
const out=Buffer.from(data.buffer)
metadata.hash=createHash('sha256').update(out).digest('hex')
fs.writeFileSync(base+'/forms.bin',out)
fs.writeFileSync(base+'/sheet.json',JSON.stringify(metadata))
console.log('packed',(100*metadata.area/check.length).toFixed(2)+'%',metadata.hash.slice(0,20))
