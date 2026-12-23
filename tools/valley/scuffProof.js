import {disturb,clearScatter,recent,scatterLimit} from '../../src/valley/grains.js'
import {wetReach} from '../../src/valley/footWave.js'
import {ringSource} from '../../src/valley/cloudburst.js'
import {C,wrap} from '../../src/land.js'
import {lab} from './harness.js'
import assert from 'node:assert/strict'
const {PI,abs,max,min,hypot}=Math
const heel=new Float32Array(4*wetReach),front=heel.slice()
const floor=(x,z)=>21.47+.31*wrap(x-C*.5)+.177*z
let low=1,high=0,worst=0,n=0,peak=0,sides=0
const count=new Uint32Array(6)
function sample(groundType,wet,side,angle,landing,fast){
 clearScatter()
 const x=wrap(C*.5+.087),z=.121,y=floor(x,z)
 const s={groundType,side,wet,x,z,landing,time:0,serial:397123,speed:4.6,impulse:.99,angle}
 const eye={x:C*.5-.042,y:y+1.64,z:-.211}
 disturb(s,y,floor)
 let maxVisible=0
 for(let i=0;i<=182;i++){
    const t=i/197
    let emitted=0
    function check(x,y,z,r,u,v,w,kind,o,phase,spin,flat){
       assert([x,y,z,r,u,v,w,o,phase,spin,flat].every(Number.isFinite))
       count[kind]++
       low=min(low,y-floor(x,z));high=max(high,y-floor(x,z))
       assert(y-floor(x,z)>-.0001&&r>.0&&o>0)
       assert(abs(wrap(x-s.x))<1.26&&abs(z-s.z)<1.26)
       emitted++
       if(x<0)sides++
       n++
    }
    const active=recent(eye,t,heel,front,check,fast)
    assert(active===(['road','tile','shore','wood'].includes(groundType)&&t<=.91?1:0))
    if(active){
       worst=max(worst,abs(heel[0]-.129),abs(heel[1]-.332))
       assert(abs(heel[2]-t)<.00001&&front[2]===side)
    }
    maxVisible=max(maxVisible,emitted)
 }
 assert(maxVisible>0)
 peak=max(peak,maxVisible)
}
for(const ground of ['road','tile','shore','wood','grass','gravel','sand','leaves','snow']){
 for(const fast of [true,false])for(let j=0;j<64;j++)sample(ground,.87,j%2?1:-1,j*1.719,j%3===0?.714:0,fast)
}
assert(sides>0&&low>-.0001&&high<.32&&worst<.0001&&peak<scatterLimit)
const guard={groundType:'road',x:0,z:0,wet:1,impulse:.7,speed:4,time:0,side:1,serial:2,landing:0,angle:0}
clearScatter()
disturb(guard,0,()=>2)
disturb({...guard,kind:7},0,()=>0)
let k=recent({x:0,y:1,z:0},.05,heel,front,()=>assert.fail('different storey'))
assert.equal(k,0)
clearScatter()
const stats=await lab(page=>page.evaluate(({src,c})=>{
 const {activate,gl}=lab
 const set=activate(`uniform vec3 eye;
 const float clock=.1;
 const vec4 rainAir=vec4(.0);
 `+src+`
 void main(){
    vec2 p=(gl_FragCoord.xy-vec2(128.,128.))*.004;
    float x=(p.x>0.?p.x-${c}*.5:p.x+${c}*.5);
    vec3 local=raindropRing(vec2(x,p.y),2.);
    result=vec4(.5+.19*local.xy,1.87*local.z,1.);
 }`)
 gl.canvas.width=gl.canvas.height=256
 gl.viewport(0,0,256,256)
 gl.uniform3f(set('eye'),c*.5,1.72,0)
 gl.uniform1i(set('wakeCount'),1)
 const m=new Float32Array(4*5),v=m.slice()
 v[1]=-1;v[2]=1;m[3]=1
 gl.uniform4fv(set('toeMark'),v)
 const pixels=new Uint8Array(256*256*4)
 let seen=0,left=0,right=0,edge=0,late=0
 for(let j=0;j<=48;j++){
   m[2]=j/48
   gl.uniform4fv(set('heelMark'),m)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   for(let k=2;k<pixels.length;k+=4){
      const a=pixels[k]
      if(j===48)late+=a
      if(a>0)seen++
      if((k/4)%256<128)left+=a
      else right+=a
   }
 }
 return {left,right,seen,late,error:gl.getError()}
},{src:ringSource,c:C}))
console.log({n,low,high,peak,sides,worst,count,...stats})
assert.equal(stats.error+stats.late,0)
assert(stats.seen>524288&&Math.abs(stats.left-stats.right)<.276*stats.left)
