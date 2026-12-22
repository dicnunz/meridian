// Small real WebGL bench for depth-driven focus. The background is a
// striped chart. A moving opaque foreground slides in front of it.
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import {measurePupil,breathing} from '../../src/valley/accommodation.js'
import assert from 'node:assert/strict'

const browser=await chromium.launch(launchOptions())
try{
 const page=await browser.newPage()
 const stat=await page.evaluate(({measurePupil,breathing})=>{
   const cv=document.createElement('canvas')
   const w=cv.width=512,h=cv.height=128
   const gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true})
   const shader=(type,src)=>{
     const s=gl.createShader(type)
     gl.shaderSource(s,'#version 300 es\nprecision highp float;\n#define texture2D texture\n'+src)
     gl.compileShader(s)
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
     return s
   }
   const v=shader(gl.VERTEX_SHADER,`
   out vec2 st;
   void main(){
     vec2 p=gl_VertexID==0?vec2(-1.):gl_VertexID==1?vec2(3.,-1.):vec2(-1.,3.);
     gl_Position=vec4(p,0.,1.);
     st=p*.5+.5;
   }`)
   function use(source){
      const shared=`
      in vec2 st;
      uniform sampler2D previousMeter,meter,depthMap,colour;
      uniform float response,eyeAdapt,day;
      uniform vec2 texel,motionPhase,tanHalf;
      uniform bool reduced;
      float decodeZ(float v){return v*25.5;}
      out vec4 col;
      `
      const p=gl.createProgram()
      gl.attachShader(p,v)
      gl.attachShader(p,shader(gl.FRAGMENT_SHADER,shared+source))
      gl.linkProgram(p)
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
      gl.useProgram(p)
      return p
   }
   const light=use(measurePupil+'void main(){col=rackFocus();}')
   const lens=use(breathing+`
   void main(){
      vec3 c=texture(colour,st).rgb;
      col=vec4(nearImage(c,st,decodeZ(texture(depthMap,st).r)),1.);
   }`)
   const bg=gl.createTexture(),depth=gl.createTexture(),previous=gl.createTexture()
   function upload(tex,n,sx,sy,vals,filter=gl.NEAREST){
     gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,tex)
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter)
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter)
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sx,sy,0,gl.RGBA,gl.UNSIGNED_BYTE,vals)
   }
   for(const main of [light,lens]){
      gl.useProgram(main)
      const u=n=>gl.getUniformLocation(main,n)
      for(const [k,j] of [['previousMeter',0],['meter',0],['depthMap',1],['colour',2]])gl.uniform1i(u(k),j)
      for(const k of ['eyeAdapt','day','accommodation','pupilRadius'])gl.uniform1f(u(k),1)
      gl.uniform2f(u('texel'),1/1920,1/1080)
      gl.uniform2f(u('tanHalf'),.85,.478)
   }
   const test=new Uint8Array(w*4),prev=new Uint8Array(4)
   function chart(n=0,d=8){
      for(let x=0;x<w;x++){
        test[x*4]=Math.abs(x+.5-w/2)<n?d:225
      }
      upload(depth,1,w,1,test)
   }
   function read(back=.0){
     gl.viewport(0,0,1,1)
     gl.useProgram(light)
     gl.uniform1f(gl.getUniformLocation(light,'response'),back)
     upload(previous,0,1,1,prev)
     gl.drawArrays(gl.TRIANGLES,0,3)
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,prev)
     return (prev[0]*256+prev[1])/16383.75
   }
   const traces=[]
   for(const fps of [24,30,60,120,144]){
     chart(0)
     const far=read(1)
     chart(4)
     const bar=read(1)
     chart(64)
     const span=1-Math.exp(-2.74/fps)
     let quarter=0,half=0,last=far,delta=0,fall=0
     for(let i=0;i<fps;i++){
       const current=read(span)
       if(i+1===Math.round(fps*.25))quarter=current
       if(i+1===Math.round(fps*.5))half=current
       delta=Math.max(current-last,delta)
       fall=Math.min(current-last,fall)
       last=current
     }
     traces.push({fps,far,bar,quarter,half,last,delta,fall})
   }
   chart(107)
   const focus=read(1)
   const dye=new Uint8Array(w*h*4)
   // Deliberately oversample the chart so that equal brightness in
   // the far field is evidence of a gather and not JPEG filtering.
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const offset=4*(y*w+x)
     const c=Math.abs(x+.5-w*.5)<107?0:1
     dye[offset+c]=((x+y)&1)*255
     dye[offset+3]=255
   }
   upload(previous,0,1,1,prev)
   upload(bg,2,w,h,dye,gl.LINEAR)
   gl.useProgram(lens)
   gl.viewport(0,0,w,h)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,dye)
   let worst=0,farContrast=0,n=0,bright=0
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const j=4*(y*w+x)
     if(Math.abs(x+.5-w*.5)<107){
        worst=Math.max(worst,dye[j+1],Math.abs(((x+y)&1)*255-dye[j]))
     }else if(x>12&&x<105&&y>12&&y<h-12){
        n++;farContrast+=Math.abs(dye[j+1]-dye[j+5]);bright+=dye[j+1]
     }
   }
   return {traces,gl:gl.getError(),focus,nearError:worst,farContrast:farContrast/n,farAverage:bright/n}
 },{measurePupil,breathing})
 console.log(stat)
 assert.equal(stat.gl,0)
 for(const t of stat.traces){
   assert(Math.abs(t.far-1/22.5)<.002)
   assert(Math.abs(t.bar-t.far)<.008)
   assert(t.quarter>1.208&&t.quarter<1.252)
   assert(Math.abs(t.half-1.25)<.003)
   assert(Math.abs(t.last-1.25)<.003)
   assert(t.fall>-.0005)
 }
 assert(stat.nearError<=1)
 assert(stat.farContrast<69)
 assert(stat.farAverage>106)
} finally {await browser.close()}
