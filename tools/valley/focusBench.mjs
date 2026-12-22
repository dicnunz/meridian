// Exercise both complete realtime lens programs over a depth chart.
// The three depth encodings here match their respective scene targets.
import {build} from 'esbuild'
import {launchOptions} from '../chromium.js'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const content=(await build({
 stdin:{contents:`
 import * as T from 'three'
 import {optics} from './src/optics.js'
 import {lampUniforms} from './src/valley/projection.js'
 window.labParts={T,optics,lampUniforms}
 `,resolveDir:process.cwd()},platform:'browser',format:'iife',bundle:true,write:false,target:'chrome130',minify:true
})).outputFiles[0].text
const browser=await chromium.launch(launchOptions())
const errors=[]
try{
 const page=await browser.newPage()
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,840))}})
 page.on('pageerror',e=>errors.push(e.message))
 await page.addScriptTag({content})
 const result=await page.evaluate(()=>{
   const {T,optics,lampUniforms}=window.labParts
   const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
   const gl=renderer.getContext(),width=416,height=234
   renderer.setSize(width,height)
   const I=new T.Matrix4(),J=new T.Matrix3()
   const v=new T.Vector4(0,0,0,0)
   const data={
     motionResolve:true,motionLens:true,motionSamples:false,motionHistory:true,balancedHistory:true,
     motionClouds:false,underLights:false,motionHarbour:false,motionWater:false,movingLens:false,
     sun:new T.Vector3(1,.81,-.45).normalize(),eye:new T.Vector3(20,1.7,10),clock:0,day:1,gold:.12,storm:.03,stormPulse:v,
     detailShade:null,shade:null,sunProjection:I,cloudNoise:null,volume:0,floorEye:0,uplight:v,fastFrame:J,fastOrigin:v,
     pixels:new T.Vector2(width,height),focusHouse:v,arcade:v,hallSpan:v,coverage:false
   }
   const U={...lampUniforms()}
   for(const [k,value] of Object.entries(data))U[k]={value}
   const o=optics(renderer,U,true)
   const s=new T.Scene(),cam=new T.PerspectiveCamera(48,16/9,.061,140000)
   cam.updateMatrixWorld(true)
   const pat=new T.ShaderMaterial({
      vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      uniforms:{code:{value:0},front:{value:.532}},
      fragmentShader:`
      varying vec2 st;
      uniform int code;
      uniform float front;
      void main(){
        bool near=abs(st.x-.5)<.27;
        float z=near?front:9.;
        float depth=code==1?.061/z:code==2?1.000001192093-.18/z:.0581575*log2(z+1.);
        float dye=fract(gl_FragCoord.y*.25)>.5?.162:.785;
        gl_FragColor=vec4((near?vec3(1.,.75,.32):vec3(.534,.848,1.))*dye,1.);
        gl_FragDepth=depth;
      }`
   })
   const plane=new T.Mesh(new T.PlaneGeometry(2,2),pat)
   plane.frustumCulled=false
   s.add(plane)
   const px=new Uint8Array(8),pixels=new Uint8Array(4*width*height)
   const out=[]
   for(const kind of [0,1,2]){
      pat.uniforms.code.value=kind
      for(let i=0;i<5;i++){
        U.clock.value+=i?1/60:1
        if(kind===2)o.captureMotion(cam)
        else o.capture(cam,i!==0,kind===1)
        renderer.render(s,cam)
        if(kind===2)o.finishMotion();else o.resolve()
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        renderer.readRenderTargetPixels(o.exposure(),0,0,2,1,px)
        const near=65535/(4*(256*px[4]+px[5]))
        const target=65535/(4*(256*px[6]+px[7]))
        let centre=0,side=0,n=0
        for(let x=0;x<55;x++)for(let y=18;y<height-18;y++){
          const j=4*(y*width+x+18)
          const middle=j+width*2
          centre+=Math.abs(pixels[middle]-pixels[middle+width*4])
          side+=Math.abs(pixels[j+2]-pixels[j+2+width*4]);n++
        }
        out.push({kind,i,near,target,centre:centre/n,edge:side/n,err:gl.getError()})
      }
   }
   return out
 })
 console.table(result.map(r=>[r.kind,r.i,...[r.near,r.target,r.centre,r.edge].map(v=>+v.toFixed(4)),r.err]))
 assert(!errors.length)
 for(let r of result){
    assert(Math.abs(r.near-.532)<.001)
    assert(Math.abs(r.target-.532)<.001)
    assert(r.centre>52)
    assert(r.edge<r.centre*.82)
    assert(r.err===0)
 }
}finally{await browser.close()}
