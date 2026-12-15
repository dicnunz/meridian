import * as T from 'three'
import { U, uni, mesh, shader } from '../../render.js'
import { wrap, clamp } from '../../land.js'
import { roadModel } from '../depot.js'
import { stamp, film } from './panels.js'
import { marshal } from './courseworks.js'
import { paceCar } from './timing.js'

const shared = `
 varying vec4 vInk;
 varying vec2 st;
 uniform vec4 march;
 vec3 lampColour(){
    if(abs(vInk.x-march.y)<.5 && march.z>.5)return vec3(1.,.245,.16);
    if(vInk.x<march.x-.5&&vInk.x>-.5)return vec3(.43,1.,.49);
    if(vInk.y>4.5||abs(vInk.y-3.)<.5)return vec3(1.,.689,.169);
    return vec3(.167,.969,.919);
 }
`
const frame =
  `
 attribute vec4 tint;
 ` +
  shared +
  `
 void main(){
    vInk=tint;
    st=uv;
    project(position);
 }
`
const skin =
  shared +
  `
 uniform sampler2D timingBoard;
 void main(){
    vec3 dN=cross(dFdx(vPos),dFdy(vPos));
    vec3 N=dN*inversesqrt(max(1.e-13,dot(dN,dN)));
    vec3 ray=normalize(vPos);
    if(dot(N,ray)>0.)N=-N;
    float code=floor(vInk.z+.5);
    vec3 c=code==0.?vec3(.119,.176,.199):code==1.?vec3(.61,.67,.69):vec3(.171,.271,.312);
    vec3 lamp=lampColour();
    float glow=0.;
    float range=length(vPos);
    if(code==3.){
       c=lamp;
       glow=.59+.148*(1.-day);
    }else if(code==4.){
       vec2 tile=st*vec2(4.,4.);
       vec2 cell=floor(tile);
       float mark=mod(cell.x+cell.y,2.);
       float soft=min(1.,max(fwidth(tile).x,fwidth(tile).y));
       c=mix(vec3(.093,.151,.193),vec3(.948,.912,.83),mix(mark,.5,soft));
    }else if(code==5.){
       float band=mod(7.5*st.x + 1.56*vInk.w*st.y,2.);
       c=mix(vec3(.082,.129,.161),vec3(.962,.656,.201),step(1.,band));
    }else if(code==6.){
       float i=floor(vInk.x+1.5);
       vec2 uv=(vec2(mod(i,4.),floor(i/4.))+mix(vec2(.004,.01),vec2(.996,.99),vec2(st.x,1.-st.y)))/vec2(4.,8.);
       vec3 plate=texture2D(timingBoard,vec2(uv.x,1.-uv.y)).rgb;
       c=plate;
       glow=.47-.16*day;
    }else if(code==7.){
       c=mix(vec3(.063,.136,.172),lamp,.15+.25*st.x);
    }else if(code==8.){
       glow=.49*(.64+.36*cos(4.*clock-1.24*vInk.w));
       c=lamp;
    }else if(code==9.){
       float bar=abs(st.x-1.+1.47*abs(st.y-.5)+.028);
       if(bar>.209 && abs(st.y-.5)<.489)discard;
       c=lamp;
       glow=.61;
    }
    float energized=abs(vInk.x-march.x)<.5||vInk.x<0.?1.:.549;
    float facing=.767+.196*N.y+.484*max(0.,dot(sun,N));
    vec3 surface=lit(c*facing);
    float glint=pow(max(0.,dot(reflect(ray,N),sun)),27.);
    surface+=vec3(.29,.249,.218)*glint*(1.-storm)*day;
    vec3 a=mix(atmos(surface,vPos),c*(.944+.056*day),glow*energized);
    a+=lamp*max(.0,glow-.43)*.622*energized;
    finish(a,1.);
 }
`
const halo =
  shared +
  `
 void main(){
    vec3 c=lampColour();
    float n=floor(vInk.z+.5);
    float opacity=0.;
    vec2 q=2.*st-1.;
    float dist=length(vPos);
    float energized=(abs(vInk.x-march.x)<.5||vInk.x<0.)?1.:.23;
    if(n==12.){
      opacity=.39*pow(max(0.,1.-abs(q.x)),3.)*(1.-smoothstep(.69,1.,abs(q.y)));
    }else if(n==13.){
      opacity=(.286+.238*march.w+.126*(1.-day))*pow(max(0.,1.-length(q)),1.67);
    }else if(n==14.){
      c=vec3(.03,.049,.064);
      opacity=.733*pow(max(0.,1.-dot(q,q)),1.76);
    }else if(n==15.){
      opacity=.461*pow(max(.0,1.-length(q)),1.69);
    }else if(n==16.){
      opacity=.418*pow(max(0.,1.-abs(q.y)),2.);
    }else if(n==17.){
      float edge=max(abs(q.x),st.y);
      opacity=.085*pow(edge,6.);
      float ripple=fract(st.y*.82-clock*.734);
      opacity+=.058*pow(ripple,7.);
      opacity+=.166*pow(1.-st.y,4.);
      opacity*=smoothstep(1.8,7.9,dist);
    }else{
      opacity=.409*pow(min(1.,1.-abs(q.y)),2.);
    }
    finish(c,energized*opacity*(1.-smoothstep(163.,373.,dist)));
 }
`
const paceV = `
uniform vec4 echoCentre;
uniform vec4 echoDirection;
varying vec3 paceN;
varying vec3 cabin;
varying vec4 colourCode;
attribute vec4 tint;
void main(){
    vec3 q=position;
    vec3 n=normal;
    if(tint.w==55.){
        float a=echoDirection.w;
        vec2 hinge=vec2(.37,sign(q.z)*1.44);
        mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
        q.yz=hinge+spin*(q.yz-hinge);
        n.yz=spin*n.yz;
    }
    vec2 f=echoDirection.xy;
    vec2 l=vec2(f.y,-f.x);
    vec3 base=echoCentre.xyz;
    vec2 rel=f*q.z+l*q.x;
    vec3 vertex=vec3(base.x+rel.x,base.y+q.y+echoDirection.z*q.z,base.z+rel.y);
    vec2 norm=n.z*f+n.x*l;
    paceN=vec3(norm.x,n.y,norm.y);
    colourCode=tint;
    cabin=q;
    project(vertex);
}
`
const paceF = `
uniform vec4 echoCentre;
varying vec3 paceN;
varying vec3 cabin;
varying vec4 colourCode;
void main(){
  vec3 n=normalize(paceN);
  vec3 dir=normalize(vPos);
  float rim=pow(1.-clamp(abs(dot(n,dir)),0.,1.),1.881);
  float streak=smoothstep(.808,.956,sin(cabin.y*16.+cabin.z-clock*3.7));
  float trim=colourCode.w==55.?0.:.212*max(.07,n.y);
  vec3 paint=vec3(.371,.816,1.)+vec3(.461,.116,.083)*(rim+streak*.14);
  paint+=.118*colourCode.rgb;
  float alpha=.139+.46*rim+.041*streak+trim;
  finish(paint,alpha*echoCentre.w);
}
`
function piece(g, m, t) {
  const item = mesh(g, m, t)
  item.userData.bays = () => {
    item.layers.mask = item.visible ? 1 : 0
  }
  return item
}
const translucent = { transparent: true, depthWrite: false }
function glass() {
  const tex = film()
  uni('march', new T.Vector4())
  uni('timingBoard', tex)
  uni('echoCentre', new T.Vector4())
  uni('echoDirection', new T.Vector4())
  const storage = () => new T.BufferGeometry()
  const body = piece(storage(), shader(frame, skin), 0.171)
  const rays = piece(storage(), shader(frame, halo, translucent), 3.114)
  const echo = piece(storage(), shader(paceV, paceF, { ...translucent, side: T.FrontSide }), 2.887)
  const positions = new WeakMap()
  const current = {}
  let last, cache
  function range(object, parts, at) {
    let start = 0,
      length = 0
    for (let part of parts) {
      if (part.d < at - 79 || part.d > at + 737) continue
      if (!length) start = part.at
      length = part.end - start
    }
    object.geometry.setDrawRange(start, length)
    object.visible = length > 0
  }
  return function (active, net, p) {
    if (!active) {
      body.visible = rays.visible = echo.visible = false
      return
    }
    const { course, next, at, last: gone, elapsed, ghost } = active
    if (course !== last) {
      last = course
      if (!positions.has(course)) positions.set(course, marshal(net, course))
      cache = positions.get(course)
      body.geometry = cache.body.g
      rays.geometry = cache.halo.g
      stamp(tex, course)
    }
    U.march.value.set(next, next - 1, gone && !gone.hit ? 1 : 0, p.rainLevel || 0)
    range(body, cache.body.parts, at)
    range(rays, cache.halo.parts, at)
    const f = active.showGhost && paceCar(net, course, ghost, elapsed, current)
    echo.visible = false
    if (!f) return
    const d = Math.hypot(wrap(p.x - f.x), p.z - f.z, p.y - 1.52 - f.y)
    if (d < 2.452 || d > 308) return
    echo.geometry = roadModel(active.model, 1).body
    echo.visible = true
    U.echoCentre.value.set(
      f.x,
      f.y + 0.024,
      f.z,
      f.fade * clamp((d - 2.452) * 0.231) * clamp((308 - d) * 0.012),
    )
    U.echoDirection.value.set(Math.sin(f.heading), -Math.cos(f.heading), f.grade * f.side, f.at / 0.37)
  }
}
let display
export function raceDay(net, p) {
  if (display || p.trial) (display ??= glass())(p.trial, net, p)
}
