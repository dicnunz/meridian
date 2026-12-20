import * as T from 'three'
import { mesh, shader } from '../render.js'
import { radius } from './toss.js'
// Equally curved seams around both halves of a fluorescent felt ball.
// Evaluate in object space to keep the colour and the flecks spinning.
const shape = `
varying vec3 surface,panel;
void main(){
 surface=mat3(modelMatrix)*normal;
 panel=position;
 vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*position;
 float a=rel.x/R,k=sin(a*.5),r=R-eye.y-rel.y;
 vPos=vec3(r*sin(a),rel.y+2.*r*k*k,rel.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
 depth=gl_Position.w+1.;
 placeDepth();
}`
const felt = `
varying vec3 surface,panel;
void main(){
 vec3 n=normalize(surface),view=normalize(-vPos),p=normalize(panel);
 float contact=abs(p.z+.81*(p.y*p.y-p.x*p.x));
 float thread=noise(vec2(.852*p.x+p.y,.526*p.x+p.z)*171.);
 float groove=1.-smoothstep(.059,.111,contact+.061*thread);
 float bind=1.-smoothstep(.034,.058,contact);
 vec3 c=mix(vec3(.753,.848,.07)*(.938-.44*groove),vec3(.994,.973,.824),bind);
 c*=.816+.412*thread;
 c*=.74+.126*n.y+.369*clamp(dot(n,sun),.0,1.);
 float rim=pow(max(0.,1.-abs(dot(n,view))),3.);
 c+=rim*vec3(.21,.214,.047);
 finish(atmos(lit(c)*direct(vPos),vPos),1.);
}`
const biscuit = `
varying vec3 surface,panel;
void main(){
 vec3 n=normalize(surface);
 float grain=noise(panel.xy*733.+panel.zx*301.);
 float crumb=noise(panel.yz*137.-panel.xy*311.);
 float core=smoothstep(.381,.917,crumb+.046*grain);
 vec3 c=mix(vec3(.628,.29,.114),vec3(.916,.701,.391),.513+.263*grain-.581*core);
 float holes=smoothstep(.0012,.00174,length(vec2(fract(panel.x*95.+.5)-.5,panel.y*95.))/95.);
 c*=.62+.38*holes;
 c*=.561+.179*n.y+.493*max(0.,dot(n,sun));
 finish(atmos(lit(c)*direct(vPos),vPos),1.);
}`
function cookie() {
  const p = new T.Shape()
  p.moveTo(-0.015, 0.006)
  p.lineTo(0.015, 0.006)
  p.bezierCurveTo(0.023, 0.017, 0.035, 0.009, 0.03, 0)
  p.bezierCurveTo(0.036, -0.009, 0.024, -0.017, 0.015, -0.006)
  p.lineTo(-0.015, -0.006)
  p.bezierCurveTo(-0.024, -0.017, -0.036, -0.009, -0.03, 0)
  p.bezierCurveTo(-0.035, 0.009, -0.023, 0.017, -0.015, 0.006)
  return new T.ExtrudeGeometry(p, {
    depth: 0.007,
    steps: 1,
    curveSegments: 12,
    bevelSize: 0.00136,
    bevelThickness: 0.0013,
    bevelSegments: 4,
  })
}
export function playthings() {
  function item(g, frag, key) {
    const o = mesh(g, shader(shape, frag, { mask: 'void main(){gl_FragColor=vec4(1.);}' }), 1)
    o.userData.kind = key
    o.userData.rigidRadius = 0.067
    o.visible = false
    return o
  }
  const ball = item(new T.SphereGeometry(radius, 44, 24), felt, 'felt')
  const treat = item(cookie(), biscuit, 'biscuit')
  return { ball, treat }
}
