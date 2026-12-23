import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Casting,stride} from '../../src/works/casting.js'
import {pressLenses} from '../../src/works/lenses.js'
import {electrics} from '../../src/works/electrics.js'
import {stationOrder,gauges,readGauges} from '../../src/works/admission.js'
import {switchbank,powerFactor} from '../../src/works/feeder.js'
import {M} from '../../src/works/material.js'
import {legend} from '../../src/works/legend.js'
const g=new Casting()
electrics(g)
const p=g.finish().find(o=>o.name==='switchgear')
const mesh=new Float32Array(6*p.data.length/stride)
const banks=Array.from({length:6},()=>({red:0,green:0,A:0,V:0,kW:0,feed:0}))
let labels=0,dials=0
for(let i=0;i<p.data.length;i+=stride){
 const [x,y,z,nx,ny,nz,u,v,r,h,b,code]=p.data.subarray(i,i+stride)
 mesh.set([x,y,z,nx,ny,nz],6*i/stride)
 const bay=Math.floor((z-switchbank.z)/switchbank.pitch+3)
 const a=banks[bay]
 if(code===M.lamp.id){
   const hot=h>r
   assert(Math.abs(y-1.347)<.044)
   const offset=z-switchbank.z-(bay-2.5)*switchbank.pitch
   assert(Math.abs(offset-(hot?.2115:-.2115))<.043)
   a[hot?'green':'red']++
 }
 if(code!==M.chart.id)continue
 const px=u*4096,py=(1-v)*4096
 const [l,t,w,q]=legend['feed'+bay]
 if(px>l&&px<l+w&&py>t&&py<t+q){
   a.feed++
   labels++
 }else if(py>=3104&&py<=3360){
   const k=Math.floor((px-1024)/256)
   assert(k>=0&&k<3)
   a[['A','V','kW'][k]]++
   dials++
 }
}
const tag=createHash('sha256').update(mesh).update(p.indices).update(p.chart).digest('hex')
// Preserve every geometric light address from the solved shell. Only
// pigment and the engraved plate coordinates have changed here.
assert.equal(tag,'d1c69c911d53258a44f9e491c8cde3dfd0eb59b49f1726e478732ab393a79594')
for(let [i,a] of banks.entries()){
 const feeder=i===2||i===3
 assert(a.red&&a.green&&a.red===a.green&&a.feed===4)
 assert.equal(a.A,feeder?0:160)
 assert.equal(a.V,feeder?160:0)
 assert.equal(a.kW,feeder?160:0)
}
// The re-pressed lenses must stay on the exact turned profile, never
// tilt the bank, introduce a zero area triangle, or move the chart corners.
const spin=p.spin,original=p.data
assert.equal(spin.length,24)
const before=p.indices.length/3
pressLenses(p)
assert.equal(p.triangles-before,7920)
assert(p.data.subarray(0,original.length).every((v,i)=>v===original[i]))
let delta=0
for(let i=original.length;i<p.data.length;i+=stride){
  const [x,y,z,nx,ny,nz]=p.data.subarray(i,i+6)
  const j=(i-original.length)/stride
  const id=Math.floor(j/360),row=Math.floor(j%360/60)+(j%2)
  const [,yy,zz]=spin[id].centre
  const radius=[.051,.051,.038,.036,.032,.016,0][row]
  delta=Math.max(delta,Math.abs(radius-Math.hypot(y-yy,z-zz)))
  assert(Math.abs(Math.hypot(nx,ny,nz)-1)<.00001)
}
assert(delta<.000003)
for(let i=0;i<p.indices.length;i+=3){
  const [a,b,c]=p.indices.subarray(i,i+3)
  assert(a!==b&&a!==c&&b!==c)
  assert(c<p.data.length/stride)
}
console.log({lenses:spin.length,arcs:40,added:p.triangles-before,delta})
const bank=stationOrder(),u=gauges()
const volts=[Infinity,-Infinity],load=[Infinity,-Infinity]
const epochs=[[1,1],[1.05,0],[1.37,3],[2.25,1],[3.79,0],[7.94,3],[13.12,1],[16.733,1],[20.001,3],[20.427,0],[20.938,1],[30,1],[30,3],[30,0]]
let attempts=0,worst=0,frames=0
const read=target=>[...target].map(a=>+a.toFixed(3))
const rows=[]
for(let k=0;k<120*48;k++){
 const t=k/120
 while(epochs.length&&epochs[0][0]<=t){
   const [time,i]=epochs.shift()
   assert(bank[i].set(time))
   attempts++
 }
 readGauges(u,t,bank)
 const a=u.boardAmps.value,m=u.boardMeters.value
 assert.equal(a[2],0)
 for(let i=0;i<4;i++)assert(a[i]>=0&&a[i]<=100)
 for(let i=0;i<2;i++){
   const v=m[i],kw=m[i+2]
   const expectedKw=Math.sqrt(3)*v*powerFactor*(a[2*i]+a[2*i+1])/1000
   worst=Math.max(worst,Math.abs(expectedKw-kw))
   assert(v>398&&v<429&&kw>=0&&kw<100)
   volts[0]=Math.min(volts[0],v)
   volts[1]=Math.max(volts[1],v)
   load[0]=Math.min(load[0],kw)
   load[1]=Math.max(load[1],kw)
 }
 if(t>=28&&t<30){
    assert(a.every(x=>x<1e-9))
    assert(m[2]<1e-9&&m[3]<1e-9)
 }
 if([0,29,41].includes(t))rows.push([t,read(a),read(m)])
 if(t>41)assert(a[0]>64&&a[1]>49&&a[3]>56)
 frames++
}
assert(worst<.00001)
console.log({tag,labels,dials,attempts,volts,load,worst,frames,rows:JSON.stringify(rows)})
