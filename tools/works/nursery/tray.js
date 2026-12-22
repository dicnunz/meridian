import * as T from 'three'
import {windrows} from '../../../src/works/drift.js'
import {hedgeGeometry,leafProjector} from '../../../src/works/leaves.js'
import {plantMaps} from '../../../src/works/lamina.js'
export async function test(poses){
 const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true})
 const w=448,h=252
 renderer.setSize(w,h)
 const scope=document.createElement('canvas')
 scope.width=w*3;scope.height=h*3
 const ctx=scope.getContext('2d')
 const coverage=[]
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(56,w/h,.025,180)
 const uniforms={...(await plantMaps(n=>'https://works.test/'+n)),clock:{value:3.92},panel:{value:0}}
 const a=windrows()
 const geometry=hedgeGeometry({name:'loam',data:a,options:{blade:'herbarium'}})
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
  vertexShader:'uniform float clock; varying vec4 st; varying vec3 basis;'+leafProjector+`
   void main(){
     vec3 n=normal;
     vec3 p=bladePoint(n);
     basis=n;
     st=vec4(specimenST,leafTint.w,1.);
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec4 st; varying vec3 basis;
   uniform sampler2D nurseryBook;
   uniform int panel;
   void main(){
     vec2 q=st.xy;
     vec3 colour=texture(nurseryBook,q).rgb;
     vec3 info=texture(nurseryBook,q+vec2(0.,.5)).rgb;
     if(panel==0)colour=.5+.5*basis;
     if(panel==1)colour=vec3(info.b);
     if(panel==2&&info.b<.41)discard;
     gl_FragColor=vec4(colour,1.);
   }`,side:T.DoubleSide,uniforms
 }))
 scene.add(mesh)
 for(let [i,[eye,target,fov]] of poses.entries()){
   cam.position.fromArray(eye);cam.lookAt(...target)
   cam.fov=fov;cam.updateProjectionMatrix()
   for(let j=0;j<3;j++){
      uniforms.panel.value=j
      renderer.render(scene,cam)
      ctx.drawImage(renderer.domElement,w*j,h*i)
   }
   const count=k=>{
     let area=0
     const pixels=ctx.getImageData(k*w,i*h,w,h).data
     for(let n=0;n<pixels.length;n+=4)if(pixels[n]+pixels[n+1]+pixels[n+2]>12)area++
     return area
   }
   const raw=count(0),mask=count(1),albedo=count(2)
   if(raw<250||albedo<.61*raw||albedo>raw||albedo>mask)throw Error('Blade coverage '+[raw,mask,albedo])
   coverage.push([raw,mask,albedo])
 }
 console.log(JSON.stringify({coverage}))
 return scope.toDataURL('image/jpeg',.99).split(',')[1]
}
