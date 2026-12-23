// Verify the production edge projection, including the vertex ID for
// each corner of a tapered ashlar. Compare transform feedback against
// the original UVs and the perpendicular distance to each line in 3D.
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {construct} from '../../src/works/design.js'
import {stockRoom} from '../../src/works/locker.js'
import {windowGroups} from '../../src/works/sight.js'
import {verdure} from '../../src/works/growth.js'
import {parcelLight} from '../../src/works/charts.js'
import {sheet} from '../../src/works/sheet.js'
import {parcelSections} from '../../src/works/partition.js'
import {forge} from '../../src/works/forge.js'
import {stride,cross,sub,mag} from '../../src/works/casting.js'
import {dressStone,stoneProjection,sizing} from '../../src/works/arris.js'
import {lab} from '../valley/harness.js'
const file=readFileSync('assets/rigging.dat')
const objects=construct().concat(stockRoom(new Uint16Array(file.buffer,file.byteOffset,file.byteLength/2)))
const budget=parcelLight(objects,sheet.size,sheet.density)
assert.equal(budget.area,sheet.area)
const source=[],expected=[]
let count=0,batches=0,hidden=0,short=Infinity,long=0,ms=0,active=0,measured=0
for(const part of windowGroups(verdure(objects))){
 if(part.options.leaf)continue
 parcelSections(part)
 const stream=forge(part),{data:p,ink}=stream
 const original=part.data,stats={}
 const t=performance.now()
 const marked=dressStone(stream,part.options,stats)
 ms+=performance.now()-t
 if(marked)batches++
 count+=marked
 let found=0
 const at=(k)=>[p[k],p[k+1],p[k+2]]
 for(let j=0;j<ink.length/4;j++){
    const i=j*7,h=j*stride
    measured++
    assert(p[i]===original[h]&&p[i+1]===original[h+1]&&p[i+2]===original[h+2]&&
           p[i+5]===original[h+12]&&p[i+6]===original[h+13])
    const mat=ink[j*4+3]
    if(p[i+3]<128||!sizing[mat]||part.options.custody){
       assert.equal(p[i+3],original[h+6])
       assert.equal(p[i+4],original[h+7])
       continue
    }
    if(!(j&3))found++
    const pos=at(i),base=i-7*(j&3)
    const bits=Math.floor(p[i+4]/64)
    assert(bits>=0&&bits<=15)
    assert.equal(bits,Math.floor(p[base+4]/64))
    source.push(...pos,p[i+3],p[i+4],mat)
    expected.push(original[h+6],original[h+7])
    for(let m=0;m<4;m++){
       if((bits>>m)&1){
          expected.push(120)
          hidden++
       }else{
          const a=at(base+m*7),b=at(base+((m+1)&3)*7),dir=sub(b,a)
          const d=mag(cross(dir,sub(pos,a)))/mag(dir)
          expected.push(d)
          if(d>.00001)short=Math.min(short,d)
          long=Math.max(long,d)
          active++
       }
    }
 }
 assert.equal(found,marked)
 if(marked)assert.equal(dressStone(stream,part.options),0)
}
assert.equal(source.length,expected.length)
assert.equal(count*24,source.length)
assert(count>17000&&measured>3000000)
console.log({count,batches,hidden:hidden/4,active:active/4,short,long,measured,ms})
const point=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 position;
layout(location=1) in vec2 uv;
layout(location=2) in float id;
out vec2 scan;
out vec4 setbacks;
void main(){
 vec4 wTex=vec4(uv,0.,0.);
 vec4 pigment=vec4(1.,1.,1.,id);
 ${stoneProjection}
 scan=wTex.xy;
 gl_Position=vec4(0.,0.,0.,1.);
}`
const base64=v=>Buffer.from(new Float32Array(v).buffer).toString('base64')
const stats=await lab(page=>page.evaluate(({point,src,ref})=>{
 const {gl:g}=lab
 const program=g.createProgram()
 function load(kind,code){
    const s=g.createShader(kind)
    g.shaderSource(s,code)
    g.compileShader(s)
    if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s))
    g.attachShader(program,s)
 }
 load(g.VERTEX_SHADER,point)
 load(g.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 col;void main(){col=vec4(1.);}')
 g.transformFeedbackVaryings(program,['scan','setbacks'],g.INTERLEAVED_ATTRIBS)
 g.linkProgram(program)
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
 g.useProgram(program)
 const floats=s=>new Float32Array(Uint8Array.from(atob(s),ch=>ch.charCodeAt(0)).buffer)
 const data=floats(src),reference=floats(ref)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW)
 for(const [index,size,first] of [[0,3,0],[1,2,3],[2,1,5]]){
    g.enableVertexAttribArray(index)
    g.vertexAttribPointer(index,size,g.FLOAT,false,24,first*4)
 }
 const out=g.createBuffer()
 g.bindBuffer(g.TRANSFORM_FEEDBACK_BUFFER,out)
 g.bufferData(g.TRANSFORM_FEEDBACK_BUFFER,reference.byteLength,g.STREAM_READ)
 g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,out)
 g.enable(g.RASTERIZER_DISCARD)
 g.beginTransformFeedback(g.POINTS)
 g.drawArrays(g.POINTS,0,data.length/6)
 g.endTransformFeedback()
 g.disable(g.RASTERIZER_DISCARD)
 const got=new Float32Array(data.length)
 g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER,0,got)
 let worstEdge=0,worstScan=0
 for(let i=0;i<data.length;i++){
    const error=Math.abs(got[i]-reference[i])
    if(i%6<2)worstScan=Math.max(worstScan,error)
    else worstEdge=Math.max(worstEdge,error)
 }
 return {worstEdge,worstScan,values:data.length,error:g.getError()}
},{point,src:base64(source),ref:base64(expected)}))
console.log(stats)
assert.equal(stats.error,0)
assert(stats.worstScan<.00002&&stats.worstEdge<.00011)
