import assert from 'node:assert/strict'
import {drains,conditions} from '../../src/works/conductors.js'
import {dischargeMesh,spoutVertex,spoutFragment,eject} from '../../src/works/spout.js'
import {lab} from '../valley/harness.js'
const {abs,sqrt,PI,acos,min,max,hypot}=Math
let m=0,err=0,clear=1,volume=0,pieces=0,drops=0,peak=0
const c={}
for(const d of drains)for(let k=0;k<=128;k++){
 const t=k*11.713
 let before=0
 for(let r=0;r<=256;r++){
   const rain=r/256
   conditions(t,rain,rain,d,c)
   assert(c.flux>=before)
   before=c.flux;volume=max(volume,before)
   assert(c.flight>0&&c.chord<=d.bore&&c.chord>=0)
   const h=c.chord,a=d.bore-h
   const A=d.kind===0?d.bore**2*acos(a/d.bore)-a*sqrt(d.bore**2-a*a):PI*h*h
   const flow=c.velocity*A
   if(r>0)err=max(err,abs(flow/c.flux-1))
   else assert.equal(c.flux,0)
   const y=c.Y+c.flight*(c.vy-4.905*c.flight)
   assert(abs(y-d.grate)<1e-8)
   assert(abs(hypot(c.vy-9.81*c.flight,c.vz)-c.speed)<1e-9)
   clear=min(clear,d.depth*.5-abs(d.shoe-c.hit)-h)
   m++
 }
}
assert(err<.003&&clear>.014)
for(let i=0;i<3;i++){
 const mesh=dischargeMesh(i)
 assert(mesh.geometry.index.array.every(k=>k<mesh.geometry.attributes.position.count))
 const val=mesh.discharge.value
 for(const d of drains)for(let n=0;n<=300;n++){
   const eye={x:d.x+.89*Math.cos(n),y:.298,z:d.z+1.6*Math.sin(n*.8)}
   const t=n/37,r=n/300
   mesh.update(eye,t,r,r)
   const stream=mesh.gauges[d.i]
   const active=mesh.gauges.filter(x=>x.live)
   assert.equal(val[4*d.i+3]>.0,stream.live)
   if(r===0){assert.equal(mesh.geometry.drawRange.count,0);continue}
   if(r>.01)assert(active.length>0)
   const chunk=()=>{const result=[]
      eject((...v)=>result.push(...v),eye,t,mesh.gauges,[21,15,10][i])
      return result
   }
   const first=chunk()
   assert.deepEqual(first,chunk())
   assert(first.every(Number.isFinite))
   for(let j=0;j<first.length;j+=8){
      const [x,y,z,h]=first.slice(j,j+4)
      assert(h>0&&y>=.0&&y<.259&&Math.abs(x-d.x)<9&&Math.abs(z-d.z)<9)
   }
   peak=max(peak,first.length/8)
   pieces++;drops+=first.length/8
 }
}
const geometry=dischargeMesh().geometry
const points=geometry.attributes.position.array
const trials=[];let q=0
for(let k=1;k<=48;k++){
 const time=k*6.137
 let state=[]
 for(const d of drains){
   conditions(time,k/48,k/48,d,c)
   state.push(c.velocity,c.chord,c.flight,c.gain)
   q++
 }
 trials.push({time,state})
}
// Compile the drawing pair and capture the surface immediately before
// projection. Check both halves of the lip and their joined edges at
// every station along the trajectory for all flow states.
const stats=await lab(page=>page.evaluate(({drains,vertex,fragment,trials,bytes})=>{
 const {gl:g}=lab
 const points=new Float32Array(Uint8Array.from(atob(bytes),v=>v.charCodeAt(0)).buffer)
 const count=points.length/3
 const common='#version 300 es\nprecision highp float;precision highp int;uniform float clock;\n'
 const v=common+`#define varying out
 layout(location=0) in vec3 position;
 const vec3 eye=vec3(0.);
 const float R=15000.;
 out vec3 vPos;
 const mat4 viewMatrix=mat4(1.),projectionMatrix=mat4(1.);
 float depth;
 void placeDepth(){}
 `+vertex
 const f=common+`#define varying in
 out vec4 color;
 in vec3 vPos;
 const vec3 lampPower=vec3(.3);
 uniform vec3 sun;
 uniform float day,gold,storm;
 vec3 photometric(vec3 p){return vec3(.0);}
 void finish(vec3 c,float a){color=vec4(c,a);}
 `+fragment
 const prog=g.createProgram()
 for(let [type,text] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
    const shader=g.createShader(type)
    g.shaderSource(shader,text)
    g.compileShader(shader)
    if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
    g.attachShader(prog,shader)
 }
 g.transformFeedbackVaryings(prog,['fallPoint','fallNormal'],g.INTERLEAVED_ATTRIBS)
 g.linkProgram(prog)
 if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog))
 g.useProgram(prog)
 const at=n=>g.getUniformLocation(prog,n)
 for(const [i,n] of ['quaySun','toolSun','cloudNoise','basinImage'].entries())g.uniform1i(at(n),i)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,points,g.STATIC_DRAW)
 g.enableVertexAttribArray(0)
 g.vertexAttribPointer(0,3,g.FLOAT,false,12,0)
 const out=g.createBuffer()
 g.bindBuffer(g.TRANSFORM_FEEDBACK_BUFFER,out)
 g.bufferData(g.TRANSFORM_FEEDBACK_BUFFER,count*24,g.STREAM_READ)
 g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,out)
 g.enable(g.RASTERIZER_DISCARD)
 const obs=new Float32Array(count*6)
 let seam=0,errors=0,bore=0,worst=0,below=0,missed=0
 for(let {time,state} of trials){
   g.uniform4fv(at('discharge'),state)
   g.uniform1f(at('clock'),time)
   g.beginTransformFeedback(g.POINTS)
   g.drawArrays(g.POINTS,0,count)
   g.endTransformFeedback()
   g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER,0,obs)
   if(!obs.every(Number.isFinite))throw Error('nonfinite')
   const ends=new Map()
   for(let j=0;j<count;j++){
     const u=points[j*3],t=points[j*3+1],i=points[j*3+2]
     const d=drains[i],k=j*6
     const x=obs[k],y=obs[k+1],z=obs[k+2]
     const len=Math.hypot(obs[k+3],obs[k+4],obs[k+5])
     worst=Math.max(worst,Math.abs(1-len))
     if(u===Math.round(u)){
       const key=i+':'+t+':'+(u===0||u===3?0:u===1||u===2?1:2)
       if(!ends.has(key))ends.set(key,k)
       else {
         const b=ends.get(key)
         seam=Math.max(seam,Math.hypot(obs[b]-x,obs[b+1]-y,obs[b+2]-z))
         ends.delete(key)
       }
     }
     if(!t){
       const r=Math.hypot(x-d.X,y-d.Y,z-d.Z)
       bore=Math.max(bore,r-d.bore)
     }
     if(t>1.23){
       below=Math.max(below,y-d.grate)
       if(Math.abs(x-d.x)>.5*d.width||Math.abs(z-d.shoe)>.5*d.depth)missed++
     }
   }
   errors+=ends.size
 }
 g.disable(g.RASTERIZER_DISCARD)
 return {count:count*trials.length,seam,bore,errors,worst,below,missed,error:g.getError()}
},{drains,vertex:spoutVertex,fragment:spoutFragment,trials,bytes:Buffer.from(points.buffer).toString('base64')}))
console.log({m,err,clear,volume,pieces,drops,peak,q,...stats})
assert.equal(stats.error+stats.errors+stats.missed,0)
assert(stats.seam<.000001&&stats.worst<.000001&&stats.bore<.00002)
assert(stats.below<.002)
