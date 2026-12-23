// Generate (optional) and certify the physical depth sheet. Running
// without arguments only reads the release asset. --compare verifies
// a local build against the shipped Linux/GCC 14 reference.
// Requires ffmpeg with WebP. Generation needs a C++20 compiler.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {workSurface} from '../../src/works/light.js'
import {fractureField} from '../../src/works/fractureField.js'
import {lab} from '../valley/harness.js'
const file='assets/fractures.webp'
const side=960,pitch=240,margin=8,wide=224
const argumentsSet=new Set(process.argv.slice(2))
const write=argumentsSet.has('--generate')
let made
const run=(bin,args,input)=>execFileSync(bin,args,{input,maxBuffer:8*1024*1024})
if(write||argumentsSet.has('--compare')){
 mkdirSync('qa/lab',{recursive:true})
 run(process.env.CXX||'g++',['-std=c++20','-Wall','-Wextra','-O3','tools/works/fractures.cpp','-o','qa/lab/fractures'])
 made=run('qa/lab/fractures',[])
 assert.equal(made.length,side*side*3)
 if(write){
   const output=run('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','960x960','-i','pipe:0','-frames:v','1','-c:v','libwebp','-lossless','1','-compression_level','5','-f','webp','pipe:1'],made)
   assert(output.length<200000)
   writeFileSync(file,output)
 }
}
const sheet=run('ffmpeg',['-v','error','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'])
assert.equal(sheet.length,side*side*3)
if(made)assert(made.equals(sheet),'different relief, use GCC 14.2 x86_64 for the reference')
const hash=x=>createHash('sha256').update(x).digest('hex')
const unique=new Set()
let border=0,count=0,depth=0,maximum=0,diff=0,terms=0
const metrics=[]
for(let j=0;j<4;j++)for(let i=0;i<4;i++){
 const at=(x,y)=>3*(pitch*i+x+(pitch*j+y)*side)
 const clamp=k=>Math.max(margin,Math.min(pitch-margin-1,k))
 const z=(x,y)=>sheet[at(clamp(x),clamp(y))+2]*12/255
 const tile=Buffer.alloc(wide*wide)
 let peak=0,loss=0,n=0
 for(let y=0;y<pitch;y++)for(let x=0;x<pitch;x++){
   const pos=at(x,y)
   if(x!==clamp(x)||y!==clamp(y)){
     for(let c=0;c<3;c++)assert.equal(sheet[pos+c],sheet[at(clamp(x),clamp(y))+c])
     border++
     continue
   }
   tile[n++]=sheet[pos+2]
   const height=z(x,y)
   peak=Math.max(peak,height)
   if(height>.43)loss++
   depth+=height
   count++
   const sx=(z(x+1,y)-z(x-1,y))*wide/1000,sy=(z(x,y+1)-z(x,y-1))*wide/1000
   const m=.494*255/Math.hypot(1,sx,sy)
   const e=Math.hypot(sheet[pos]-128-sx*m,sheet[pos+1]-128-sy*m)
   maximum=Math.max(maximum,e)
   diff+=e**2
   terms+=2
   assert(Math.hypot(sheet[pos]-128,sheet[pos+1]-128)<127)
 }
 assert.equal(n,wide*wide)
 assert(peak>1&&loss/n>.003&&loss/n<.12)
 metrics.push(loss)
 unique.add(hash(tile))
}
assert.equal(unique.size,16)
assert.equal(count+border,side*side)
const sigma=Math.sqrt(diff/terms)
console.log({hash:hash(sheet),border,count,metrics,meanMillimetres:depth/count,maximum,sigma})
assert(sigma<.2&&maximum<2.3)
const start=workSurface.indexOf('float lim(float a)'),end=workSurface.indexOf('float detailSun(')
assert(start>=0&&end>start)
const common=workSurface.slice(start,end)
const shader=`
#define POLISHED
uniform highp sampler2DArray worksScan;
uniform float stepWidth, grazing;
${common}
${fractureField.replaceAll(',28.)',',0.)')}
void main(){
  vec2 uv=(gl_FragCoord.xy-vec2(384.,512.))*stepWidth;
  vec2 x=vec2(stepWidth,0.),y=vec2(0.,stepWidth);
  vec3 V=normalize(vec3(grazing,1.,-grazing*.49));
  vec3 normal=vec3(0.,1.,0.),albedo=vec3(.432,.347,.246);
  mat3 frame=mat3(1.,0.,0.,0.,0.,-1.,0.,1.,0.);
  float rough=.44,ao=.91;
  float hole=quarryLoss(uv,x,y,frame,V,.46,.87,1.,albedo,normal,rough,ao);
  vec3 hit=fissure(uv,x,y,V*frame,.513,1.);
  bool valid=all(lessThanEqual(abs(hit),vec3(1.01)))&&abs(length(normal)-1.)<.001
    &&ao>.06&&ao<=1.&&rough>.01&&rough<=1.&&hole>=0.&&hole<1.1
    &&all(greaterThanEqual(albedo,vec3(.0)))&&all(lessThan(albedo,vec3(1.)));
  result=vec4(valid?.0:1.,hit.b,hole,1.);
}`
const stats=await lab(page=>page.evaluate(async ({shader,image,side})=>{
 const {gl,activate}=lab
 const im=new Image()
 im.src='data:image/webp;base64,'+image
 await im.decode()
 const loc=activate(shader),target=gl.TEXTURE_2D_ARRAY
 gl.bindTexture(target,gl.createTexture())
 gl.texImage3D(target,0,gl.RGBA8,side,side,1,0,gl.RGBA,gl.UNSIGNED_BYTE,im)
 gl.generateMipmap(target)
 gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 const w=768,h=1024
 gl.canvas.width=w;gl.canvas.height=h
 gl.viewport(0,0,w,h)
 const pixels=new Uint8Array(w*h*4)
 const metrics=[]
 for(let [pitch,grazing] of [[.002,1.],[.004,9.],[.009,3.3],[.027,2.],[.05,5.3],[.129,5.1]]){
    gl.uniform1f(loc('stepWidth'),pitch)
    gl.uniform1f(loc('grazing'),grazing)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    let invalid=0,integral=0,raw=0,spots=0,n=0
    for(let j=0;j<pixels.length;j+=4){
       if(pixels[j])invalid++
       integral+=pixels[j+2]/255
       if(pixels[j+1]>3)raw++
       if(pixels[j+2]>3)spots++
       n++
    }
    const error=gl.getError()
    metrics.push({pitch,grazing,integral,n,raw,spots,invalid,error})
 }
 return metrics
},{shader,side,image:readFileSync(file).toString('base64')}))
console.table(stats)
for(let {pitch,n,raw,spots,invalid,error,integral} of stats){
 assert.equal(error,0)
 assert.equal(invalid,0)
 if(pitch>.128)assert.equal(integral+raw+spots,0)
 else{
   assert(raw>.001*n&&raw<.18*n)
   assert(spots>0&&spots<raw)
 }
}
