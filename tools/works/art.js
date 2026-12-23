import {rugFaces} from '../../src/works/tapestry.js'
import assert from 'node:assert/strict'
import {border} from '../../src/works/verges.js'
import {Casting} from '../../src/works/casting.js'
import {folio,labelUV,bedWidth,bedHeight} from '../../src/works/folio.js'
import {mural} from '../../src/works/artwork.js'
import {M} from '../../src/works/material.js'
import {construct} from '../../src/works/design.js'
import {stride} from '../../src/works/casting.js'
import {execFileSync} from 'node:child_process'
const dims=execFileSync('identify',['-format','%wx%h','assets/folio.webp']).toString()
assert.equal(dims,bedWidth+'x'+bedHeight)
const rectangles=Object.values(folio)
for(let [i,[x,y,w,h]] of rectangles.entries()){
 assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=bedWidth&&y+h<=bedHeight)
 for(let [a,b,c,d] of rectangles.slice(0,i))assert(x>=a+c||y>=b+d||x+w<=a||y+h<=b)
}
const used=new Map()
const grid=new Set()
let n=0
const inside=(x,y,u)=>x>=u[0]/bedWidth&&x<=(u[0]+u[2])/bedWidth&&1-y>=u[1]/bedHeight&&1-y<=(u[1]+u[3])/bedHeight
const outer=new Casting()
border(outer,()=>0)
for(const {data} of [...construct(),...outer.finish()]){
 for(let i=0;i<data.length;i+=4*stride){
   const code=data[i+11]
   if(code!==M.ringSkin.id&&code!==M.tuft.id&&code!==M.faience.id&&code!==M.letterpress.id&&code!==M.porcelain.id)continue
   const key=Object.keys(folio).find(k=>inside(data[i+6],data[i+7],folio[k]))
   assert(key)
   used.set(key,(used.get(key)||0)+1)
   for(let j=i;j<i+4*stride;j+=stride){
     const u=data[j+6],v=data[j+7]
     assert(inside(u,v,folio[key]))
     if(key!=='tide')continue
     const dx=mural.x-data[j],dy=data[j+1]-mural.y
     const [lo,,hi]=labelUV('tide',2)
     assert(Math.abs(u-lo[0]-(hi[0]-lo[0])*(.5+dx/(32*mural.step)))<.00001)
     assert(Math.abs(v-lo[1]-(hi[1]-lo[1])*(.5+dy/(18*mural.step)))<.00001)
     assert(data[j+5]<-.992)
     grid.add(Math.floor(dx/mural.step)+':'+Math.floor(dy/mural.step))
     n++
   }
 }
}
assert.equal(n,2304)
assert.equal(grid.size,576)
const expected={paper:1+20*14,tide:576,loom:rugFaces,lifesaving:4*(40*36+3*24*14)}
for(const key of Object.keys(folio))assert.equal(used.get(key),expected[key]??1,key)
console.log(used,'all print bleed boundaries, orientations and joint registration passed')
