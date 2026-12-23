// Every lateral seam ends at exactly the same cut on the adjacent panel.
// The low rig and the near rig share the same four corners and mast line.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {vessel,loft} from '../../src/valley/keel/rigging.js'
import {rigBoats,castHull,buildHull} from '../../src/valley/keel/yard.js'
import {loadCargo,unloadCargo} from '../../src/cargo.js'
import {courses} from '../../src/valley/keel/lanes.js'
import {passage,wind} from '../../src/valley/keel/course.js'
import {fleetNear} from '../../src/valley/keel/traffic.js'
import {C} from '../../src/land.js'

globalThis.headData=readFileSync('assets/heads.dat').toString('base64')
let vertices=0,triangles=0,parts=0,packed=0,narrowest=Infinity,largest=0,luff=0
const {min,max,hypot,abs,PI}=Math
function inspect(g,key){
  const {position:p,uv,tint,roundNormal:normal}=g.attributes
  const count=p.count,tri=g.index.count/3
  const raised=key%10<5,pattern=key%5
  const record=new Set(),colors=new Set()
  const hash=createHash('sha256')
  for(const a of [p,uv,tint,normal]){
    assert.equal(a.count,count)
    assert(a.array.every(Number.isFinite))
    hash.update(a.array)
  }
  assert(Number.isInteger(tri)&&tri>181&&tri<35e3)
  assert.equal(g.index.array.BYTES_PER_ELEMENT,2)
  assert(g.index.array.every(i=>i>=0&&i<count))
  const v=[0,0]
  for(let i=0;i<count;i++){
    const m=tint.getW(i),c=Math.round(m)
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const u=uv.getX(i),w=uv.getY(i)
    assert(abs(x)<3&&abs(z)<7.1&&y<17&&y>=-1)
    if(c===80||c===81){
      v[c-80]++
      assert(raised&&Math.round((m-c)/.075)===pattern)
      const [a,b,d]=loft(c===80,u,w)
      const err=hypot(a-x,b-y,d-z)
      luff=max(err,luff);assert(err<.00001)
      if(u===1||u===0)record.add(c+'-'+u)
      if(u===1){
        const width=loft(c===80,0,w)[2]-z
        narrowest=min(narrowest,width)
        largest=max(largest,width)
        assert(width>0&&width<5.5)
      }
    }
    if(c<0)colors.add(c)
  }
  assert(colors.has(-50))
  if(raised)assert(v[0]>21&&v[0]===v[1]&&record.size===4)
  else assert(colors.has(-11))
  vertices+=count;triangles+=tri;parts++
  return hash.update(g.index.array).digest('hex')
}
const used=new Set()
const start=performance.now()
let batch=0
for(const fleet of rigBoats()){
 const loading=loadCargo(fleet)
 const before=fleet.map(([a,b,k])=>[inspect(a,k),b&&inspect(b,k+5)])
 packed+=loading.bytes
 const restored=unloadCargo(structuredClone(loading.shipment,{transfer:loading.transfer}))
 for(let [j,[a,b,k]] of restored.entries()){
   assert.equal(inspect(a,k),before[j][0])
   castHull(a,k)
   assert.equal(buildHull(j+1,batch,true),a)
   used.add(k)
   if(b){
      assert.equal(inspect(b,k+5),before[j][1])
      castHull(b,k+5)
      assert.equal(buildHull(j+1,batch,false),b)
      used.add(k+5)
   }
 }
 batch++
}
assert.equal(used.size,27)
for(let i=0;i<5;i++){
 inspect(vessel(0,i),i)
 if(i>0)inspect(vessel(0,i,false),5+i)
}
let count=0,maxError=0,maxBoom=0,maxTilt=0
const here=passage(courses[0])
for(let i=0;i<=1800;i++){
  const t=i*here.period/1800
  const o=here.sample(t+here.period*courses[0][8])
  const camera=i%3===0?o.x-C:i%3===1?o.x:o.x+C
  let has=false
  fleetNear(camera,o.z,t,.001,q=>{
    assert(!has&&q.id===0)
    maxError=max(maxError,hypot(q.x-camera,q.z-o.z))
    const windward=q.dx*.96296+.26963*q.dz
    assert(abs(windward-wind(q.heading))<.0001)
    const run=q.dx*(-.26963)+q.dz*.96296
    maxBoom=max(maxBoom,abs(q.side*(.452+.394*run)))
    maxTilt=max(maxTilt,abs(q.heel))
    has=true
  })
  assert(has)
  count++
}
assert(maxBoom<.655&&maxTilt<.189)
console.log({batch,parts,vertices,triangles,packed,narrowest,largest,luff,
    maxError,count,maxBoom:maxBoom*180/PI,maxTilt:maxTilt*180/PI,ms:Math.round(performance.now()-start)})
