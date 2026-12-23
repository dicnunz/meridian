import {sweep,windowLine} from '../../src/motors/cabin/glasshouse.js'
import {loosePart} from '../../src/motors/cabin/assembly.js'
import {spec} from '../../src/motors/cabin/trim.js'
import {interiorVertex} from '../../src/motors/cabin/upholstery.js'
import {stroke,lengths,pivots} from '../../src/motors/cabin/sweep.js'
const {min,max,abs,cos,sin,hypot}=Math
function gpu(n){
 const gl=document.createElement('canvas').getContext('webgl2')
 const vs=`#version 300 es
 precision highp float;
 #define attribute in
 #define varying out
 in vec3 position,normal;
 in vec2 uv;
 uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
 vec3 vPos;
 float depth;
 void placeDepth(){}
 void cabinDepth(){}
 ${interiorVertex}
 `
 const fs=`#version 300 es
 precision highp float;
 out vec4 col;
 void main(){col=vec4(1.);}`
 const program=gl.createProgram()
 for(const [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
 }
 gl.transformFeedbackVaryings(program,['cabinRest','surfaceNormal','vc'],gl.INTERLEAVED_ATTRIBS)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const at=name=>gl.getUniformLocation(program,name)
 gl.uniformMatrix4fv(at('modelMatrix'),false,new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]))
 const bed=at('bladeBed'),bow=at('bladeBow')
 gl.enable(gl.RASTERIZER_DISCARD)
 gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,gl.createTransformFeedback())
 let buffer=gl.createBuffer()
 gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buffer)
 const out=new Float32Array(n*10)
 gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.STREAM_READ)
 gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer)
 return {
   attach(g){
      for(const name of ['position','tint','normal']){
         const a=g.attributes[name],k=gl.getAttribLocation(program,name)
         const type=name==='position'?gl.FLOAT:name==='tint'?gl.UNSIGNED_BYTE:gl.BYTE
         gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
         gl.bufferData(gl.ARRAY_BUFFER,a.array,gl.STATIC_DRAW)
         gl.enableVertexAttribArray(k)
         gl.vertexAttribPointer(k,a.itemSize,type,a.normalized,0,0)
      }
   },
   pose(k,theta){
      gl.uniform4f(bed,k.y0*.001,(k.y1-k.y0)*.001,k.z0*.001,(k.z1-k.z0)*.001)
      gl.uniform4f(bow,.001*k.w0,.001*k.w1,cos(theta),sin(theta))
      gl.beginTransformFeedback(gl.POINTS)
      gl.drawArrays(gl.POINTS,0,n)
      gl.endTransformFeedback()
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out)
      if(gl.getError())throw Error('transform feedback')
      return out
   }
 }
}
// Return the actual triangulated pane point for a pair of UVs. Include
// error from the surface approximation and not just the design curve.
function mesh(k,u,v){
 const i=min(21,Math.floor(u*22)),j=min(13,Math.floor(v*14))
 const a=u*22-i,b=v*14-j
 const A=k.pane(i/22,j/14),B=k.pane((i+1)/22,(j+1)/14)
 const C=a>b?k.pane((i+1)/22,j/14):k.pane(i/22,(j+1)/14)
 return A.map((x,c)=>x*(1-max(a,b))+B[c]*min(a,b)+C[c]*abs(a-b))
}
export function verify(poses=141){
 let driver,checked=0,paint=0,error=0,minimum=1e4,ahead=-1e4
 let meshError=0,lip=0,cover=1,material=0,normal=0,normalLost=0
 const shape=Array.from({length:8},(_,id)=>windowLine(spec(id)))
 for(let j=0;j<2;j++){
    const g=loosePart(b=>sweep(b,Math.round(lengths[j]*1000)))
    const {position:pos,tint,normal:direction}=g.attributes
    driver??=gpu(pos.count)
    driver.attach(g)
    for(let k of shape)for(let l=0;l<poses;l++){
       const theta=stroke(Math.PI*l/(poses-1))
       const co=cos(theta),si=sin(theta)
       const actual=driver.pose(k,theta)
       for(let i=0;i<pos.count;i++){
          checked++
          const x=pos.getX(i)*1000,y=pos.getY(i)*1000,z=pos.getZ(i)*1000
          const m=i*10,ax=1000*actual[m],ay=1000*actual[m+1],az=1000*actual[m+2]
          const code=tint.array[i*4+3]-(j?192:160)
          material=max(material,abs(code-actual[m+9]))
          const norm=hypot(actual[m+3],actual[m+4],actual[m+5])
          const len=hypot(direction.getX(i),direction.getY(i),direction.getZ(i))
          normal=max(normal,abs(len-norm))
          if(norm<.8)normalLost++
          const X=1000*pivots[j]+x*co+y*si
          const v=(y*co-x*si)/k.span
          const u=.5+.5*(X-392)/(k.w0+(k.w1-k.w0)*v)
          const [A,B,C]=mesh(k,u,v)
          const gap=hypot(ax-A,ay-B,az-C)
          error=max(error,abs(gap+z))
          if(z>-.19){
             const pad=min(u*1.4,(1-u)*1.4,k.span*.001*v,k.span*.001*(1-v))
             cover=min(cover,pad)
             const p=mesh(k,u,v)
             const d=hypot(ax-p[0],ay-p[1],az-p[2])
             const depth=(p[2]-az)*cos(k.tilt)-(p[1]-ay)*sin(k.tilt)
             meshError=max(meshError,d)
             minimum=min(minimum,depth)
             ahead=max(ahead,depth)
             lip++
          }
          if(!Number.isFinite(normal+error+material+minimum+ahead+cover))throw Error('non finite')
       }
       paint+=g.index.count/3
    }
 }
 return {poses,checked,paint,lip,error,cover,meshError,minimum,ahead,normal,normalLost,material}
}
