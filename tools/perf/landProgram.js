// Isolate the real generated terrain fragment on a 16 x 16 test triangle
// to distinguish first draw compiler cost from raster cost in software.
import {readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import assert from 'node:assert/strict'
import {shaderLibrary} from '../../src/shaderLibrary.js'
const [profile='wallQ',plan='9,3',label='firstLand']=process.argv.slice(2)
assert(/^[\w-]+$/.test(profile)&&/^[\w-]+$/.test(label))
const dir='qa/works/tmp/profiling'
const vertex=`#version 300 es
precision highp float;
out vec3 vPos;
out float depth;
out vec2 uvw,terr;
void main(){
 vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 vPos=vec3(q.x,-1.7,-21.+q.y);
 uvw=vPos.xz;
 terr=vec2(1.+q.x,.47);
 depth=22.-q.y;
 gl_Position=vec4(q,.5,1.);
}`
function program(name){
 let [id,...flags]=name.split('-')
 assert(/^\d+$/.test(id))
 const code=readFileSync(dir+'/'+profile+'/'+id+'.glsl','utf8')
 assert(code.includes('varying vec2 terr;'))
 let s=code
 for(let f of flags){
   if(f==='loop'){
     s=s.replace(/^(\s*precision highp float;)/m,'$1\nuniform highp int meridianMaxProbe;')
     s=s.replace(/for\(int (\w+)=0;\1<(\d+);/g,'for(int $1=0;$1<min($2,meridianMaxProbe);')
   }else if(f==='count'||f==='sole'){
     s=s.replace(/for\(int (\w+)=0;\1<(\d+);\1\+\+\)\{\s*if\(\1>=(\w+)\)break;/g,
       (line,i,n,key)=>f==='sole'&&key!=='shoeCount'?line:'for(int '+i+'=0;'+i+'<min('+n+','+key+');'+i+'++){')
   }else if(f==='reach'){
     s=s.replace('i<13;i++){','i<min(13,1+int(reach/23.5));i++){')
   }else if(f==='far'){
     s=s.slice(0,s.indexOf('void main()'))+`
void main(){
 vec2 p=uvw+eye.xz;
 if(abs(p.x)>.5*C)p.x-=sign(p.x)*C;
 float d=length(vPos);
 vec3 ray=normalize(vPos);
 vec3 normal=normalize(cross(dFdx(vPos),dFdy(vPos)));
 if(dot(normal,ray)>0.)normal=-normal;
 vec2 r=roads(p),waypoint=pavement(p);
 vec3 survey=aerial(p);
 vec3 clumps=canopyUV(p);
 vec2 detail=elevation(p);
 float indirect=townShade(p,r,d);
 finish(atmos(min(civilShade(p,detail.x,d),min(indirect,linenShade(vPos)))*distantLand(p,detail,r,waypoint,survey,clumps,normal,ray,d)+nightRoutes(p,r,waypoint,detail.x,d),vPos),1.);
}`
     s=shaderLibrary(s)('')
   }else if(f==='strip')s=shaderLibrary(s)('')
   else throw Error(f)
 }
 return s
}
process.env.MERIDIAN_MESA??='1'
const flags=launchOptions()
flags.args=flags.args.filter(a=>!['--no-sandbox','--disable-dev-shm-usage'].includes(a))
flags.env.MESA_SHADER_CACHE_MAX_SIZE='120M'
const browser=await chromium.launch(flags)
const log=[]
try{
 const page=await browser.newPage()
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,248))})
 for(const test of plan.split(',')){
   const code=program(test)
   const result=await page.evaluate(({code,vertex})=>{
     const cv=document.createElement('canvas')
     cv.width=cv.height=16
     const gl=cv.getContext('webgl2',{antialias:false})
     const p=gl.createProgram(),start=performance.now()
     for(let [src,type] of [[vertex,gl.VERTEX_SHADER],[code,gl.FRAGMENT_SHADER]]){
       const stage=gl.createShader(type)
       gl.shaderSource(stage,src)
       gl.compileShader(stage)
       gl.attachShader(p,stage)
       if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage))
     }
     gl.linkProgram(p)
     if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
     gl.useProgram(p)
     const linked=performance.now()-start
     gl.uniform1i(gl.getUniformLocation(p,'meridianMaxProbe'),128)
     gl.uniform1i(gl.getUniformLocation(p,'cloudNoise'),1)
     gl.uniform3f(gl.getUniformLocation(p,'eye'),43,4.7,-25811)
     gl.uniform3f(gl.getUniformLocation(p,'sun'),.68,.67,.23)
     for(let t of [0,1]){
       gl.activeTexture(gl.TEXTURE0+t)
       const target=t?gl.TEXTURE_3D:gl.TEXTURE_2D
       gl.bindTexture(target,gl.createTexture())
       gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
       if(t)gl.texStorage3D(target,1,gl.RGBA8,16,16,16)
       else gl.texStorage2D(target,1,gl.RGBA8,16,16)
     }
     const buf=new Uint8Array(4)
     const times=[]
     for(let i=0;i<3;i++){
       const from=performance.now()
       gl.drawArrays(gl.TRIANGLES,0,3)
       gl.readPixels(7,7,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf)
       times.push(Math.round(performance.now()-from))
     }
     const error=gl.getError()
     const lost=gl.isContextLost()
     gl.getExtension('WEBGL_lose_context').loseContext()
     return {linked:Math.round(linked),times,error,lost,rgba:[...buf]}
   },{code,vertex})
   const row={test,size:code.length,...result}
   console.log(JSON.stringify(row))
   log.push(row)
   writeFileSync(dir+'/'+label+'.json',JSON.stringify(log,null,1))
   assert(!row.error&&!row.lost)
 }
}finally{await browser.close()}
