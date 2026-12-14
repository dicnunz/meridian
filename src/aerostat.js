import * as T from 'three'
import { mesh, shader, uni, U } from './render.js'
import { geo } from './batch.js'
import { aerodrome, basketPose, coupling } from './winch.js'
import { silk, suspensionRig, wicker, winchPad } from './silk.js'
import { cabinArt, altitudeDial } from './barometer.js'
import { wrap, R } from './land.js'

const smoothBand = (d) => Math.max(0, Math.min(1, (d - 2890) / 921))
const mask = 'void main(){gl_FragColor=vec4(1.);}'
const envelopeVertex = `
 varying vec2 cloth;
 varying vec3 face;
 void main(){
   cloth=uv;
   face=mat3(modelMatrix)*normal;
   project((modelMatrix*vec4(position,1.)).xyz);
 }
`
const hide = `
 varying vec2 cloth;
 varying vec3 face;
 uniform sampler2D balloonLabel;
 void main(){
   float d=length(vPos);
   vec3 ray=normalize(vPos);
   vec3 n=normalize(face);
   float u=cloth.x,v=cloth.y;
   float scale=1.-smoothstep(72.,431.,d);
   float aa=clamp(.396*fwidth(u),.00013,.19);
   float selvedge=abs(fract(u+.5)-.5);
   float seam=1.-smoothstep(.003,.009+aa,selvedge);
   float hem=1.-smoothstep(.011,.021+aa,selvedge);
   vec3 scarlet=vec3(.741,.156,.087),cream=vec3(.901,.807,.621);
   vec3 goldLeaf=vec3(.891,.491,.118),indigo=vec3(.071,.183,.213);
   float latitude=abs(v);
   float red=smoothstep(.928-aa,1.+aa,abs(mod(u+2.,4.)-2.));
   vec3 panel=mix(cream,scarlet,red);
   float split=.286+.21*abs(mod(u+1.,2.)-1.);
   float point=1.-smoothstep(split-.012,split+.018,latitude);
   panel=mix(panel,mix(goldLeaf,indigo,1.-smoothstep(.215,.249,latitude)),point);
   panel=mix(panel,indigo,1.-smoothstep(.218,.282,latitude));
   panel=mix(panel,cream,1.-smoothstep(.017,.022,abs(latitude-.217)));
   panel=mix(panel,goldLeaf,1.-smoothstep(.008,.014,abs(latitude-.163)));
   panel=mix(panel,goldLeaf,smoothstep(1.191,1.245,latitude));
   panel=mix(panel,indigo,smoothstep(1.293,1.336,latitude));
   float type=mod(u+4.,8.)-4.;
   vec2 badge=vec2(type*.588,v*5.242);
   float plate=length(badge);
   if(plate<1.029){
     vec2 uv=vec2(.75,.25)+badge*.245;
     vec3 print=texture2D(balloonLabel,uv).rgb;
     panel=mix(panel,print,1.-smoothstep(.993,1.028,plate));
   }
   float tension=sin(6.2831853*u);
   float grid=abs(fract(v*10.+.5)-.5);
   float crossSeam=1.-smoothstep(.003,.019+.09*aa,grid);
   float loose=.47*noise(cloth*vec2(.94,12.6))+.53*noise(cloth*vec2(3.51,26.));
   float crinkle=.064*(1.-smoothstep(.017,.246,selvedge))*sin(v*107.+u*3.33+4.97*loose);
   float fold=.953+.061*loose-.035*tension*tension;
   panel*=fold+.04*(hash(vec2(floor(u),floor(v*10.)))-.5);
   panel*=1.+scale*(crinkle-.094*crossSeam-.216*hem+.086*seam);
   if(d<65.){
     float fleck=noise(cloth*vec2(312.,812.));
     panel*=1.+.086*(fleck-.5)*(1.-smoothstep(24.,65.,d));
   }
   float rope=(1.-smoothstep(.002,.008+aa,selvedge))*smoothstep(-.617,-.576,v);
   float binding=1.-smoothstep(.002,.005+aa*.14,abs(v+.599));
   panel=mix(panel,vec3(.491,.373,.237),max(rope,binding)*.566*scale);
   float sky=clamp(.5+.5*n.y,.0,1.);
   float lambert=dot(n,sun);
   float velvet=pow(1.-clamp(abs(dot(n,ray)),.0,1.),3.);
   vec3 ambient=mix(vec3(.42,.366,.316),vec3(.688,.778,.919),sky);
   float sunlit=smoothstep(-.317,.791,lambert);
   vec3 color=panel*(ambient+vec3(.661,.598,.473)*sunlit);
   color+=vec3(.116,.122,.104)*velvet*(.37+.63*sunlit);
   vec3 glow=panel*vec3(1.,.758,.46)*(.243+.549*(1.-sky))*(1.-smoothstep(.11,.752,day));
   glow+=vec3(1.,.348,.088)*(.112+.596*(1.-day))*exp(-11.*max(.0,v+1.143));
   finish(atmos(lit(color)+glow,vPos),1.);
 }
`
const railVertex = `
 attribute vec4 tint;
 varying vec2 st;
 varying vec4 paint;
 varying vec3 local;
 void main(){
   local=position;
   paint=tint;
   st=uv;
   project((modelMatrix*vec4(position,1.)).xyz);
 }
`
const lacquer = `
 varying vec2 st;
 varying vec4 paint;
 varying vec3 local;
 uniform sampler2D oak_wood_planks,asphalt_02,balloonLabel;
 ${altitudeDial}
 void main(){
   float m=round(paint.w);
   vec3 c=paint.rgb;
   float d=length(vPos);
   vec3 normal=normalize(cross(dFdx(vPos),dFdy(vPos)));
   vec3 ray=vPos/max(.001,d);
   if(dot(normal,ray)>.0)normal=-normal;
   vec3 glow=vec3(.0);
   float night=1.-smoothstep(.14,.891,day);
   float brass=.0;
   if(m==1.){
     vec3 wood=texture2D(oak_wood_planks,st*vec2(.613,.718)).rgb;
     c*=wood*vec3(1.84,1.95,2.49);
     brass=.053;
   }else if(m==2.){
     vec2 loom=st*vec2(23.,83.);
     float course=floor(loom.y);
     float flip=mod(course,2.);
     float side=sin(3.14159*(loom.x+flip));
     float weft=1.-abs(fract(loom.y)*2.-1.);
     float straw=.87+.074*hash(floor(loom*vec2(.19,1.)))+.084*hash(vec2(course,1.));
     float cut=smoothstep(.12,.244,abs(fract(.5+loom.x)-.5));
     float wicker=.62+.52*weft+.236*side-.099*(1.-cut);
     float fade=1.-smoothstep(.297,.944,fwidth(loom.y));
     c*=straw*mix(.91,wicker,fade);
   }else if(m==3.){
     glow=vec3(1.,.667,.269)*(.241+.991*night);
   }else if(m==4.){
     float strand=sin(st.x*192.+st.y*351.);
     c*=.824+.158*strand*(1.-smoothstep(4.,45.,d));
   }else if(m==5.){
     c=dialFace(st);
     glow+=c*(.259+.481*night);
   }else if(m==6.){
     c=texture2D(balloonLabel,vec2(.004,.503)+st*vec2(.992,.494)).rgb;
     glow=c*vec3(.98,.797,.576)*(.249+night*.727);
   }else if(m==7.){
     float flash=smoothstep(.679,.855,sin(clock*3.764));
     glow=vec3(2.65,.138,.044)*flash;
   }else if(m==8.){
     c=texture2D(asphalt_02,local.xz*.573).rgb;
   }else{
     brass=.497;
   }
   float key=.647+.39*max(.0,dot(normal,sun))+.13*normal.y;
   float fresnel=1.-abs(dot(normal,ray));
   c+=vec3(.568,.637,.671)*brass*(.18*fresnel+.78*pow(max(.0,dot(reflect(ray,normal),sun)),36.));
   float overhead=smoothstep(.041,2.872,local.y);
   float warmth=.113+.275*overhead;
   glow+=c*vec3(1.,.574,.279)*night*warmth;
   float shade=min(direct(vPos),linenShade(vPos));
   vec3 diffuse=lit(c)*key*mix(.197,1.,shade);
   finish(atmos(diffuse+glow,vPos),1.);
 }
`
// The reel stays on the field. The remaining cable bows into the wind
// and meets the central coupling below the floor of the gondola.
function tether() {
  const positions = [],
    uv = [],
    indices = [],
    N = 64
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j < 6; j++) {
      const t = (j * Math.PI) / 3
      positions.push(Math.sin(t) * 0.023, i / N, Math.cos(t) * 0.023)
      uv.push(j, i / N)
      if (i > 0) {
        const a = i * 6 + j,
          b = i * 6 + ((j + 1) % 6)
        indices.push(a - 6, b - 6, b, b, a, a - 6)
      }
    }
  }
  const g = geo({ position: [positions, 3], uv: [uv, 2] }, indices)
  const material = shader(
    `
   uniform vec4 spool;
   varying float gauge;
   void main(){
     vec3 p=vec3(${aerodrome.x}.,${aerodrome.grade + aerodrome.spool},${aerodrome.z}.);
     float s=position.y;
     p+=spool.xyz*s+vec3(position.x,0.,position.z);
     p.z+=spool.w*4.*s*(1.-s);
     gauge=uv.x*.89+p.y*62.;
     project(p);
   }
 `,
    `
   varying float gauge;
   void main(){
     vec3 c=vec3(.263,.273,.267)*(.86+.123*sin(gauge));
     finish(atmos(lit(c),vPos),1.);
   }
 `,
  )
  const part = mesh(g, material, 4)
  part.userData.kind = 'tether'
  return part
}
export function aerostat() {
  let cabin, envelope, rig, dock, line
  const cloth = [],
    baskets = [],
    cords = []
  const winch = aerodrome
  uni('captive', new T.Vector4())
  uni('spool', new T.Vector4())
  uni('basketAltitude', 0)
  function init() {
    uni('balloonLabel', cabinArt())
    const fabric = shader(envelopeVertex, hide, { mask })
    const wood = shader(railVertex, lacquer, { mask })
    function mount(g, m, r) {
      const piece = mesh(g, m, 1)
      piece.userData.rigidRadius = r
      piece.userData.kind = 'aerostat'
      return piece
    }
    envelope = mount((cloth[0] = silk(0)), fabric, 43)
    cabin = mount((baskets[0] = wicker(false)), wood, 4.58)
    rig = mount((cords[0] = suspensionRig(false)), wood, 43)
    dock = mount(winchPad(), wood, 5.69)
    dock.position.set(winch.x, winch.grade, winch.z)
    line = tether()
  }
  return (p, clock, fast) => {
    const q = p.aerostat
    const eye = U.eye.value
    const at = q ? q.pose : basketPose(null)
    const distance = Math.hypot(wrap(eye.x - at.x), eye.z - at.z, eye.y - at.y)
    const seen = distance < (fast ? 4140 : 6280)
    const delta = -26.24 * Math.sin(at.roll)
    const dY = at.y + 26.24 * Math.cos(at.roll) + 1.41
    const angle = (at.x + delta * Math.cos(at.turn) - eye.x) / R
    U.captive.value.set(
      (R - dY) * Math.sin(angle),
      dY - eye.y + (R - dY) * (1 - Math.cos(angle)),
      at.z - delta * Math.sin(at.turn) - eye.z,
      seen ? 1 - smoothBand(distance) : 0,
    )
    if (!cabin) {
      if (!seen) return
      init()
    }
    envelope.visible = seen
    cabin.visible = seen && distance < 1380
    rig.visible = seen && distance < 961
    dock.visible = seen && distance < 1250
    line.visible = !!q && q.line > 0.001
    if (!seen) return
    const level = distance < (fast ? 110 : 194) ? 2 : distance < 681 ? 1 : 0
    const close = distance < (fast ? 54 : 121) ? 1 : 0
    envelope.geometry = cloth[level] ??= silk(level)
    cabin.geometry = baskets[close] ??= wicker(true)
    rig.geometry = cords[close] ??= suspensionRig(true)
    for (const part of [envelope, cabin, rig]) {
      part.position.set(at.x, at.y, at.z)
      part.rotation.set(0, at.turn, at.roll, 'YXZ')
    }
    U.spool.value.set(...coupling(at))
    U.basketAltitude.value = at.height
  }
}
