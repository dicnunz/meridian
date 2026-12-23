import {strict as assert} from 'node:assert'
import {Casting,stride} from '../../../src/works/casting.js'
import {birches} from '../../../src/works/birches.js'
import {shoreline,orchard,apron} from '../../../src/works/bounds.js'
import {front,span,verandaRoof} from '../../../src/works/portico.js'
import {pumpBlocks} from '../../../src/works/yardstick.js'

// The terminal leaves have space to sway even at the maximum excursion
// of the skeleton. Conservative clearance for the wood and for the
// folding and flutter of an entire leaf, not just the petiole.
const g=new Casting()
birches(g)
let wood=0,tips=0,margin=Infinity,lowest=20
for(const [x,z,h] of orchard){
  assert(Number.isFinite(x+z+h))
  assert(x+.78<apron.east&&z-.78>apron.top)
  assert(pumpBlocks(shoreline.x+x,shoreline.y+1.72,shoreline.z+z,.29))
}
function test(a,i,r){
  const x=a[i],y=a[i+1],z=a[i+2]
  const bend=Math.min(.071,Math.max(0,y-1.89)**2*.000802)*2.21
  const d=Math.max(Math.abs(x-front)-span-.497,
     Math.abs(z-verandaRoof[2]+shoreline.z)-verandaRoof[5]-.23,y-5.134)
  if(y>2.2)margin=Math.min(margin,d-r-bend)
  if(y>1.31)lowest=Math.min(lowest,y-r-bend)
}
for(let p of g.finish()){
 const active=p.name.match(/^(birch|sprays)([0-9]+)/)
 if(!active||orchard[+active[2]][1]> -26)continue
 assert(p.data.every(Number.isFinite))
 for(let k=0;k<p.data.length;k+=stride){
    test(p.data,k,0)
    wood++
 }
 for(let [name,a,variant] of p.foliage||[]){
   assert.equal(variant,'silver')
   for(let i=0;i<a.length;i+=16){
     test(a,i,a[i+3]*1.801)
     tips++
   }
 }
}
console.log({wood,tips,margin,lowest})
assert(wood>20000&&tips>6000)
assert(margin>.024)
