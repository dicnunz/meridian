// Pure cloud-volume views. Keep the actual ray march, wind, light and eye,
// but use an unobstructed hemisphere to diagnose field seams and scattering.
import {cells} from '../../src/valley/cells.js'
import {lab} from './harness.js'
import {volumePass} from '../../src/cumulus.js'
import {skyLight} from '../../src/skyLight.js'
import {Matrix4,Matrix3,Euler} from 'three'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
const [out='qa/air',filter='*',width='608',density='1.29',png='assets/cumulus.png']=process.argv.slice(2)
const H=[6.1,143.05,-25180],B=[-18709.1,45.05,8308.83],P=[-22122.64,26.902,29687.5],D=[5924.87,4.51,-20310.5]
const test=[
 ['haven',H,-.018,.53,15.62,100],
 ['river',B,2.2382,.59,14.1,96.05],
 ['aurora',P,1.57,.739,10.65,24.45],
 ['water',D,1.57,.44,16.15,25.45],
 ['valley',H,.93,.42,16.44,100],
 ['north',H,-1.69,.794,9.74,252],
 ['morning',H,-1.158,.427,7.71,208],
 ['sunset',B,1.19,.355,18.13,184.33],
 ['rain',H,-.018,.409,15.54,100,.8],
 ['over',H,.01,.509,14.16,100,.46],
 ['shear',[-30010,870.1,37111],-.328,.486,8.76,426],
 ['bank',[40990,561,-12110],-2.471,.484,15.2,712],
 ['altitude',[6,1512,-25177],.762,.14,15.88,151],
 ['ceiling',H,1.14,1.22,15.64,188],['wall',H,.04,.61,17.21,41]
]
const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const cases=test.filter(([name])=>filter==='*'||filter.split(',').includes(name))
.map(([name,eye,yaw,pitch,hour,clock,storm=0])=>{
 const angle=(hour-12.5)*Math.PI/12
 const elev=Math.cos(angle)
 const sun=[Math.sin(angle),Math.max(.14,elev*.76),-.48]
 const m=Math.hypot(...sun)
 const R=new Matrix4().makeRotationFromEuler(new Euler(pitch,-yaw,0,'YXZ'))
 return {name,eye,sun:sun.map(x=>x/m),clock,day:smooth(-.24,.29,elev),gold:1-smooth(0,.99,elev),storm,
  view:new Matrix3().setFromMatrix4(R).elements}
})
// Reference keeps the same material and lighting at the selected
// quality, increasing *only* the integration budget for each interval.
const volume = process.env.AIR_REFERENCE ? volumePass
 .replace('i<56;i++','i<184;i++')
 .replace('mix(23.,13.,far)*strata','mix(156.,128.,far)')
 .replace('8.,56.);','110.,184.);') : volumePass
if(process.env.AIR_REFERENCE&&(!volume.includes('i<184;i++')||!volume.includes('110.,184.);')||!volume.includes('156.,128.,far')))
 throw Error('cloud integration changed, update the reference')
const shader=`
uniform bool compactDepth;
float decodeZ(float x){return 100000.+x;}
${volume.replace(/void main\(\)\{/,'void clouds(){').replace(/\bgl_FragColor\b/g,'cloudValue').replace('void clouds(){','vec4 cloudValue; void clouds(){')}
${volume.includes('vec3 air(vec3 ray)')?'':skyLight}
void main(){
 vec3 ray=viewToWorld*normalize(vec3((st*2.-1.)*tanHalf,-1.));
 vec3 skyColor=air(ray);
 clouds();
 vec3 c=skyColor*(1.-cloudValue.a)+cloudValue.rgb;
 c=max(vec3(0.),c);
 gl_FragColor=vec4(sqrt((c*c*(4.38*c*c+.366))/(c*c*(4.21*c*c+.623)+1.)),1.);
}
`
mkdirSync(out,{recursive:true})
const source='data:image/png;base64,'+readFileSync(png).toString('base64')
await lab(async page=>{
 await page.addScriptTag({content:'window.thermal='+cells.toString()})
 await page.evaluate(async ({source,shader})=>{
  const {gl,activate}=lab
  const u=activate(shader)
  const im=new Image()
  im.src=source
  await im.decode()
  const cv=document.createElement('canvas')
  cv.width=im.width;cv.height=im.height
  const ct=cv.getContext('2d')
  ct.drawImage(im,0,0)
  const data=thermal(ct.getImageData(0,0,im.width,im.height).data)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array([0]))
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_3D,gl.createTexture())
  gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,128,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.uniform1i(u('cloudNoise'),1)
  gl.uniform2f(u('tanHalf'),16/9*Math.tan(Math.PI/6),Math.tan(Math.PI/6))
  globalThis.capture=(v,width,strata)=>{
   gl.uniformMatrix3fv(u('viewToWorld'),false,v.view)
   gl.uniform3fv(u('eye'),v.eye)
   gl.uniform3fv(u('sun'),v.sun)
   gl.uniform1f(u('strata'),strata)
   for(const key of ['clock','day','gold','storm'])gl.uniform1f(u(key),v[key])
   return lab.shot(width,Math.round(width*9/16))
  }
 },{source,shader})
 for(const v of cases){
  const start=performance.now()
  const shot=await page.evaluate(a=>capture(...a),[v,+width,+density])
  writeFileSync(out+'/'+v.name+'.jpg',Buffer.from(shot,'base64'))
  console.log(v.name,(performance.now()-start).toFixed(0))
 }
})
