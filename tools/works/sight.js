import assert from 'node:assert/strict'
import * as T from 'three'
import {eyeBox,roomMirror,windowGroups,spaceForMotion} from '../../src/works/sight.js'
import {shoreline} from '../../src/works/bounds.js'
import {construct} from '../../src/works/design.js'
import {verdure} from '../../src/works/growth.js'
import {hedgeGeometry} from '../../src/works/leaves.js'
import {worksGeometry} from '../../src/works/transfer.js'
import {pseudo} from '../../src/works/casting.js'
import {createHash} from 'node:crypto'

const old=verdure(construct()),parts=windowGroups(old)
function marks(source){
 const leaves=[]
 for(let {options,data} of source){
    if(!options.leaf)continue
    const bin=Buffer.from(data.buffer)
    for(let i=0;i<bin.length;i+=64)leaves.push(bin.toString('hex',i,i+64))
 }
 return [leaves.length,createHash('sha256').update(leaves.sort().join('')).digest('hex')]
}
const test=marks(parts)
assert.deepEqual(test,marks(old))
const boxes=parts.map(p=>spaceForMotion(p.options.leaf?hedgeGeometry(p):worksGeometry(p),p.options))
const bounds=new T.Box3(),p=new T.Vector3()
const R=15000,rng=pseudo(10973)
let count=0
for(let hull of boxes){
 for(let j=0;j<257;j++){
    const distance=[12.,41.,219.,2432.][j%4]
    const dx=distance*(rng()*2-1),dy=distance*(rng()*2-1),dz=distance*(rng()*2-1)
    eyeBox(bounds,dx,dy,dz,hull)
    for(let k=0;k<56;k++){
       const choose=(index,flag)=>{
          const t=k>=8?rng():(k&flag?1:0)
          return hull.min[index]+(hull.max[index]-hull.min[index])*t
       }
       const a=(dx+choose('x',1))/R,y=choose('y',2),z=dz+choose('z',4)
       const rad=R-shoreline.y-y
       p.set(rad*Math.sin(a),dy+y+rad*(1.-Math.cos(a)),z)
       assert(bounds.containsPoint(p))
       count++
    }
 }
}
const camera=new T.PerspectiveCamera(55,1.49,.02,120000)
const mirror=roomMirror()
p.set(-15.884,1.71,2.6)
camera.rotation.set(0,Math.PI*.5,0)
camera.updateMatrixWorld()
assert.equal(mirror(camera,p),false)
camera.rotation.set(-.54,-Math.PI*.5,0)
camera.updateMatrixWorld()
assert.equal(mirror(camera,p),true)
camera.rotation.set(1.38,.4,0)
camera.updateMatrixWorld()
assert.equal(mirror(camera,p),false)
p.set(6.112,1.61,-28.391)
camera.rotation.set(-.73,Math.PI,0,'YXZ')
camera.updateMatrixWorld()
assert.equal(mirror(camera,p,true),true)
p.set(7.12,1.61,37.13)
camera.rotation.set(-.81,0,0,'YXZ')
camera.updateMatrixWorld()
assert.equal(mirror(camera,p,true),true)
camera.rotation.set(1.217,0,0,'YXZ')
camera.updateMatrixWorld()
assert.equal(mirror(camera,p,true),false)
console.log('Passed',count,'tangent projections,',test[0],'identical foliage transforms,',boxes.length,'view bounds and 6 reflection tests')
