// Probe the curved, twisted blades across the architectural openings
// using the actual positions returned by the game's vertex program.
import {chromium} from 'playwright'
import {launchOptions} from '../../chromium.js'
import {propagate} from '../../../src/works/propagate.js'
import {windowGroups} from '../../../src/works/sight.js'
import {verdure} from '../../../src/works/growth.js'
import {hedgeGeometry,leafProjector} from '../../../src/works/leaves.js'
import {contours} from '../../../src/works/venation.js'
import {bloom} from '../../../src/works/arum.js'
import {copperhouse} from '../../../src/works/copperhouse.js'
import {Casting,stride} from '../../../src/works/casting.js'
import {writeFileSync,writeSync,openSync,closeSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const flags=launchOptions()
flags.args=flags.args.filter(a=>!['--no-sandbox','--disable-dev-shm-usage'].includes(a))
const save=process.argv.includes('--contacts')
const raw=process.argv.includes('--raw')
const plants=new Casting()
propagate(plants,raw?[]:undefined)
const garden=plants.finish()
const parts=windowGroups(verdure(garden)).filter(p=>p.options.canopy)
const set=new Set(parts.map(p=>p.name))
assert.equal(set.size,parts.length)
const base=hedgeGeometry(parts[0])
const rows=parts.flatMap(p=>Array.from(p.data))
const count=rows.length/16
const vs=`#version 300 es
precision highp float;
in vec3 position;
uniform float clock;
out vec3 probe;
${leafProjector.replaceAll('attribute ','in ')}
void main(){
 vec3 normal=vec3(.0,.0,1.);
 probe=bladePoint(normal);
 gl_Position=vec4(probe,1.);
}`
const browser=await chromium.launch(flags)
try{
 const page=await browser.newPage()
 const file='qa/works/tmp/flora/contacts.raw'
 let handle=null
 const poses=[0,2.231,4.33,6.21,10.875,21.31]
 if(save){
   handle=openSync(file,'w')
   const put=a=>writeSync(handle,Buffer.from(a.buffer,a.byteOffset,a.byteLength))
   const build=fn=>{
     const g=new Casting()
     fn(g)
     const a=g.finish().find(p=>p.count>0)
     const xyz=new Float32Array(a.count*12)
     for(let i=0;i<xyz.length;i++)xyz[i]=a.data[Math.floor(i/3)*stride+i%3]
     return xyz
   }
   const bracts=build(g=>bloom(g,raw?[]:undefined))
   const fixture=build(copperhouse)
   put(new Uint32Array([count,poses.length,bracts.length/12,fixture.length/12]))
   put(bracts);put(fixture);put(new Float32Array(rows))
   await page.exposeFunction('dump',s=>writeSync(handle,Buffer.from(s,'base64')))
 }
 const result=await page.evaluate(async({vs,rows,count,profiles,points,save,poses})=>{
   const canvas=document.createElement('canvas')
   const gl=canvas.getContext('webgl2')
   const prog=gl.createProgram()
   const compile=(type,src)=>{
     const s=gl.createShader(type)
     gl.shaderSource(s,src);gl.compileShader(s)
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
     gl.attachShader(prog,s)
   }
   compile(gl.VERTEX_SHADER,vs)
   compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 col;void main(){col=vec4(1.);}')
   gl.transformFeedbackVaryings(prog,['probe'],gl.INTERLEAVED_ATTRIBS)
   gl.linkProgram(prog)
   if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
   gl.useProgram(prog)
   const atlas=gl.createTexture()
   gl.bindTexture(gl.TEXTURE_2D,atlas)
   for(let key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,34,36,0,gl.RGBA,gl.FLOAT,new Float32Array(profiles))
   const put=(a,n,key,stride=0,offset=0)=>{
     const slot=gl.getAttribLocation(prog,key)
     const data=gl.createBuffer()
     gl.bindBuffer(gl.ARRAY_BUFFER,data)
     gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW)
     gl.enableVertexAttribArray(slot)
     gl.vertexAttribPointer(slot,n,gl.FLOAT,false,stride,offset)
     gl.vertexAttribDivisor(slot,stride?1:0)
   }
   put(points,3,'position')
   for(const [i,k] of ['leafRoot','leafAxis','leafGuide','leafTint'].entries())put(rows,4,k,64,i*16)
   const f=gl.createBuffer()
   const out=new Float32Array(count*points.length)
   gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,f)
   gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.STREAM_READ)
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,f)
   gl.enable(gl.RASTERIZER_DISCARD)
   let edge=0,lo=100,hi=-100,close=100,tally=0
   const collisions={},passage={},bad=[],obstructions=[]
   for(let time of poses){
     gl.uniform1f(gl.getUniformLocation(prog,'clock'),time)
     gl.beginTransformFeedback(gl.POINTS)
     gl.drawArraysInstanced(gl.POINTS,0,points.length/3,count)
     gl.endTransformFeedback()
     gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out)
     if(save){
       const image=new Blob([out])
       for(let i=0;i<image.size;i+=1572864){
          const bytes=await new Promise(resolve=>{
             const r=new FileReader()
             r.onload=()=>resolve(r.result.split(',')[1])
             r.readAsDataURL(image.slice(i,i+1572864))
          })
          await window.dump(bytes)
       }
     }
     const error=gl.getError()
     if(error!==gl.NO_ERROR)throw Error('GL '+error)
     for(let i=0;i<out.length;i+=3){
        const x=out[i],y=out[i+1],z=out[i+2]
        tally++
        if(!Number.isFinite(x+y+z))throw Error('NaN')
        if(y<lo)lo=y
        if(y>hi)hi=y
        if(x>edge)edge=x
        if(y<2.04&&x<close)close=x
        const w=Math.abs(z-Math.round(z/7.2)*7.2)
        const wall=w>3.077?10.001:w>2.409?10.353:y<2.003?10.414:10.81
        const id=Math.floor(i/points.length)
        if(x>wall||y<.003){
           collisions[id]=(collisions[id]||0)+1
           if(collisions[id]===1)bad.push({id,root:rows.slice(id*16,id*16+4),x,y,z,wall})
        }
        if(y<2.122&&x<7.693){
           passage[id]=(passage[id]||0)+1
           if(passage[id]===1)obstructions.push({id,x,y,z})
        }
     }
   }
   return {count,tally,edge,lo,hi,close,bad,obstructions}
 },{vs,rows,count,save,poses,profiles:Array.from(contours),points:Array.from(base.attributes.position.array)})
 if(handle!==null)closeSync(handle)
 writeFileSync('qa/works/tmp/foliage.json',JSON.stringify(result,null,1))
 const {bad,obstructions,...summary}=result
 console.log({...summary,bad:bad.length,passage:obstructions.length})
 if(bad.length||obstructions.length)console.log('first',bad[0],obstructions[0])
 if(process.argv.includes('--strict'))assert.equal(bad.length+obstructions.length,0)
}finally{await browser.close()}
