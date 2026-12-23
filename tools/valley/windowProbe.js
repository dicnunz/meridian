import * as T from 'three'
import {paneInputs,rainGlass} from '../../src/valley/rainGlass.js'
import {paneOptics} from '../../src/valley/caustic.js'

function stand(antialias){
 const renderer=new T.WebGLRenderer({antialias,preserveDrawingBuffer:true})
 const gl=renderer.getContext()
 const sheet=new T.PlaneGeometry(2,2,1,1)
 const camera=new T.Camera(),scene=new T.Scene()
 const u=paneInputs(),plate=rainGlass(u)
 function layer(depth,frag,transparent=false){
   const material=new T.ShaderMaterial({
     uniforms:u,transparent,depthWrite:!transparent,
     vertexShader:'void main(){gl_Position=vec4(position.xy,'+depth.toFixed(4)+',1.);}',
     fragmentShader:frag
   })
   const object=new T.Mesh(sheet,material)
   object.frustumCulled=false
   scene.add(object)
   return object
 }
 const backdrop=layer(.2,`
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy);
      gl_FragColor=vec4(float(p.x%101),float(p.y%137),float((p.x*19+p.y*37)%251),255.)/255.;
    }
 `)
 const bar=layer(-.671,`
    void main(){
       if(gl_FragCoord.x>13.)discard;
       gl_FragColor=vec4(1.,.0,.0,1.);
    }
 `)
 const surface=layer(-.318,paneOptics+`
    void main(){
      vec2 coord=gl_FragCoord.xy*paneLevel.zw;
      vec2 bend=paneLevel.zw*vec2(18.,-25.);
      vec3 refracted=textureLod(paneCopy,coord+bend,.0).rgb;
      float fill=readCap(coord,.0005).z;
      if(fill<-.1||paneLevel.x<=.0)discard;
      gl_FragColor=beadLayer(vec4(.0,.0,.0,.2),refracted,1.);
    }
 `,true)
 let clock=.01
 surface.onBeforeRender=(_,__,c,g,m)=>plate.show(renderer,c,m,.61,clock+=1/30,.97)
 return function read(w,h,kind,samples){
   renderer.setSize(w,h)
   const half=kind==='half'
   const type=half?T.HalfFloatType:T.UnsignedByteType
   const target=kind==='display'?null:new T.WebGLRenderTarget(w,h,{
     samples,type,depthTexture:new T.DepthTexture(w,h)
   })
   const output=half?new Uint16Array(w*h*4):new Uint8Array(w*h*4)
   let worst=0,wrong=0,n=0
   for(let draw=0;draw<2;draw++){
     renderer.setRenderTarget(target)
     renderer.render(scene,camera)
     if(target)renderer.readRenderTargetPixels(target,0,0,w,h,output)
     else gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,output)
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=4*(x+w*y)
        const a=Math.min(w-1,x+18),b=Math.max(0,y-25)
        let reference=x<13?[255,0,0,255]:[a%101,b%137,(a*19+b*37)%251,255]
        for(let j=0;j<4;j++){
          const v=half?T.DataUtils.fromHalfFloat(output[i+j])*255:output[i+j]
          const err=Math.abs(reference[j]-v)
          // Two RGBA16F writes, one before and one after a bilinear
          // read. Allow one truncated half step per write. Restoring
          // to 8 bits must still match every original channel exactly.
          const tolerance=half?2*255/2048:0
          if(!(err<=tolerance&&Math.round(v)===reference[j])){
             if(wrong<1)console.warn('at',kind,samples,x,y,j,reference[j],v)
             wrong++
          }
          worst=Math.max(worst,err)
          n++
        }
     }
   }
   renderer.setRenderTarget(null);target?.dispose()
   return {kind,samples,w,h,worst,wrong,n,error:gl.getError(),live:plate.summary().count}
 }
}
export function test(){
 const read=stand(true),rows=[]
 for(let kind of ['display','uint','half','uint','display']){
    for(let samples of kind==='display'?[0]:[4,0]){
       for(let k of [113,208])rows.push(read(k+63,k,kind,samples))
    }
 }
 rows.push(stand(false)(140,85,'display',0))
 return rows
}
