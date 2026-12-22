import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Frustum,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {setHeightMap,C,R,raw,ground,hash,rng,wrap} from '../../src/land.js'
import {seesWater} from '../../src/valley/lakes.js'
import {intertidal} from '../../src/valley/stranding.js'
import {naturalBank} from '../../src/valley/shore.js'
setHeightMap(fs.readFileSync(process.argv[2]||'/tmp/heights'))
const rand=rng(6754)
const camera=new PerspectiveCamera(62,1.745,.032,108321)
const vp=new Matrix4(),planes=new Frustum()
const hits={wet:0,observed:0,visits:0,elided:0,rays:0,ms:0}
const q=new Vector3()
function visit(x,y,z,angle,pitch){
 const eye={x,y,z}
 camera.fov=27+rand()*64
 camera.aspect=.737+rand()*1.61
 camera.updateProjectionMatrix()
 camera.rotation.set(pitch,-angle,rand()*.117-.053,'YXZ')
 camera.updateMatrixWorld()
 planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const t=performance.now()
 const wet=seesWater(eye,planes)
 hits.ms+=performance.now()-t
 hits.visits++;if(!wet)hits.elided++
 let seen=0
 for(let k=0;k<553;k++){
   const a=angle+(rand()-.5)*3.167,r=rand()**2*579+.31
   const u=r*Math.sin(a),v=-r*Math.cos(a)
   hits.rays++
   const h=ground(wrap(x+u),z+v)
   if(h>.296)continue
   const dh=Math.max(0,h)
   q.set((R-dh)*Math.sin(u/R),dh-y+(R-dh)*(1-Math.cos(u/R)),v)
   if(!planes.containsPoint(q))continue
   if(!wet)throw Error(JSON.stringify({x,y,z,angle,pitch,u,v,h}))
   seen++
 }
 hits.wet+=seen
 if(seen)hits.observed++
}
for(let i=0;i<64;i++){
 const a=i*Math.PI/32
 visit(43.73,4.68,-25792.85,a,-.012)
 visit(22.14,8.08,-25788.71,a,-.39)
 visit(-33.13,10.42,-25769.18,a,.062)
}
for(let j=0;j<57244;j++){
 let x=(rand()-.5)*C,z=(rand()-.5)*98500
 if(j%23===0)x=(rand()<.5?-1:1)*(C*.5-rand()*81)
 let h=ground(x,z)
 if(h<.522||h>11.09)continue
 const angle=rand()*2*Math.PI
 for(let k=0;k<3;k++)visit(x,h+1.73,z,angle+k*2.094,rand()*.756-.634)
}
const items=[]
for(let i=-12;i<13;i++)for(let j=-1724;j< -1710;j++)intertidal(i*15,j*15,15,items)
const byId={}
for(let a of items){
  assert(a.s>0&&a.flatten>.496)
  const radius=a.s*(a.id===24?.927:a.id===25?.186:1.578)
  assert(naturalBank(a.x,a.z,radius+.238))
  assert(a.y<ground(a.x,a.z))
  if(a.id===27)for(let i=-23;i<=23;i++){
     const p=1.29*a.s*i/23,dx=p*Math.cos(a.a),dz=-p*Math.sin(a.a)
     assert(a.y+dx*a.gx+dz*a.gz<ground(a.x+dx,a.z+dz)+.003)
  }
  byId[a.id]=(byId[a.id]||0)+1
}
console.log(hits,'mean us',hits.ms*1000/hits.visits,byId)
assert(hits.wet>9000&&hits.elided>500&&byId[27]>1)
