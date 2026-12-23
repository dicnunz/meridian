// Assembly checks on individual parts after applying the survey frame.
// Include contacts smaller than the size of a texture sample.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {benchWall,plug} from '../../src/works/benchWall.js'
import {Casting,stride} from '../../src/works/casting.js'
import {annex} from '../../src/works/walkways.js'
import {trouble} from '../../src/works/addresses.js'
import {kit} from '../../src/works/floorplan.js'
import {stockRoom} from '../../src/works/locker.js'
import {M} from '../../src/works/material.js'
const shell=new Casting()
benchWall(shell)
const wall=annex.west+.219
const spans=shell.finish()
const stats={vertices:0,triangles:0,paper:0,leaves:0,bulb:0,bottom:Infinity,socket:0}
const nearest={opening:Infinity,aisle:Infinity,glass:Infinity}
let tips=0,lip=0
for(let piece of spans){
 assert(!piece.options.noBake&&piece.options.sampling>0)
 const a=piece.data
 assert(!a.some(v=>!Number.isFinite(v)))
 for(let k=0;k<a.length;k+=stride){
   stats.vertices++
   const x=-a[k+2],z=a[k]-wall,y=a[k+1]
   assert(Math.abs(1-Math.hypot(a[k+3],a[k+4],a[k+5]))<.0001)
   assert(y>=-1e-9&&y<=3.84)
   nearest.aisle=Math.min(nearest.aisle,2.99-z)
   if(y<3.009)nearest.opening=Math.min(nearest.opening,x-1.1295,20.47-x)
   if(x>3.312&&x<6.81||x>8.857&&x<11.887)nearest.glass=Math.min(nearest.glass,z+.284)
   if(a[k+11]===M.letterpress.id){
      assert(a[k+6]>0&&a[k+6]<1&&a[k+7]>0&&a[k+7]<1)
      stats.paper++
   }
   if(a[k+11]===M.bract.id){
      assert(z>-.271&&x>3.315&&x<10.028)
      stats.leaves++
   }
   if(a[k+11]===M.globe.id){
      const r=Math.hypot(a[k]-trouble.x,a[k+2]-trouble.z)
      assert(r<trouble.r+.001&&Math.abs(y-trouble.y)<.11)
      stats.bulb++
      stats.bottom=Math.min(stats.bottom,y)
   }
   if(a[k+11]===M.rubber.id&&Math.hypot(x-plug[0],y-plug[1],z-plug[2])<.003){
      lip++
   }
 }
 const n=piece.data.length/stride
 for(let i of piece.indices)assert(i<n)
 stats.triangles+=piece.triangles
}
assert(nearest.aisle>1.38&&nearest.opening>.124&&nearest.glass>.001)
assert(stats.bottom>2.13&&stats.bulb>300)
assert(stats.paper===7*24&&stats.leaves>6100)
assert(lip>0)
const ink=readFileSync('assets/rigging.dat')
const words=new Uint16Array(ink.buffer,ink.byteOffset,ink.byteLength/2)
const pillar=kit.flatMap(([,room])=>room).filter(([name])=>name==='pillar')
assert.equal(pillar.length,1)
const {data}=stockRoom(words,[['drill',pillar]])[0]
const sites=new Set()
for(let i=0;i<data.length;i+=stride){
 const x=-data[i+2]-plug[0],z=data[i]-wall-plug[2],y=data[i+1]-plug[1]
 const r=Math.hypot(x,y)
 if(r>.049)continue
 if(z<-.006){
   assert(z>-.019&&r<.017)
   sites.add(y>0?'top':x>0?'right':'left')
   tips++
 }
 if(Math.abs(z)<.003)stats.socket++
}
assert.equal(sites.size,3)
assert(tips>60&&stats.socket>25)
console.log({stats,nearest,tips,lip})
