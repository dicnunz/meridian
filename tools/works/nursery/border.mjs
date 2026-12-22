// Project the branches themselves at player height. Every occupied
// circle is centred on a real stem or on a measured leaf point at
// shoulder height. The floor remains open beneath hanging growth.
import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {Casting,stride} from '../../../src/works/casting.js'
import {earthenware} from '../../../src/works/beds.js'
import {propagate} from '../../../src/works/propagate.js'
import {bloom} from '../../../src/works/arum.js'
const g=new Casting()
propagate(g);bloom(g)
const positions=[]
function point(x,y,z,branch){
 if(y<(branch?.191:1.243)||y>1.923||x>10.039)return
 for(const [a,b,r] of earthenware)if((a-x)**2+(b-z)**2<(r+.032)**2)return
 positions.push([Math.round(1e3*x),Math.round(1e3*z)])
}
let count=0
for(const part of g.finish()){
 const p=part.data
 for(const [,a] of part.foliage||[])count+=a.length/16
 for(let i=0;i<p.length;i+=stride)point(p[i],p[i+1],p[i+2],true)
}
const data=readFileSync('qa/works/tmp/flora/contacts.raw')
assert.equal(count,data.readUInt32LE(0))
const words=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
const start=4+12*(data.readUInt32LE(8)+data.readUInt32LE(12))+16*count
assert.equal(words.length-start,3*165*count*data.readUInt32LE(4))
for(let i=start;i<words.length;i+=3)point(words[i],words[i+1],words[i+2],false)
positions.sort(([a,z],[b,q])=>z-q||a-b)
const disks=[],r2=67**2
for(let p of positions){
 let [x,z]=p,skip=false
 for(let i=disks.length-1;i>=0;i--){
    const [a,b]=disks[i]
    if(b<z-67)break
    if((x-a)**2+(z-b)**2<r2){skip=true;break}
 }
 if(!skip)disks.push(p)
}
const buckets=Array.from({length:50},()=>[])
for(let [x,z] of disks){
 const i=Math.floor(z/1000+25)
 assert(i>=0&&i<buckets.length)
 buckets[i].push(x,z)
}
const out='// From tools/works/nursery/border.mjs. Millimetres, grouped by metre of aisle.\n'+
 'export const branchFootprints=[\n'+buckets.map(v=>' ['+v.join(',')+']').join(',\n')+'\n]\n'
console.log({samples:positions.length,disks:disks.length,bytes:out.length})
const file='src/works/borderline.js'
if(process.argv.includes('install'))writeFileSync(file,out)
else assert.equal(readFileSync(file,'utf8'),out)
