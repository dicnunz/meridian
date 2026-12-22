import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {stock} from '../../../src/works/stock.js'
import {kit,kitObstacle} from '../../../src/works/floorplan.js'
import {stockRoom} from '../../../src/works/locker.js'
import {sheet} from '../../../src/works/sheet.js'
import {library} from '../../../src/archive.js'
import {archive} from '../../encode.js'
import {parcelLight} from '../../../src/works/charts.js'
import {construct} from '../../../src/works/design.js'
import {stride} from '../../../src/works/casting.js'
import {initialMap} from '../../../src/texturePlan.js'
import {worksGeometry} from '../../../src/works/transfer.js'
import {chooseSet} from '../../../src/works/locker.js'
import {tools} from './list.js'

const packed=archive('rigging')
const body=library(packed)
assert.deepEqual(Buffer.from(body),readFileSync('assets/rigging.dat'))
for(let file of ['rigging.webp','rubbed.webp','salvage.webp','plates.webp','irradiance1.webp'])assert.equal(initialMap(file),false)
const raw=new Uint16Array(body.buffer)
const contents=stockRoom(raw)
const geometry=construct()
const sample=parcelLight([...geometry,...contents],sheet.size,sheet.density)
for(let id of ['faces','vertices','facets','area','rows'])assert.equal(sample[id],sheet[id],id)
let count=0,n=[0,0,0],visible=0,keys=new Set()
const credits=readFileSync('CREDITS.md','utf8')
for(let [key,info] of Object.entries(stock)){
 assert(credits.includes('https://polyhaven.com/a/'+tools[key][0]+')'))
 assert(info.tri[0]>=info.tri[1]&&info.tri[1]>=info.tri[2])
 assert(info.tri[2]>0)
 let a=info.word+info.count*7
 for(let [i,t] of info.tri.entries()){
  const sel=raw.subarray(a,a+t*3)
  assert(sel.length===3*t)
  for(let j=0;j<sel.length;j+=3){
    let [x,y,z]=sel.subarray(j,j+3)
    assert(x!==y&&x!==z&&y!==z&&Math.max(x,y,z)<info.count)
  }
  a+=t*3
  n[i]+=t
 }
}
for(let [j,part] of contents.entries()){
 const g=worksGeometry(part)
 for(let i=0;i<3;i++){
    chooseSet(g,i)
    assert(g.drawRange.count===part.options.levels[i]&&g.drawRange.start+g.drawRange.count<=g.index.count)
 }
 const a=part.data
 for(let i=0;i<a.length;i+=stride){
    const norm=Math.hypot(a[i+3],a[i+4],a[i+5])
    assert(Math.abs(norm-1.)<.00006)
    const addr=[a[i+12]*sheet.size,a[i+13]*sheet.size]
    assert(addr[0]>=.499&&addr[1]>=.499&&addr[0]<sheet.size&&addr[1]<sheet.rows)
    assert(addr.every(v=>Math.abs(v-Math.floor(v)-.5)<.001))
    const slot=Math.floor(addr[0])+Math.floor(addr[1])*sheet.size
    assert(!keys.has(slot),'light sample reused by separate vertices')
    keys.add(slot)
    count++
 }
 visible+=kit[j][1].length
}
assert.equal(keys.size,sheet.vertices)
for(let i=0;i<3;i++){
 const sha=createHash('sha256').update(readFileSync('assets/irradiance'+i+'.webp')).digest('hex')
 assert.equal(sha,sheet.banks[i])
}
for(let [x,z] of [[7.13,5.835],[8.605,6.716],[8.211,22.211]])assert(kitObstacle(x,1.61,z,.296))
for(let z=-24;z<24;z+=.119)assert(!kitObstacle(4.912,1.56,z,1.22))
console.log({fixtures:visible,banks:keys.size,libraryLOD:n,encoded:packed[0].length})
