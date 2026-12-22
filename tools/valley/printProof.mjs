// WebGL tone and clipping regression, independent of a particular view.
// The meter is run with a moving high-valued patch as well as two
// neutral charts. This catches steps and backwards response on both
// sides of a curve join without relying on compressed screenshots.
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import {daylightStock} from '../../src/valley/stock.js'
import {exposureMeter} from '../../src/afterdark.js'
import {strict as assert} from 'node:assert'
const flags=launchOptions()
const browser=await chromium.launch(flags)
try{
 const page=await browser.newPage()
 const test=exposureMeter({},s=>s).pass
 const data=await page.evaluate(({emulsion,test})=>{
   const ctx=document.createElement('canvas').getContext('webgl2',{antialias:false})
   const gl=ctx
   function makeProg(v,f,feedback){
     const p=gl.createProgram()
     for(let [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
       const s=gl.createShader(type)
       gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src)
       gl.compileShader(s)
       if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
       gl.attachShader(p,s)
     }
     if(feedback)gl.transformFeedbackVaryings(p,['tone'],gl.INTERLEAVED_ATTRIBS)
     gl.linkProgram(p)
     if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
     gl.useProgram(p)
     return p
   }
   const tri=`void main(){ vec2 v=gl_VertexID==0?vec2(-1.):gl_VertexID==1?vec2(3.,-1.):vec2(-1.,3.);gl_Position=vec4(v,0.,1.);}`
   const meter=makeProg(tri,'#define texture2D texture\nfloat decodeZ(float x){return x;}\nout vec4 glcol;\n'+test.replaceAll('gl_FragColor','glcol'))
   function upload(unit,slot,p,w=1){
      const texture=gl.createTexture()
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,1,0,gl.RGBA,gl.UNSIGNED_BYTE,p)
      gl.uniform1i(gl.getUniformLocation(meter,slot),unit)
   }
   gl.viewport(0,0,1,1)
   upload(2,'depthMap',new Uint8Array(4))
   const timeSeries=[]
   let prior=new Uint8Array(4)
   for(let i=0;i<64;i++){
      const pixel=new Uint8Array(4*32)
      for(let k=0;k<32;k++){
        const value=i===0?93:i<=49?(k<25?46:255):63
        pixel.fill(value,k*4,k*4+4)
      }
      upload(0,'colour',pixel,32)
      upload(1,'previousMeter',prior)
      gl.uniform1f(gl.getUniformLocation(meter,'day'),1)
      gl.uniform1f(gl.getUniformLocation(meter,'response'),i?.125:1)
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,prior)
      timeSeries.push(prior[3])
   }
   const v=emulsion+`
out vec4 tone;
void main(){
 int level=gl_VertexID%4097;
 int row=gl_VertexID/4097;
 float x=float(level)/4096.;
 float c=1./3.;
 vec3 dye=row==0?vec3(1.):vec3(row%4,(row/4)%4,(row/16)%4)*c;
 tone=vec4(gradePrint(dye*x,1.,.0),transferStock(x));
 gl_Position=vec4(0.);
}
`
   const film=makeProg(v,'out vec4 col;void main(){col=vec4(.0);}',true)
   gl.uniform1f(gl.getUniformLocation(film,'latitude'),1.)
   const count=4097*64
   const feedback=new Float32Array(count*4)
   const buf=gl.createBuffer()
   gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buf)
   gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,feedback.byteLength,gl.STREAM_READ)
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf)
   gl.enable(gl.RASTERIZER_DISCARD)
   gl.beginTransformFeedback(gl.POINTS)
   gl.drawArrays(gl.POINTS,0,count)
   gl.endTransformFeedback()
   gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,feedback)
   let min=1,max=-1,maxRise=0,fall=0,bad=0
   for(let i=0;i<count;i++){
     const j=i*4
     for(let k=j;k<j+4;k++){
       if(!Number.isFinite(feedback[k]))bad++
       min=Math.min(min,feedback[k]);max=Math.max(max,feedback[k])
     }
     const energy=k=>.233*feedback[k]+.685*feedback[k+1]+.082*feedback[k+2]
     if(i%4097){
         const d=energy(j)-energy(j-4)
         fall=Math.min(d,fall)
         maxRise=Math.max(d,maxRise)
     }
   }
   return {gl:gl.getError(),count,min,max,maxRise,fall,bad,timeSeries}
 },{emulsion:daylightStock,test})
 console.log(data)
 assert.equal(data.gl,0)
 assert.equal(data.bad,0)
 assert(data.min>=-.00001&&data.max<1.00001)
 assert(data.maxRise<.00051&&data.fall>-.0000005)
 for(const [i,a] of data.timeSeries.entries()){
    if(i)assert(i<50?a>=data.timeSeries[i-1]:a<=data.timeSeries[i-1])
 }
 assert(data.timeSeries[0]<data.timeSeries[49]&&data.timeSeries[63]<data.timeSeries[49])
}finally{await browser.close()}
