// Run the actual WebGL vertex program in transform feedback. The cap
// clearances, phase alignment and culling proof all use the same frames.
import {Casting} from '../../src/works/casting.js'
import {strapFaces,prove} from './wattProbe.js'
import {driveCycle} from '../../src/works/wattPlan.js'
import {engines} from '../../src/works/engines.js'
import {plumb} from '../../src/works/delivery.js'
import {prepareMotion,motionCodes,shaftHeight as H,throwRadius as R,rodLength as L,crankAt,rates} from '../../src/works/crank.js'
import {pipeVertex} from '../../src/works/light.js'
import {worksGeometry} from '../../src/works/transfer.js'
import {parcelSections} from '../../src/works/partition.js'
const head=`#version 300 es
precision highp float;
#define attribute in
#define varying out
#define TEST_PLANT 1
uniform mat4 viewMatrix,projectionMatrix;
in vec3 position,normal;
in vec2 uv;
`
function setup(gl,source,type){
 const sh=gl.createShader(type)
 gl.shaderSource(sh,source)
 gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 return sh
}
export async function verify(steps){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2')
 if(!gl)throw Error('WebGL2 required')
 const P=gl.createProgram()
 gl.attachShader(P,setup(gl,head+pipeVertex,gl.VERTEX_SHADER))
 gl.attachShader(P,setup(gl,'#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(1.);}',gl.FRAGMENT_SHADER))
 gl.transformFeedbackVaryings(P,['wPoint','wNormal','occlusionTrack','wTex'],gl.INTERLEAVED_ATTRIBS)
 gl.linkProgram(P)
 if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P))
 gl.useProgram(P)
 const curves=new Uint8Array(await(await fetch('/journal.bin')).arrayBuffer())
 const g=new Casting()
 engines(g);plumb(g)
 const parts=g.finish()
 prepareMotion(parts)
 const time=gl.getUniformLocation(P,'clock')
 const arms=gl.getUniformLocation(P,'crankState[0]'),state=new Float32Array(16)
 let total=0,error=0,drift=0,angular=0,illumination=0,across=0,escaped=0,changed=0,still=0,spread=0
 let hidden=0
 const scores={n:0,error:0,join:0,stitch:0,strap:0}
 parts.push(strapFaces(parts))
 for(const part of parts){
   const extra=part.name==='governors'||part.name==='belting'
   if(!extra&&(!part.options.animated||part.name==='isolators'))continue
   const kind=motionCodes.indexOf(part.name)
   parcelSections(part)
   const mesh=worksGeometry(part,curves)
   const props=mesh.getAttribute('position').data.array
   const book=mesh.getAttribute('underSky')?.data.array
   const n=props.length/7
   const buffers=new Map()
   gl.bindVertexArray(gl.createVertexArray())
   for(const name of ['position','normal','uv','receipt','pigment','underSky','firstLight','lastLight']){
     const id=gl.getAttribLocation(P,name)
     if(id===-1)continue
     const a=mesh.getAttribute(name)
     if(!a)continue
     const view=a.isInterleavedBufferAttribute?a.data:a
     const bytes=view.array.BYTES_PER_ELEMENT
     if(!buffers.has(view)){
        let v=gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER,v)
        gl.bufferData(gl.ARRAY_BUFFER,view.array,gl.STATIC_DRAW)
        buffers.set(view,v)
     }else gl.bindBuffer(gl.ARRAY_BUFFER,buffers.get(view))
     gl.enableVertexAttribArray(id)
     gl.vertexAttribPointer(id,a.itemSize,bytes===4?gl.FLOAT:bytes===2?gl.SHORT:gl.UNSIGNED_BYTE,
          !!a.normalized,(view.stride||0)*bytes,(a.offset||0)*bytes)
   }
   const dst=new Float32Array(n*13)
   const base=new Float32Array(n*3),move=new Float32Array(n)
   const feedback=gl.createTransformFeedback(),buffer=gl.createBuffer()
   gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,feedback)
   gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buffer)
   gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,dst.byteLength,gl.DYNAMIC_READ)
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer)
   gl.enable(gl.RASTERIZER_DISCARD)
   const normals=mesh.getAttribute('normal').array
   for(let j=0;j<steps;j++){
     const loss=extra?j/(steps-1):0
     const t=extra?(j>steps*.48?147608.523+j/61:.73271*j):Math.fround(j*Math.PI*2/(steps-1)/rates[3])
     for(let id=0;id<4;id++)driveCycle(state,id,t,loss)
     gl.uniform4fv(arms,state)
     gl.uniform1f(time,t)
     gl.beginTransformFeedback(gl.POINTS)
     gl.drawArrays(gl.POINTS,0,n)
     gl.endTransformFeedback()
     gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,dst)
     if(gl.getError())throw Error('GPU error on '+part.name)
     const test=[0,1,2,3].map(id=>{
         const a=crankAt(id,t,kind%2),b=crankAt(id,t,0)
         const s=Math.sin(b.theta),c=Math.cos(b.theta)
         const C=kind<2?Math.cos(a.theta):kind<4?a.cos:1
         const S=kind<2?Math.sin(a.theta):kind<4?a.sin:0
         const center=kind<2?H:kind<4?H+R:H+R+L
         return {s,c,A:c*c-s*s,B:2*c*s,C,S,center,y:kind<2?H:kind<4?a.y:a.block,z:kind<2||kind>3?0:a.z}
     })
     if(extra)prove(part.name,props,dst,n,t,loss,scores)
     else for(let i=0;i<n;i++){
       const q=i*7,p=i*13
       const anchor=props[q+6],id=Math.round((anchor+14.4)/9.6)
       const m=test[id],a=props[q+1]-m.center,b=props[q+2]-anchor
       const dy=dst[p+1]-m.y-m.C*a+m.S*b
       const dz=dst[p+2]-anchor-m.z-m.S*a-m.C*b
       error=Math.max(error,Math.abs(props[q]-dst[p]),Math.abs(dy),Math.abs(dz))
       const u=normals[3*i+1]/32767,v=normals[3*i+2]/32767
       angular=Math.max(angular,Math.abs(dst[p+4]-m.C*u+m.S*v),Math.abs(dst[p+5]-m.S*u-m.C*v))
       const k=i*12,mx=book[k+3]
       let gap=0
       for(let band=0;band<3;band++){
         const l=k+4*band
         let expected=book[k]/255+.005*((book[k+1]-128)*m.c+(book[k+2]-128)*m.s)
         if(band)expected=(band===1?mx%16:Math.floor(mx/16))/15+
            .005*((book[l]-128)*m.c+(book[l+1]-128)*m.s+(book[l+2]-128)*m.A+(book[l+3]-128)*m.B)
         const value=dst[p+6+band]
         illumination=Math.max(illumination,Math.abs(value-Math.max(0,Math.min(1,expected))))
         if(j===0)base[i*3+band]=value
         gap=Math.max(gap,Math.abs(base[i*3+band]-value))
         if(!band&&value<.24)hidden++
       }
       move[i]=Math.max(move[i],gap)
       if(id===2)still=Math.max(still,gap)
       if(id===3&&j===steps-1)drift=Math.max(drift,gap)
       spread=Math.max(spread,gap)
       total++
     }
     if(!mesh.userData.sections)continue
     const idx=mesh.index.array
     for(let row of mesh.userData.sections[0]){
       const {min,max}=row.local
       for(let f=row.start;f<row.end;f++){
          const p=idx[f]*13,x=dst[p],y=dst[p+1],z=dst[p+2]
          if(x<min.x||x>max.x||y<min.y||y>max.y||z<min.z||z>max.z)escaped++
          across++
       }
     }
   }
   changed+=move.filter(x=>x>.05).length
   gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null)
   gl.deleteTransformFeedback(feedback);gl.deleteBuffer(buffer)
   for(let v of buffers.values())gl.deleteBuffer(v)
 }
 return {scores,total,error,angular,illumination,changed,spread,hidden,drift,still,across,escaped}
}
