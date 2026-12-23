// Exercise the screen against the as-built shell, including tilted rays
// through the arches. No portal data are used to build the reference.
import * as T from 'three'
import {strict as assert} from 'node:assert'
import {Casting,stride,pseudo} from '../../src/works/casting.js'
import {walls} from '../../src/works/mason.js'
import {shop} from '../../src/works/shop.js'
import {shoreline} from '../../src/works/bounds.js'
import {wallView} from '../../src/works/openings.js'
const g=new Casting()
walls(g);shop(g)
const shell=g.finish().filter(b=>['masonry','westWall','terrace'].includes(b.name))
const hit=new T.Vector3(),ray=new T.Ray()
const size=new T.Vector3()
function index(rows){
 const box=new T.Box3()
 for(const s of rows)box.union(s.box)
 if(rows.length<=10)return {rows,box}
 box.getSize(size)
 const axis=size.x>size.y&&size.x>size.z?'x':size.y>size.z?'y':'z'
 rows.sort((a,b)=>a.c[axis]-b.c[axis])
 const n=rows.length>>1
 return {box,left:index(rows.slice(0,n)),right:index(rows.slice(n))}
}
function opaque(node,limit){
 if(!ray.intersectsBox(node.box))return false
 if(node.rows){
   for(const t of node.rows){
     if(!ray.intersectTriangle(t.a,t.b,t.d,false,hit))continue
     const q=hit.distanceToSquared(ray.origin)
     if(q<limit&&q>.0009)return true
   }
   return false
 }
 return opaque(node.left,limit)||opaque(node.right,limit)
}
const R=15000
const eye=new T.Vector3(),centre=new T.Vector3(),half=new T.Vector3(),corner=new T.Vector3()
const box=new T.Box3()
const count=Number(process.argv[2]||120000)
for(const flat of [false,true]){
 const rng=pseudo(7418271)
 const pick=(a,b)=>a+(b-a)*rng()
 function transform(p,out){
   if(flat)return out.copy(p)
   const a=p.x/R,r=R-shoreline.y-p.y
   return out.set(r*Math.sin(a),p.y+r*(1-Math.cos(a)),p.z)
 }
 const tri=[]
 for(const p of shell){
   const vertices=[]
   for(let i=0;i<p.data.length;i+=stride){
     const q=new T.Vector3().fromArray(p.data,i)
     vertices.push(transform(q,q))
   }
   for(let i=0;i<p.indices.length;i+=3){
     const a=vertices[p.indices[i]],b=vertices[p.indices[i+1]],d=vertices[p.indices[i+2]]
     const bb=new T.Box3().expandByPoint(a).expandByPoint(b).expandByPoint(d)
     tri.push({a,b,d,box:bb,c:bb.getCenter(new T.Vector3())})
   }
 }
 const root=index(tri),walls=wallView(flat)
 let rejected=0,checked=0,missed=0
 const q=new T.Vector3()
 // Small boxes at the edge of reveals and larger boxes simulating the
 // width of a workbench, stand of reeds or a bank of the running gear.
 for(let i=0;i<count;i++){
   eye.set(pick(-33,33),pick(-5,21),pick(-41,41))
   if(i%2)eye.set(pick(-19,14),pick(.045,5.95),pick(-26,26))
   centre.set(pick(-29,29),pick(-6,21),pick(-52,52))
   if(i%3===2)centre.set(pick(-22,17),pick(0,5.72),pick(-27,27))
   const s=rng()<.25?-1:1
   const f=i%10
   if(f<5){
     const axis=['x','x','x','z','y'][f]
     const plane=[10.8,-10.8,-17.616,s*25.2,4.092][f]
     const skin=[.318,.318,.218,.318,.168][f]
     eye[axis]=plane+s*(skin+.032+rng()**3*2)
     centre[axis]=plane-s*pick(.06,17)
   }
   const k=i%4===3?.001:rng()**3*3.27
   half.set(pick(.013,1)*k,pick(.05,1)*k,pick(.13,2)*k)
   box.min.subVectors(centre,half)
   box.max.addVectors(centre,half)
   if(!walls(eye.x,eye.y,eye.z)?.(box))continue
   transform(eye,ray.origin)
   rejected++
   for(let j=0;j<10;j++){
     if(j===9)corner.copy(centre)
     else if(j===8)corner.set(pick(box.min.x,box.max.x),pick(box.min.y,box.max.y),pick(box.min.z,box.max.z))
     else corner.set(j&1?box.min.x:box.max.x,j&2?box.min.y:box.max.y,j&4?box.min.z:box.max.z)
     transform(corner,q)
     ray.direction.subVectors(q,ray.origin).normalize()
     const limit=q.distanceToSquared(ray.origin)
     checked++
     if(!opaque(root,limit)&&missed++<3)console.log('clear path',eye.toArray(),corner.toArray(),i,j)
   }
 }
 console.log({flat,triangles:tri.length,count,rejected,checked,missed})
 assert(rejected>count*.08)
 assert.equal(missed,0)
}
