// Compare roof tests in the real GLSL with the building survey. Test
// the two sides of every plane, plus outdoors, at street and pit level.
import {strict as assert} from 'node:assert'
import {lab} from './harness.js'
import {shelter,canopyHeight,entranceCover} from '../../src/works/rainCover.js'
import {shoreline} from '../../src/works/bounds.js'
import {pumpInterior} from '../../src/works/yardstick.js'
const w=768,h=1280,step=1/16
const samples=new Float32Array(w*h)
let count=0,inside=0
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 const x=(i+.5-w*.5)*step,z=(j+.5-h*.5)*step
 const hi=canopyHeight(x,z)
 const k=w*j+i
 samples[k]=hi
 if(hi>1)count++
 if(pumpInterior({x:x+shoreline.x,y:shoreline.y+1.6,z:z+shoreline.z})){
   inside++
   assert(hi>1.6,[x,z,hi].join())
 }
}
for(const [x,z,y,covered] of [
 [4.73,26.33,1.74,true],[1.01,26.68,4.21,true],[8.53,28.34,4.944,true],
 [4.73,28.55,4.961,false],[4.73,28.65,1.74,false],[8.61,26.86,2.23,false],
 [4.73,26.31,5.22,false],[4.73,28.395,5.05,false],
]){
 const p={x:shoreline.x+x,y:shoreline.y+y,z:shoreline.z+z}
 assert.equal(entranceCover(p)!==null,covered)
 assert.equal(pumpInterior(p),covered)
 assert.equal(y<canopyHeight(x,z),covered)
}
const survey=Buffer.from(samples.buffer).toString('base64')
const stats=await lab(page=>page.evaluate(({shelter,survey,w,h,shoreline})=>{
 const {activate,gl}=lab
 const set=activate(shelter+`
 uniform highp sampler2D survey;
 uniform vec3 base;
 void main(){
   vec2 xz=(gl_FragCoord.xy-vec2(384.,640.))*.0625;
   float y=texelFetch(survey,ivec2(gl_FragCoord.xy),0).r;
   vec3 eye=base+vec3(xz.x,y>0.?y:2.73,xz.y);
   bool low=belowPlant(eye-vec3(0.,.001,0.));
   bool high=belowPlant(eye+vec3(0.,.001,0.));
   bool pit=belowPlant(base+vec3(xz.x,-.731,xz.y));
   bool mid=belowPlant(base+vec3(xz.x,1.61,xz.y));
   result=vec4(low!=(y>0.)?1.:0.,high?1.:0.,pit!=(y>0.)?1.:0.,mid!=(y>0.)?1.:0.);
 }`)
 const bytes=Uint8Array.from(atob(survey),t=>t.charCodeAt(0))
 gl.canvas.width=w;gl.canvas.height=h;gl.viewport(0,0,w,h)
 gl.uniform3f(set('base'),shoreline.x,shoreline.y,shoreline.z)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,w,h,0,gl.RED,gl.FLOAT,new Float32Array(bytes.buffer))
 // The browser's default target may not have an alpha channel.
 const fbo=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
 const color=gl.createRenderbuffer()
 gl.bindRenderbuffer(gl.RENDERBUFFER,color)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color)
 gl.drawArrays(gl.TRIANGLES,0,3)
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
 const mismatch=[0,0,0,0],example=[]
 for(let i=0;i<bytes.length;i++)if(bytes[i]!==0){
  mismatch[i%4]++
  if(example.length<12)example.push([((i>>2)%w+.5-w/2)/16,(Math.floor(i/4/w)+.5-h/2)/16,i%4])
 }
 return {error:gl.getError(),mismatch,example}
},{shelter,survey,w,h,shoreline}))
console.log({sites:w*h,cases:w*h*4,count,inside,...stats})
assert.equal(stats.error,0)
assert.deepEqual(stats.mismatch,[0,0,0,0])
