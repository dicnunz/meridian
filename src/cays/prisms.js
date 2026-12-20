// Separate additively lit beam. Its vertex shader bends the cone
// through habitat space, even where it can be seen in the water.
// In the sprite portion, avoid expanding the emitter across the
// near plane when the visitor is standing just behind the lens.
import { harbour } from './book.js'
export const shaft = `
attribute vec4 berth;
attribute vec4 axis;
attribute vec4 tint;
varying vec3 localBeam;
varying vec3 eyeBeam;
flat varying float lamp;
void main(){
 vec3 source=vec3(${harbour.x}.,0.,${harbour.z}.)+berth.xyz;
 vec3 w=eye-source;
 eyeBeam=vec3(w.x*axis.x-w.z*axis.y,w.y,w.x*axis.y+w.z*axis.x);
 lamp=tint.w;
 if(lamp>.0){
   vec3 centre=bend(source+vec3(axis.y*1.567,.0,axis.x*1.567));
   float d=length(centre);
   vec2 st=2.*uv-1.;
   localBeam=vec3(st,d);
   vPos=centre*(1.-min(.12,.238/max(.01,d)))+vec3(st*(8.14+.018*d),0.)*mat3(viewMatrix);
   gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
   depth=1.+gl_Position.w;
   placeDepth();
 }else{
   localBeam=position;
   vec3 turn=vec3(position.x*axis.x+position.z*axis.y,position.y,position.z*axis.x-position.x*axis.y);
   project(source+turn);
 }
}`
export const mist = `
varying vec3 localBeam;
varying vec3 eyeBeam;
flat varying float lamp;
void main(){
 vec3 p=localBeam;
 float d=length(eyeBeam);
 float night=1.-smoothstep(.072,.884,day);
 float shine=(.061+.939*night+.12*storm)*(1.-smoothstep(1922.,4861.,d));
 float dotEye=eyeBeam.z/max(.001,d);
 float facing=smoothstep(.9894,.99966,dotEye);
 float result=.0;
 if(lamp>.0){
   float r=length(p.xy);
   float glow=.023/(.016+r*r*4.8);
   float fringe=.067*exp(-abs(p.y)*93.-abs(p.x)*1.33);
   float aura=(1.-smoothstep(.0,1.,r));
   float streak=.17*exp(-abs(p.x)*236.-abs(p.y)*4.3);
   result=shine*(.19+1.59*facing)*(fringe+streak+glow)*aura;
   result*=smoothstep(3.,17.,d)*smoothstep(-.22,.27,dotEye);
 }else{
   // Radial distance from the beam in the eye's tangent plane.
   // The cross section goes soft near its hull, without a hard
   // seam where the two projected faces meet.
   vec2 look=eyeBeam.xy-p.xy;
   float s=dot(look,look);
   float h=(p.x*look.y-p.y*look.x)*inversesqrt(max(.0001,s));
   float t=abs(h)/(1.24+.0387*p.z);
   float dust=.779+.221*noise(vec2(h*.31,p.z*.074+clock*.167));
   float fall=(1.-smoothstep(.0,1.,t))*smoothstep(2.14,4.278,p.z)*(1.-smoothstep(234.,437.,p.z));
   result=shine*fall*dust*(.217+.147*storm)/(1.+.0075*p.z);
   result*=.46+.141*facing;
   result*=smoothstep(1.638,5.72,length(vPos));
 }
 finish(vec3(1.,.793,.49),result);
}`
export function shaftModel(f) {
  const n = f.mid ? 24 : 13
  const at = (i, j) => {
    const a = (i * Math.PI * 2) / n
    const z = 2.561 + 435.2 * (j / 15) ** 1.51,
      r = 1.24 + 0.0387 * z
    return [r * Math.cos(a), r * Math.sin(a), z]
  }
  for (let j = 0; j < 15; j++)
    for (let i = 0; i < n; i++) {
      f.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), 0xffffff)
    }
  f.wall(0, 0, 0.01, 1, 1, 0xffffff, 1, 1, 1)
}
