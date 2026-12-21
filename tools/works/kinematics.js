// The endpoint of each crank link must stay inside its journal through
// a whole turn and at the extremes of the slider stroke.
import assert from 'node:assert/strict'
import {bearings} from '../../src/works/bounds.js'
import {rates,crankAt,shaftHeight,throwRadius,rodLength} from '../../src/works/crank.js'
import {construct} from '../../src/works/design.js'
import {stride} from '../../src/works/casting.js'
let tracks=0,verts=0
for (let n=0;n<bearings.length;n++){
 for(let j=0;j<2;j++){
  let upper=-Infinity,lower=Infinity
  for(let f=0;f<=4096;f++){
    const t=f*2*Math.PI/(rates[n]||1)/4096
    const a=crankAt(n,t,j),b=crankAt(n,t,1-j)
    assert(Math.abs(Math.hypot(a.z,a.y-shaftHeight)-throwRadius)<1e-10)
    assert(Math.abs(Math.hypot(a.z,a.block-a.y)-rodLength)<1e-10)
    assert(Math.abs(a.block-a.y-rodLength*a.cos)<1e-10)
    assert(Math.abs(a.z+rodLength*a.sin)<1e-10)
    assert(Math.abs(a.z*b.z+(a.y-shaftHeight)*(b.y-shaftHeight))<1e-10)
    assert(a.block>5.52&&a.block<6.71)
    lower=Math.min(lower,a.block);upper=Math.max(upper,a.block)
    tracks++
  }
  if(rates[n])assert(Math.abs(upper-lower-throwRadius*2)<1.e-6)
  else assert.equal(upper,lower)
 }
}
for(const g of construct()){
 if(!g.options.animated)continue
 for(let k=0;k<g.data.length;k+=stride){
   const a=g.data
   assert(a[k+12]<0&&a[k+12]>=-6)
   assert(Math.abs(a[k+13]-a[k+2])<3.26)
   if((k/stride)%4)assert.equal(a[k+13],a[k+13-stride])
   verts++
 }
}
console.log('Constrained positions',tracks,'animated vertices',verts)
