// Exercise actual instanced attributes, view slicing and noise sampling
// on the GPU. The red channel counts fragments before early rejection,
// green integrates approximate optical depth in front of a black plate.
// The test ignores walls on purpose, including in the cost estimate.
import * as T from 'three'
import {steamGeometry,steamVertex,steamFragment} from '../../src/works/steam.js'
import {spout,enamelCup} from '../../src/works/tea.js'
import {gauges,readGauges} from '../../src/works/admission.js'
import {views} from './views.js'
export async function probe(level,shots){
 const w=512,h=288
 const ctx=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
 ctx.setSize(w,h)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,w/h,.025,180)
 const u={...gauges(),worksEye:{value:camera.position},clock:{value:3.731}}
 const bitmap=await createImageBitmap(await (await fetch('./cumulus.png')).blob())
 const canvas=new OffscreenCanvas(2048,1024)
 const draw=canvas.getContext('2d')
 draw.drawImage(bitmap,0,0)
 const noise=new T.Data3DTexture(new Uint8Array(draw.getImageData(0,0,2048,1024).data.buffer),128,128,128)
 noise.magFilter=noise.minFilter=T.LinearFilter
 noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping
 noise.needsUpdate=true
 u.cloudNoise={value:noise}
 const frag=steamFragment.slice(0,steamFragment.lastIndexOf('void main(){'))+`
void main(){
 vec3 ray=vapourPos-worksEye;
 float d=length(ray);
 float ds=stepPlane.w/max(.361,abs(dot(ray/max(.001,d),stepPlane.xyz)));
 float fall=(1.-smoothstep(.709,1.,dot(vapourUnit,vapourUnit)))*smoothstep(.04,.231,d)*(1.-smoothstep(38.,64.,d));
 if(exhaust.w>3.5)fall*=1.-smoothstep(7.,12.98,d);
 float tau=fall*ds*suspension(vapourPos);
 float energy=tau<.00078?.0:1.-exp(-1.413*tau);
 gl_FragColor=vec4(.003921568627,energy,exhaust.w>3.5?energy:.0,1.);
}`
 const material=new T.ShaderMaterial({side:T.FrontSide,depthWrite:false,transparent:true,
    forceSinglePass:true,blending:T.AdditiveBlending,uniforms:u,defines:{TEST_PLANT:1},
    vertexShader:steamVertex,fragmentShader:frag})
 const geo=steamGeometry(level),obj=new T.Mesh(geo,material)
 scene.add(obj)
 const pix=new Uint8Array(w*h*4),gl=ctx.getContext(),results=[]
 for(let [name,time] of shots){
   const [eye,aim,fov]=views[name]
   camera.position.fromArray(eye)
   camera.lookAt(new T.Vector3(...aim))
   camera.fov=fov
   camera.updateProjectionMatrix()
   u.clock.value=time
   readGauges(u,time)
   ctx.render(scene,camera)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pix)
   if(gl.getError()!==0||gl.isContextLost())throw Error('Steam draw failed')
   let fragments=0,density=0,local=0,high=0
   const p=new T.Vector3(...(name==='warmDesk'?enamelCup:spout))
   p.y+=.047
   if(name==='kettleSteam')p.add(new T.Vector3(.024,0,.051))
   p.project(camera)
   const u0=(.5+.5*p.x)*w,v0=(.5+.5*p.y)*h
   for(let i=0,j=0;i<pix.length;i+=4,j++){
     fragments+=pix[i]
     density+=pix[i+1]
     high=Math.max(high,pix[i+1])
     if(Math.abs(j%w-u0)<19&&Math.abs(Math.floor(j/w)-v0)<17)local+=pix[i+2]
   }
   results.push({name,time,fragments:fragments/(w*h),density:density/255,high,local:local/255})
 }
 geo.dispose()
 material.dispose()
 noise.dispose()
 ctx.dispose()
 return results
}
