import {strict as assert} from 'node:assert'
import {lab} from './harness.js'
import {ringSource,Shower,impactAt,impactTime,around,spacing} from '../../src/valley/cloudburst.js'
import {smooth,C,rng} from '../../src/land.js'
const {abs,max,min,floor,cos,sin,round,fround}=Math
const terrain=(x,z)=>(sin(x*.007)+cos(z*.01)+2.1)*109
const rain=new Shower(),n=rain.side,tmp={}
let next=0,scroll=0,bad=0,all=0,prev
for(let i=0;i<1011;i++){
 const speed=i<600?16:40
 const x=312+speed*sin(i*.09),z=-25180.4-.51*i+speed*cos(i*.075)
 const moved=rain.update(x,z,terrain)
 const u=rain.firstX,v=rain.firstZ
 const wanted=n*n-(prev?max(0,n-abs(u-prev[0]))*max(0,n-abs(v-prev[1])):0)
 assert.equal(moved,wanted)
 scroll+=moved
 prev=[u,v]
 const p=rain.anchors
 for(let j=0;j<p.length;j+=4){
    const a=floor(p[j]/spacing),b=floor(p[j+2]/spacing)
    const s=impactAt(a,b,tmp)
    const y=terrain(s.x,s.z)
    if(a<u||a>=u+n||b<v||b>=v+n||p[j]!==s.drawX||p[j+2]!==s.drawZ||p[j+3]!==s.seed||p[j+1]!==fround(y>422?-1000:y))bad++
    all++
 }
}
assert.equal(bad,0)
const rand=rng(97531)
const m=262144
const block=new Float32Array(m*8),ages=new Float32Array(m)
for(let i=0,j=0;i<m;i++,j+=8){
  const x=floor((rand()-.5)*around),z=floor((rand()-.5)*100000/spacing)
  const p=impactAt(x,z,tmp)
  const scale=impactAt(x+around,z,{})
  assert(abs(scale.x-p.x-C)<1e-9&&p.seed===scale.seed)
  const time=i%4===0?fround(rand()*260000):i%4===1?i/256:i%4===2?i%8===2?4096:0:fround(rand()*316)
  const {age,gate}=impactTime(p.seed,time)
  ages[i]=age
  const a=fround(rand())
  block.set([x,z,time,a,p.drawX,p.drawZ,p.seed,smooth(0,.131,1.131*a-gate)],j)
}
const stats=await lab(page=>page.evaluate(({src,count,data,expected})=>{
 const {gl:g}=lab,bytes=Uint8Array.from(atob(data),v=>v.charCodeAt(0))
 const input=new Float32Array(bytes.buffer)
 const ages=new Float32Array(Uint8Array.from(atob(expected),v=>v.charCodeAt(0)).buffer)
 const pipe=g.createProgram()
 for(let [type,stage] of [[g.VERTEX_SHADER,`
 layout(location=0) in vec4 corners;
 layout(location=1) in vec4 reference;
 flat out vec4 first;
 flat out vec4 second;
 vec4 rainAir;
 float clock;
 ${src}
 void main(){
   clock=corners.z;
   rainAir.x=corners.w;
   vec3 q=sprayCell(ivec2(corners.xy));
   vec2 event=splashTime(q.z);
   first=vec4(q,event.x);
   vec3 ring=raindropRing(q.xy+vec2(.166*sqrt(event.x),.0),1.);
   second=vec4(ring,event.y);
   gl_Position=vec4(0.,0.,0.,1.);
 }`],[g.FRAGMENT_SHADER,'out vec4 color;void main(){color=vec4(1.);}']]){
    const shader=g.createShader(type)
    g.shaderSource(shader,'#version 300 es\nprecision highp float;precision highp int;const vec3 eye=vec3(0.);\n'+stage)
    g.compileShader(shader)
    if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
    g.attachShader(pipe,shader)
 }
 g.transformFeedbackVaryings(pipe,['first','second'],g.INTERLEAVED_ATTRIBS)
 g.linkProgram(pipe)
 if(!g.getProgramParameter(pipe,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pipe))
 g.useProgram(pipe)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,bytes,g.STATIC_DRAW)
 for(let i=0;i<2;i++){
    g.enableVertexAttribArray(i)
    g.vertexAttribPointer(i,4,g.FLOAT,false,32,16*i)
 }
 const out=g.createBuffer()
 g.bindBuffer(g.TRANSFORM_FEEDBACK_BUFFER,out)
 g.bufferData(g.TRANSFORM_FEEDBACK_BUFFER,bytes.byteLength,g.STREAM_READ)
 g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,out)
 g.enable(g.RASTERIZER_DISCARD)
 g.beginTransformFeedback(g.POINTS)
 g.drawArrays(g.POINTS,0,count)
 g.endTransformFeedback()
 g.disable(g.RASTERIZER_DISCARD)
 const obs=new Float32Array(input.length)
 g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER,0,obs)
 let seed=0,off=0,diff=0,dt=0,gate=0,hits=0,weak=0,wrong=0
 const {max,abs}=Math
 for(let j=0;j<obs.length;j+=8){
   let d=max(abs(obs[j]-input[j+4]),abs(obs[j+1]-input[j+5]))
   if(d>0)diff++
   off=max(off,d)
   let r=input[j+6],age=ages[j>>3]
   if(obs[j+2]!==r)seed++
   let e=abs(obs[j+3]-age)
   if(e>.001)wrong++
   dt=max(dt,e)
   gate=max(gate,abs(obs[j+7]-input[j+7]))
   if(obs[j+7]>.85&&obs[j+3]<.2){
     hits++
     if(obs[j+6]<.031)weak++
   }
 }
 return {seed,off,diff,dt,gate,hits,weak,wrong,error:g.getError()}
},{src:ringSource,count:m,expected:Buffer.from(ages.buffer).toString('base64'),data:Buffer.from(block.buffer).toString('base64')}))
console.log({scroll,all,bad,loaded:scroll/all,sites:m,...stats})
assert.equal(stats.error,0)
assert.equal(stats.seed+stats.weak,0)
assert(stats.hits>32768)
assert(stats.off<=.00390625&&stats.dt<.00001&&stats.gate<.0001)
