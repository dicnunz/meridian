import {lab} from './harness.js'
import {maintenance} from '../../src/valley/asphalt.js'
import {writeFileSync} from 'node:fs'
const shader=`
varying vec2 st;
uniform float storm,day;
uniform vec3 eye;
vec2 uvw;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
${maintenance}
void main(){
 vec3 ray=normalize(vec3((st.x-.5)*1.78,st.y-.501,-1.));
 uvw=ray.xz*1.68/-ray.y;
 vec2 p=uvw+eye.xz;
 vec3 c=vec3(.486,.382,.249)*(.8+.43*noise(p*2.));
 vec3 t=vec3(.257)*(.86+.33*noise(p*16.));
 float d=length(uvw);
 float dist=abs(p.x);
 float alpha=pave(t,c,p,p,dist,clamp(fwidth(dist),.018,20.),d,vec3(0.,1.,0.),ray);
 gl_FragColor=vec4(ray.y>=0.?vec3(.78,.82,.932):mix(c,t,alpha),1.);
}
`
await lab(async page=>{
 const r=await page.evaluate((shader)=>{
  const {shot,activate,gl}=lab
  const u=activate(shader)
  gl.uniform1f(u('day'),1.)
  gl.uniform3f(u('eye'),1.,1.68,-25180.)
  return shot(800,450)
 },shader)
 writeFileSync('qa/lab/asphalt.jpg',Buffer.from(r,'base64'))
})
