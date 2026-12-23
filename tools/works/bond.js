// A swept wall under subpixel drifts. Compare the actual derivatives
// delivered to anisotropic sampling on both sides of every joint.
import {strict as assert} from 'node:assert'
import {lab} from '../valley/harness.js'
import {workSurface} from '../../src/works/light.js'
import {heads,beds,laidBrick} from '../../src/works/laidBrick.js'
assert.equal(heads.length,16)
assert.equal(beds.length,17)
for(let i=0;i<16;i++){
 const w=heads[i].concat(heads[i][0]+960)
 assert.equal(w.length,6)
 for(let j=0;j<5;j++)assert(w[j+1]-w[j]>164&&w[j+1]-w[j]<260)
 assert(beds[i+1]-beds[i]>55&&beds[i+1]-beds[i]<65)
}
const start=workSurface.indexOf('float lim(float a)'),end=workSurface.indexOf('float detailSun(')
const shader=workSurface.slice(start,end)+laidBrick+`
uniform float axis;
void main(){
 vec2 q=(gl_FragCoord.xy-vec2(480.,360.))*vec2(.033413,.021159);
 vec2 uv=q/1.54;
 vec3 eyeRay=vec3(.27,.33,.811);
 vec2 dx=vec2(.0031,.001),dy=vec2(.00087,.002);
 vec2 old=uv;
 vec3 N=axis<.5?vec3(0.,0.,-1.):vec3(1.,0.,0.);
 vec3 p=axis<.5?vec3(q,-25.62):vec3(10.771,q.yx);
 Brick b=layCourse(p,N,uv,dx,dy,eyeRay);
 vec3 rgb=vec3(.49,.271,.176);
 float r=.72,ao=1.;
 firingMarks(b,old,vec2(.14,.25),.431,.41,.56,rgb,r,ao);
 bool ok=all(lessThan(abs(uv),vec2(1.22)))&&all(lessThan(abs(eyeRay),vec3(.91)))
    &&b.joint.x>=0.&&b.joint.x<=.121&&b.joint.y>=0.&&b.joint.y<=.041
    &&abs(b.signUv.x)==1.&&b.signUv.y==1.&&abs(b.bias)<.36
    &&min(length(dx),length(dy))>.0013&&max(length(dx),length(dy))<.0111
    &&r>=.58&&r<=.986&&ao>.691&&ao<=1.
    &&all(greaterThan(rgb,vec3(.031)))&&all(lessThan(rgb,vec3(.95)));
 result=vec4(ok?.0:1.,b.scale,step(.0,b.signUv.x),1.);
}`
const stats=await lab(page=>page.evaluate(source=>{
 const {gl:g,activate}=lab
 const set=activate(source)
 const w=960,h=720
 g.canvas.width=w;g.canvas.height=h
 g.viewport(0,0,w,h)
 let invalid=0,headers=0,hand=0
 const pixels=new Uint8Array(w*h*4)
 for(let i=0;i<2;i++){
    g.uniform1f(set('axis'),i)
    g.drawArrays(g.TRIANGLES,0,3)
    g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,pixels)
    for(let k=0;k<pixels.length;k+=4){
       if(pixels[k])invalid++
       if(pixels[k+1])headers++
       if(pixels[k+2])hand++
    }
 }
 return {invalid,headers,hand,n:w*h*2,error:g.getError()}
},shader))
console.log(stats)
assert.equal(stats.error+stats.invalid,0)
assert(Math.abs(stats.headers/stats.n-1/6)<.01)
assert(Math.abs(stats.hand/stats.n-.5)<.016)
