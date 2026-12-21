// Small isolated WebGL2 programs for the look-development loop. Identical
// shaders are also tested in the complete game with the scene's real depth,
// camera, navigation and accumulated lighting, using compare.js.
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import assert from 'node:assert/strict'

export async function lab(render){
 process.env.MERIDIAN_MESA ??= '1'
 const flags=launchOptions()
 flags.args=flags.args.filter(a=>!['--no-sandbox','--disable-dev-shm-usage'].includes(a))
 const browser=await chromium.launch(flags)
 try{
  const page=await browser.newPage()
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.evaluate(()=>{
   const c=document.createElement('canvas')
   const gl=c.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false,alpha:false})
   const compile=(type,text)=>{
    const shader=gl.createShader(type)
    gl.shaderSource(shader,text)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader))
    return shader
   }
   const preamble='#version 300 es\nprecision highp float;\nprecision highp int;\n'
   const vertex=compile(gl.VERTEX_SHADER,preamble+`out vec2 st;
     void main(){
      vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      st=pos;
      gl_Position=vec4(2.*pos-1.,0.,1.);
     }`)
   const activate=(shader)=>{
    const fragment=compile(gl.FRAGMENT_SHADER,preamble+'#define varying in\n#define texture2D texture\n#define gl_FragColor result\nout highp vec4 result;\n'+shader)
    const program=gl.createProgram()
    gl.attachShader(program,vertex)
    gl.attachShader(program,fragment)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    return (name)=>gl.getUniformLocation(program,name)
   }
   const shot=(width,height)=>{
    c.width=width;c.height=height
    gl.viewport(0,0,width,height)
    gl.drawArrays(gl.TRIANGLES,0,3)
    const image=c.toDataURL('image/jpeg',.983).slice(23)
    if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('GL state invalid')
    return image
   }
   globalThis.lab={gl,activate,shot}
  })
  const ret=await render(page)
  assert.deepEqual(errors,[])
  return ret
 }finally{await browser.close()}
}
