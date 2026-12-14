import { mesh, shader } from './render.js'
import { Batch } from './batch.js'

// Transparent panes sit just inside their metal stops. Local texture
// coordinates are in metres so streaks stay anchored as a car rises.
let sheets
function glazing() {
  if (!sheets)
    sheets = shader(
      `
    varying vec2 st;
    void main(){
      st=uv;
      project((modelMatrix*vec4(position,1.)).xyz);
    }
    `,
      `
    uniform float rainLevel,snowfall;
    varying vec2 st;
    vec2 drops(vec2 p,float offset){
      vec2 grid=floor(p),uv=fract(p);
      float h=hash(grid+offset);
      float f=fract(clock*(.118+.182*h)+h*39.);
      vec2 center=vec2(.17+.66*hash(grid+5.),.74+.17*hash(grid+2.)-.65*f*f*f);
      vec2 q=(uv-center)*vec2(1.,1.49);
      float r=.039+.097*h;
      float d=length(q)/r;
      float life=smoothstep(.0,.117,f)*(1.-smoothstep(.863,1.,f));
      float v=.89-.73*smoothstep(-.8,.31,q.y/r)+.31*smoothstep(.69,.92,d);
      float trail=(1.-smoothstep(.02,.061,abs(q.x)))*smoothstep(.02,.11,q.y)*(1.-smoothstep(.65,.97,uv.y));
      return vec2(v,life*(1.-smoothstep(.71,1.,d)+.153*trail));
    }
    void main(){
      float dist=length(vPos);
      vec3 view=vPos/max(dist,.0001);
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 r=reflect(view,n);
      float angle=abs(dot(n,view));
      float fresnel=pow(1.-angle,4.);
      float ray=max(0.,dot(r,sun));
      vec3 cool=mix(vec3(.081,.16,.19),vec3(.72,.826,.873),smoothstep(-.39,.48,r.y));
      vec3 tint=cool*(.26+.74*day);
      float haze=.055+.329*fresnel;
      float glint=pow(ray,243.)*day*(1.-storm);
      float marks=.39+.61*noise(st*vec2(1.9,13.4));
      float band=1.-smoothstep(.0,.057,abs(st.y-.657));
      float transverse=1.-smoothstep(.163,.211,abs(fract(4.*st.x)-.5));
      tint+=vec3(.97,.874,.716)*glint*.69;
      haze+=marks*.044+band*transverse*.154+glint*.379;
      #ifndef ECONOMY
      float reflection=.07*max(0.,.314+sin(17.*r.y+1.94*r.x+3.*r.z));
      tint+=reflection*vec3(1.,.89,.703);
      float rain=rainLevel*(1.-snowfall)*(1.-smoothstep(3.,10.,dist));
      if(rain>.003){
        vec2 a=drops(st*vec2(31.,15.),2.);
        vec2 b=drops(st*vec2(52.,29.),3.);
        vec2 c=a.y>b.y?a:b;
        tint=mix(tint,vec3(.841,.928,1.)*(.48+.52*day)*c.x,c.y*rain);
        haze+=rain*c.y*.422;
      }
      #endif
      float fade=1.-smoothstep(24.,39.,dist);
      finish(tint,clamp(haze*fade,0.,.715));
    }`,
      { transparent: true, depthWrite: false, forceSinglePass: true },
    )
  return sheets
}
export function glass(B) {
  const sheet = mesh(B.build(), glazing(), 6)
  sheet.userData.kind = 'glazing'
  return sheet
}
export function panes(d) {
  const B = new Batch()
  B.origin(d.a, d.floor, d.b)
  for (let q of [-1, 1])
    for (let s of [-1, 1]) {
      const left = q * 1.608,
        right = q * (d.width - 0.762)
      const z = s * d.depth
      const top = d.clear - 0.302
      B.quad(
        [left, 0.496, z],
        [right, 0.496, z],
        [right, top, z],
        [left, top, z],
        0xffffff,
        0,
        Math.abs(right - left),
        top - 0.496,
      )
    }
  return glass(B)
}
