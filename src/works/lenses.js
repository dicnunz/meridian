// The switchboard chart was baked on the ten-way lathe stations.
// Press intermediate arcs into the mesh after UV allocation. Preserve
// every original position, seam and texel, including the centre fans.
import {stride} from './casting.js'
export function pressLenses(part,split=4){
  const {data:src,indices,spin}=part
  const count=src.length/stride
  const faces=spin.reduce((s,d)=>s+d.n*d.rows,0)
  const fans=spin.reduce((s,d)=>s+d.n,0)
  const n=count+faces*(split-1)*2
  const out=new Float32Array(n*stride)
  out.set(src)
  const tris=new (n>65535?Uint32Array:Uint16Array)(indices.length+(2*faces-fans)*(split-1)*3)
  let at=count,read=0,write=0
  function point(a,b,t,y,z,alpha,beta){
    const i=a*stride,j=b*stride,k=at*stride
    for(let d=0;d<stride;d++)out[k+d]=(1-t)*src[i+d]+t*src[j+d]
    out[k+1]=y+alpha*(src[i+1]-y)+beta*(src[j+1]-y)
    out[k+2]=z+alpha*(src[i+2]-z)+beta*(src[j+2]-z)
    out[k+4]=alpha*src[i+4]+beta*src[j+4]
    out[k+5]=alpha*src[i+5]+beta*src[j+5]
    return at++
  }
  for(const {centre:[,y,z],begin,n,rows} of spin){
    while(read<indices.length&&indices[read]<4*begin)tris[write++]=indices[read++]
    const step=2*Math.PI/n,den=Math.sin(step)
    for(let j=0;j<n*rows;j++){
      let a=4*(begin+j),d=a+3
      const b=a+1,c=a+2
      const fan=j>=(rows-1)*n
      if(indices[read]!==a||indices[read+1]!==b)throw Error('Missing lamp profile')
      read+=fan?3:6
      for(let i=1;i<=split;i++){
        const t=i/split
        const u=Math.sin((1-t)*step)/den,v=Math.sin(t*step)/den
        const left=i<split?point(b-1,b,t,y,z,u,v):b
        const right=i<split?point(c+1,c,t,y,z,u,v):c
        tris[write++]=a;tris[write++]=left;tris[write++]=right
        if(!fan){tris[write++]=a;tris[write++]=right;tris[write++]=d}
        a=left;d=right
      }
    }
  }
  tris.set(indices.subarray(read),write)
  if(at!==n||write+indices.length-read!==tris.length)throw Error('Invalid pilot count')
  part.data=out
  part.indices=tris
  part.triangles=tris.length/3
  delete part.spin
}
