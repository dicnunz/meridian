import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {archive,rawPacket} from '../../encode.js'
import {meshBytes} from '../../../src/archive.js'
import {fieldKit} from '../../../src/valley/people/fieldKit.js'
import {loadCargo,unloadCargo} from '../../../src/cargo.js'
import {emitY} from '../../../src/valley/people/hands.js'

globalThis.wardrobeData=archive('wardrobe')
wardrobeData.push(rawPacket('thread.bin'),rawPacket('oilskin.bin'))
const raw=meshBytes(wardrobeData[4])
assert.deepEqual(Buffer.from(raw),readFileSync('assets/oilskin.bin'))
assert.throws(()=>fieldKit(raw.subarray(1)),/Stale/)
const model=fieldKit()
const {shipment,transfer,bytes}=loadCargo([[model,null,'fieldkit']])
const [[m,,key]]=unloadCargo(structuredClone(shipment,{transfer}))
assert.equal(key,'fieldkit')
const {position,normal,stitch,piece,shadeCode}=m.attributes
const count=position.count
assert.equal(raw.length,count+8)
assert(count<65536&&count>35000)
assert(m.index.array instanceof Uint16Array)
const parts=new Map()
let closest=0,shade=0,normalError=0
for(const a of Object.values(m.attributes)){
  assert.equal(a.count,count)
  assert(a.array.every(Number.isFinite))
}
for(let i=0;i<count;i++){
  const part=piece.getX(i)
  parts.set(part,1+(parts.get(part)||0))
  const n=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))
  normalError=Math.max(normalError,Math.abs(1-n))
  if(part===27)closest=Math.min(closest,position.getY(i))
  const dye=shadeCode.getW(i)*255
  assert(dye>=0&&dye<=20&&Math.abs(dye-Math.round(dye))<.0001)
  assert(stitch.getZ(i)>0)
  const v=raw[i+8]/63
  assert(v>=0&&v<=1)
  shade+=v
}
assert(normalError<.0001)
assert(Math.abs(closest-.001*emitY)<.00001)
assert.deepEqual([...parts.keys()].sort((a,b)=>a-b),[0,1,3,5,6,8,9,11,12,14,27])
for(let i=0;i<m.index.count;i+=3){
  const a=m.index.getX(i),b=m.index.getX(i+1),c=m.index.getX(i+2)
  assert(a<count&&b<count&&c<count&&a!==b&&b!==c&&c!==a)
  assert(piece.getX(a)===piece.getX(b)&&piece.getX(a)===piece.getX(c))
}
console.log({vertices:count,faces:m.index.count/3,bytes,normalError,
  exposure:shade/count,lens:closest,parts:Object.fromEntries(parts)})
