import * as T from 'three'
import { shader, mesh, uni, U } from '../render.js'
import { bell } from './survey.js'
import { basin } from './waterworks.js'
import { actuation } from './pressure.js'
const turns = 16
const jet = `
uniform vec4 waterClock;
const float tau=6.283185307;
float pressure(float a){
 float w=.65+.17*sin(clock*2.238+a*4.)+.15*sin(clock*3.18-a*3.);
 return waterClock.z*w;
}
float landing(float a){
 return .912-.113*sin(14.*a+clock*.81)-pressure(a)*.124;
}
float splashLevel(float a){
 return .583+.087*cos(4.*a+.73*clock)+pressure(a)*(2.26+1.94*sin(a*3.+.642*clock));
}
vec3 waterPath(float a,float u){
 float t=(splashLevel(a))*4.;
 vec2 dir=vec2(sin(a),cos(a));
 vec2 lateral=vec2(dir.y,-dir.x);
 float side=.294*pressure(a);
 float k=mix(2.113,2.113-landing(a),u);
 vec2 p=dir*k+lateral*side*u;
 float h=mix(.548,.458,u)+u*(1.-u)*t;
 return vec3(p.x,h,p.y);
}`
const project = `
void centre(vec3 p){
 vec3 delta=modelMatrix[3].xyz-eye+p;
 float a=delta.x/R,s=sin(a*.5),r=R-(eye.y+delta.y);
 vPos=vec3(r*sin(a),delta.y+2.*r*s*s,delta.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 placeDepth();
}
`
function streams() {
  const g = new T.BufferGeometry()
  const ps = [],
    idx = []
  // A continuous cross-section along each trajectory. Narrow where
  // the water falls fastest and break the surface as it approaches
  // the pool. A separate pass carries the detached droplets.
  const rows = 31,
    n = 6
  for (let i = 0; i < turns; i++)
    for (let j = 0; j <= rows; j++) {
      const a = (i * Math.PI * 2) / turns
      for (let k = 0; k < n; k++) {
        const q = ps.length / 3
        ps.push(a, j / rows, (k * Math.PI * 2) / n)
        if (j !== rows) {
          const h = q + (k === n - 1 ? 1 - n : 1)
          idx.push(q, q + n, h, h, q + n, h + n)
        }
      }
    }
  g.setAttribute('position', new T.Float32BufferAttribute(ps, 3))
  g.setIndex(idx)
  const mat = shader(
    jet +
      project +
      `
 varying vec3 N;
 varying float scum;
 varying vec2 seed;
 void main(){
   float a=position.x,u=position.y;
   vec3 o=waterPath(a,u);
   vec3 tangent=waterPath(a,u+.001)-waterPath(a,u-.001);
   vec3 axis=normalize(cross(tangent,vec3(cos(a),0.,-sin(a))));
   vec3 normal=normalize(cross(tangent,axis));
   vec3 tube=axis*cos(position.z)+normal*sin(position.z);
   float speed=length(tangent)*500.;
   float flow=u*181.-clock*63.1+a*481.+position.z;
   float r=.0136+.0097*inversesqrt(max(.3,speed));
   float bubbles=.55*sin(flow)+.45*cos(flow*.541-position.z);
   N=normalize(tube+tangent*(bubbles*30.));
   o+=tube*r*(1.+bubbles*(.293+.466*u*u));
   seed=o.xy;
   scum=smoothstep(.32,1.,u)*(.671+.46*bubbles);
   centre(o);
 }`,
    `
 varying vec3 N;
 varying float scum;
 varying vec2 seed;
 void main(){
  vec3 n=normalize(N),v=normalize(vPos);
  vec3 ray=reflect(v,n);
  float sp=pow(max(.0,dot(ray,sun)),96.)*day;
  float spark=pow(max(.0,sin(seed.y*83.+seed.x*17.-clock*41.)),5.);
  float fres=pow(1.-abs(dot(n,v)),3.);
  vec3 overhead=air(ray)*(.56+.331*day)+vec3(.19,.133,.07);
  vec3 c=mix(vec3(.322,.58,.636)*(.38+.724*day),overhead,.322+.552*fres);
  c+=(sp*1.682+spark*.186+scum*.361)*vec3(1.,1.02,1.09);
  c+=vec3(.351,.21,.047)*(1.-day);
  finish(c,.603+.271*fres+.157*scum);
 }`,
    { transparent: true, forceSinglePass: true, depthWrite: false },
  )
  return mesh(g, mat, 1.493)
}
function pool() {
  const g = new T.CircleGeometry(2.367, 86)
  g.rotateX(-Math.PI * 0.5)
  const mat = shader(
    project +
      `
 varying vec3 point;
 void main(){
   point=position+vec3(.0,.46,.0);
   centre(point);
 }`,
    jet +
      `
 varying vec3 point;
 uniform sampler2D mirrorMap,ripples;
 uniform vec2 pixels;
 uniform bool deckMirror;
 void main(){
   vec2 p=point.xz;float r=length(p);
   if(mirroring)discard;
   vec3 ray=normalize(vPos);
   float phi=atan(p.x,p.y);
   float a=tau*round(phi*16./tau)/16.;
   vec3 strike=waterPath(a,1.);
   vec2 away=p-strike.xz;
   float impact=length(away);
   float radial=cos(69.*impact-17.*clock);
   float ripple=radial*.079/(1.+9.*impact*impact);
   vec2 shift1=texture2D(ripples,p*.456+clock*vec2(.029,-.093)).rg-.5;
   vec2 shift2=texture2D(ripples,p.yx*.721+clock*vec2(-.041,.081)).rg-.5;
   vec2 slope=(shift1*.13+shift2*.097)+away/max(impact,.01)*ripple;
   vec3 n=normalize(vec3(slope.x,1.,slope.y));
   float f=pow(1.-clamp(-dot(n,ray),.0,1.),3.71);
   vec2 bottom=p+ray.xz*.238+slope*.277;
   float l=length(bottom),angle=atan(bottom.x,bottom.y);
   vec2 tile=fract(vec2(l*6.13,angle*15.2789+.5*(1.-mod(floor(l*6.13),2.))));
   vec2 edge=min(tile,1.-tile);
   float grout=smoothstep(.0,.093,min(edge.x,edge.y));
   float wave=smoothstep(.019,.183,abs(shift1.x+shift2.y*.9));
   float caustic=pow(1.-abs(wave),3.);
   float sparkle=.55+.36*caustic+.073*radial;
   vec3 shallow=mix(vec3(.231,.468,.461),vec3(.043,.261,.264),grout)*(.439+.69*day);
   shallow+=vec3(.226,.435,.336)*sparkle*(.46+day*.56);
   shallow*=.617+.424*smoothstep(.1,.63,min(r-.51,2.411-r));
   vec3 reflection=air(reflect(ray,n));
   #ifndef ECONOMY
   if(deckMirror){
     vec2 q=gl_FragCoord.xy/pixels;
     vec2 t=vec2(q.x,1.-q.y)+vec2(.0,.291/max(1.,length(vPos)))+.551*slope;
     reflection=mix(reflection,texture2D(mirrorMap,clamp(t,.01,.99)).rgb,.797);
   }
   #endif
   float glow=pow(max(0.,dot(reflect(ray,n),sun)),137.)*day;
   float lamps=1.-smoothstep(.0,.461,length(p-vec2(sin(a),cos(a))*1.958));
   shallow+=vec3(.603,.291,.051)*lamps*(1.-day*.726);
   vec3 c=mix(shallow,reflection,.18+.674*f);
   float foam=(1.-smoothstep(.0,.237+shift2.x*.136,impact))*(.66+.369*radial);
   c+=vec3(.66,.828,.83)*foam+glow*.489;
   finish(atmos(c,vPos),1.);
 }`,
  )
  return mesh(g, mat, 0.089)
}
function droplets() {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  let data = []
  let v = 61281
  const r = () => {
    v = (Math.imul(v, 1664525) + 1013904223) | 0
    return (v >>> 0) / 4294967296
  }
  for (let k = 0; k < 1248; k++) data.push(((k % turns) * Math.PI * 2) / turns, r(), r(), r())
  g.setAttribute('spurt', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  g.instanceCount = data.length / 4
  const mat = shader(
    jet +
      project +
      `
 attribute vec4 spurt;
 varying vec2 offset;
 varying float strength;
 void main(){
  float a=spurt.x;
  float alt=splashLevel(a),flight=sqrt(max(.1,.815494*alt));
  float u=fract(clock/flight+spurt.y);
  vec3 p=waterPath(a,u);
  float drop=spurt.z;
  if(drop>.37){
   float angle=spurt.w*tau;
   u=fract(clock*(2.18+spurt.z)+spurt.y);
   float len=(spurt.z-.29)*.37;
   p=waterPath(a,1.);
   p.xz+=vec2(sin(angle),cos(angle))*len*(.15+u);
   p.y+=4.*u*(1.-u)*1.156*len;
  }else{
   float wave=(.6-spurt.w)*.227*u*u;
   p.y=max(.469,p.y+u*(1.-u)*(drop-.12)*.322);
   p.xz+=vec2(wave,wave*.731);
  }
  float radius=.0041+.012*spurt.w;
  offset=position.xy;
  strength=(.432+.44*spurt.z)*sin(3.14159*u);
  vec2 d=offset*radius*vec2(1.,1.342+.639*u);
  centre(p+d.x*vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)+
    d.y*vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y));
 }`,
    `
 varying vec2 offset;
 varying float strength;
 void main(){
    float k=1.-dot(offset,offset);
    if(k<.0)discard;
    float spark=pow(max(.0,k),3.1);
    vec3 c=mix(vec3(.969,.716,.427),vec3(.839,1.,1.1),day);
    finish(c*(.74+.932*spark),strength*(.412+.583*k));
 }`,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
  return mesh(g, mat, 1.517)
}
export function fountain() {
  const origin = new T.Vector3(bell.x + basin.x, bell.top, bell.z + basin.z)
  uni('waterClock', new T.Vector4())
  const mist = droplets(),
    column = streams(),
    surface = pool()
  for (const o of [mist, column, surface]) {
    o.position.copy(origin)
    Object.assign(o.userData, { kind: 'jets', rigidRadius: 5.76, noCast: true })
  }
  return (clock, fast) => {
    let d = U.eye.value.distanceTo(origin)
    column.visible = surface.visible = d < 114
    mist.visible = d < (fast ? 11 : 39)
    if (d > 163) return
    mist.geometry.instanceCount = fast ? 391 : d > 16 ? 688 : 1248
    const { valve, angle, pressure, t } = actuation(clock)
    U.waterClock.value.set(valve, clock * 0.113 + angle, pressure, t)
  }
}
