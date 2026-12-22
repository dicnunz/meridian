// glTF 2.0 geometry staging. Resolve nested transforms before the
// industrial fittings are placed on rails, desks or work surfaces.
import * as T from 'three'
import {readFileSync,readdirSync} from 'node:fs'
import {join,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

export const root='qa/works/tmp/stock'
const bytes={5121:[Uint8Array,1],5123:[Uint16Array,2],5125:[Uint32Array,4],5126:[Float32Array,4]}
const kind={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
function world(source) {
 const entries=[]
 const walk=(i,parent)=>{
   const n=source.nodes[i]
   const m=new T.Matrix4()
   if(n.matrix)m.fromArray(n.matrix)
   else m.compose(new T.Vector3(...(n.translation||[0,0,0])),
         new T.Quaternion(...(n.rotation||[0,0,0,1])),
         new T.Vector3(...(n.scale||[1,1,1])))
   const global=parent.clone().multiply(m)
   entries[i]=global
   for(let child of n.children||[])walk(child,global)
 }
 for(let i of source.scenes[source.scene||0].nodes)walk(i,new T.Matrix4())
 return entries
}
function open(key){
 const folder=join(root,key)
 const doc=JSON.parse(readFileSync(join(folder,readdirSync(folder).find(k=>k.endsWith('.gltf')))))
 assert.equal(doc.buffers.length,1)
 const buffer=readFileSync(join(folder,basename(doc.buffers[0].uri)))
 function read(i){
   const a=doc.accessors[i],v=doc.bufferViews[a.bufferView]
   const [ArrayType,size]=bytes[a.componentType],n=kind[a.type]
   assert(v.byteStride===undefined||v.byteStride===size*n)
   assert(!a.sparse)
   return new ArrayType(buffer.buffer,buffer.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*n)
 }
 const poses=world(doc),parts=[]
 for(let [index,node] of doc.nodes.entries()){
    if(node.mesh===undefined||!poses[index])continue
    for(let p of doc.meshes[node.mesh].primitives){
       assert(p.mode===undefined||p.mode===4)
       const type=doc.materials[p.material]
       const tex=src=>src?join(folder,basename(doc.images[doc.textures[src.index].source].uri)):null
       const albedo=tex(type.pbrMetallicRoughness.baseColorTexture)
       const normal=tex(type.normalTexture)
       const arm=tex(type.pbrMetallicRoughness.metallicRoughnessTexture)
       const a=p.attributes,P=read(a.POSITION),V=read(a.NORMAL)
       const uv=read(a.TEXCOORD_0)
       assert(P.length===V.length&&P.length/3===uv.length/2)
       const pos=new Float32Array(P.length),nrm=new Float32Array(P.length)
       const temp=new T.Vector3()
       const mat=poses[index],inv=new T.Matrix3().getNormalMatrix(mat)
       for(let t=0;t<pos.length;t+=3){
         temp.fromArray(P,t).applyMatrix4(mat).toArray(pos,t)
         temp.fromArray(V,t).applyNormalMatrix(inv).toArray(nrm,t)
       }
       const idx=new Uint32Array(read(p.indices))
       if(mat.determinant()<0)for(let j=0;j<idx.length;j+=3){
         const value=idx[j+1];idx[j+1]=idx[j+2];idx[j+2]=value
       }
       const bounds=new T.Box3().setFromArray(pos)
       assert(!bounds.isEmpty())
       parts.push({index,id:node.name,material:p.material,pos,nrm,uv,idx,bounds,tex:[albedo,normal,arm]})
    }
 }
 return parts
}
export function inspect(key,only){
 return open(key).filter(part=>!only||only.includes(part.index))
}
export function limits(parts){
 const box=new T.Box3()
 for(let p of parts)box.union(p.bounds)
 return box
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const filter=process.argv.slice(2)
 const dim=q=>q.toArray().map(t=>Math.round(t*1000)).join(' ')
 for(let k of (filter.length?filter:readdirSync(root))){
    try{
      const q=inspect(k)
      const b=limits(q)
      console.log(k,dim(b.getSize(new T.Vector3())),q.length)
      if(filter.length)for(let item of q){
        console.log(' ',item.index,item.id,dim(item.bounds.min),'to',dim(item.bounds.max),item.idx.length/3)
      }
    }catch(e){console.error(k,'ERROR',e.message)}
 }
}
