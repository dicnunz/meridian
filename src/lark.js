import { prepared } from './preparation.js'
import * as T from 'three'
import { uni, mesh, shader, U, camera } from './render.js'
import { clamp, mix, smooth, R, ground } from './land.js'
import { support } from './swell.js'
import { floatWake } from './floatWake.js'
import { airframe } from './airframe.js'
import { ports, eyeHeight } from './airroute.js'
import { cockpitBody, airbornePilot } from './flightCabin.js'
import { flightInstruments, flightReadout } from './flightInstruments.js'

const skin = `
  attribute vec4 tint;
  varying vec2 st;
  varying vec3 outward,hull;
  varying vec4 paint;
  varying float aboardPlane;
  uniform vec4 flightPose,flightMotor,flightSpeed;
  mat2 pivot(float angle){
    return mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  }
  void main(){
    vec3 point=position;
    vec3 n=normal;
    vec3 base=modelMatrix[3].xyz;
    float code=tint.w;
    bool useFlight=flightSpeed.w>.5&&length(base-eye)<92.;
    aboardPlane=useFlight?flightSpeed.w:0.;
    float pull=flightSpeed.z,aileron=flightMotor.w;
    if(code==14.){
      float shaft=useFlight?flightMotor.x:.183;
      mat2 r=pivot(shaft);
      point.xy=r*(point.xy-vec2(0.,1.69))+vec2(0.,1.69);
      n.xy=r*n.xy;
    }else if(useFlight){
      if(code==25.){
        // Control column turns the same way as the commanded bank.
        mat2 r=pivot(.724*aileron);
        point.xy=r*(point.xy-vec2(-.316,1.726))+vec2(-.316,1.726);
        n.xy=r*n.xy;
        point.z+=.064*pull;
      }else if(code==26.){
        mat2 r=pivot(-.69*flightMotor.z);
        point.yz=r*(point.yz-vec2(1.68,-.54))+vec2(1.68,-.54);
        n.yz=r*n.yz;
      }else if(code==21.||code==22.||code==24.){
        float aft=code==24.?4.476:.813;
        float h=code==24.?1.942+.052*abs(point.x):2.621+.026*abs(point.x);
        float a=code==21.?-.284*aileron*sign(point.x):code==22.?
          .326*(1.-smoothstep(47.,93.,flightSpeed.x)):-pull*.26;
        mat2 r=pivot(a);
        point.yz=r*(point.yz-vec2(h,aft))+vec2(h,aft);
        n.yz=r*n.yz;
      }else if(code==23.){
        float d=point.y<.5?2.981:4.826;
        mat2 r=pivot(-.178*aileron);
        point.xz=r*(point.xz-vec2(0.,d))+vec2(0.,d);
        n.xz=r*n.xz;
      }
    }
    hull=position;
    paint=tint;
    st=uv;
    outward=mat3(modelMatrix)*n;
    vec3 q=mat3(modelMatrix)*(point-vec3(.0,1.65,.0));
    float a=(base.x-eye.x)/R;
    q.xy=pivot(a)*q.xy;
    vPos=bend(base)+q;
    gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
    if(casting){
      gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;
    }
    depth=gl_Position.w+1.;
    placeDepth();
  }`
const common = `
  varying vec2 st;
  varying vec3 outward,hull;
  varying vec4 paint;
  varying float aboardPlane;
  vec3 highlight(vec3 dir){
    return mix(vec3(.32,.381,.314)*(.14+.86*day),air(dir),smoothstep(-.12,.08,dir.y));
  }
  vec3 exteriorNormal(){
    float size=dot(outward,outward);
    vec3 n=size>.00001?outward*inversesqrt(size):normalize(cross(dFdx(vPos),dFdy(vPos)));
    if(dot(n,vPos)>0.)n=-n;
    return n;
  }
`
const lacquer =
  common +
  flightReadout +
  `
  void main(){
    float id=floor(paint.w+.5);
    if(id==14.&&aboardPlane>.5&&flightMotor.y>421.)discard;
    if(id>=40.){
      vec3 screen;
      if(id<48.){
        if(length(st-.5)>.5)discard;
        screen=clockFace(int(id-40.),st);
      }else if(id==48.)screen=texture2D(flightMap,st).rgb;
      else screen=texture2D(flightFaces,st*vec2(.499,.165)).rgb;
      vec3 n=exteriorNormal();
      vec3 v=normalize(vPos);
      vec3 ref=highlight(reflect(v,n));
      screen*=vec3(1.,.866,.707)+vec3(.0,.134,.293)*day;
      screen+=ref*(.066+.14*pow(1.-max(0.,dot(-v,n)),3.));
      finish(atmos(screen,vPos),1.);
      return;
    }
    vec3 c=paint.rgb;
    vec3 n=exteriorNormal();
    vec3 v=normalize(vPos),r=reflect(v,n);
    vec3 h=normalize(sun-v);
    float f=clamp(1.+dot(v,n),.0,1.);
    float d=length(vPos);
    float detail=1.-smoothstep(23.,86.,d);
    float front=max(.0,dot(n,sun));
    float shade=direct(vPos);
    float gloss=.054;
    float reflectance=.038;
    float exponent=27.;
    vec3 emission=vec3(.0);
    if(id==11.||id==12.||id==13.){
      vec2 uv=id==11.?vec2(.001,.167)+st*vec2(.498,.165):
        id==12.?vec2(.502,.001)+st*vec2(.246,.331):vec2(.752,.002)+st*vec2(.246,.328);
      c=texture2D(flightFaces,uv).rgb;
      if(id==13.)emission+=c*.47;
    }
    if(id==1.||id==2.||id==11.||id==12.||id==21.||id==22.||id==24.){
      gloss=.68;
      reflectance=.11;
      exponent=94.;
      if(detail>.0){
        vec2 plane=abs(n.y)>.63?hull.xz:hull.zy;
        float grime=noise(plane*3.91);
        float grain=noise(plane*vec2(132.,174.));
        vec2 uv=plane*vec2(1.33,1.71);
        vec2 edge=abs(fract(uv+.5)-.5);
        vec2 aa=max(.00001+fwidth(uv),vec2(.0001));
        float seam=1.-smoothstep(.0,.0028+.7*aa.x,edge.x);
        float line=1.-smoothstep(.0,.0018+.6*aa.y,edge.y);
        float rivet=length(vec2(edge.x-.018,abs(fract(uv.y*11.+.5)-.5)/11.));
        float bolt=1.-smoothstep(.005,.008,rivet);
        float visible=1.-smoothstep(.001,.031,max(aa.x,aa.y));
        float wear=.912+.117*grime+.039*grain-(.23*seam+.161*line+.313*bolt)*visible;
        c*=mix(1.,wear,detail);
      }
    }else if(id==3.){
      gloss=1.199;
      reflectance=.376;
      exponent=168.;
      c*=.96+.083*noise(hull.xz*vec2(483.,81.));
    }else if(id==8.||id==9.||id==10.){
      float flash=smoothstep(.834,.982,sin(clock*5.672));
      float watt=id==8.?1.:id==9.?1.62:flash*1.51;
      emission=c*watt*(aboardPlane>.5?1.12:.187);
      reflectance=.22;
    }else if(id==16.||id==17.||id==4.||id==25.){
      float grain=noise((hull.xy+hull.z*vec2(.245,.639))*463.);
      c*=.895+.171*grain;
      gloss=id==16.?.114:.073;
    }else if(id==18.)emission=c*(.86+.214*day);
    if(id==5.)gloss=reflectance=.0;
    if(id==4.||id==16.||id==17.||id==25.||id==26.){
      shade=mix(.806,shade,.369);
      emission+=c*(.093+.159*(1.-day))*vec3(1.,.762,.463);
    }
    float key=.633+.122*n.y+.457*front;
    float spec=pow(max(.0,dot(n,h)),exponent)*gloss;
    float fresnel=pow(f,4.);
    vec3 ref=highlight(r);
    vec3 col=mix(lit(c*key),ref,reflectance*(.711+.26*fresnel));
    col+=ref*fresnel*.086+lit(vec3(1.,.896,.77)*spec);
    col+=lit(c)*.072*max(.0,-n.y);
    finish(atmos(col*shade+emission+streetBounce(c),vPos),1.);
  }`

const glass =
  common +
  `
  uniform vec4 flightMotor;
  void main(){
    vec3 dir=normalize(vPos);
    if(paint.w>14.5){
      if(aboardPlane<.5||flightMotor.y<421.)discard;
      vec2 disc=hull.xy-vec2(.0,1.69);
      float radius=length(disc);
      float wave=sin(3.*atan(disc.y,disc.x)+21.*clock+radius*.633);
      float feather=1.-smoothstep(1.141,1.218,radius);
      float mask=.113+.076*pow(wave,4.);
      mask*=.591+.409*smoothstep(.55,.911,radius);
      mask*=feather*smoothstep(.108,.256,radius);
      vec3 c=mix(vec3(.12,.147,.153),vec3(.82,.277,.131),smoothstep(1.067,1.16,radius));
      finish(atmos(lit(c),vPos),mask);
      return;
    }
    vec3 n=exteriorNormal();
    vec3 sky=highlight(reflect(dir,n));
    float glancing=pow(1.-abs(dot(n,dir)),4.);
    vec3 tint=mix(sky,lit(paint.rgb),.172);
    float film=aboardPlane>1.5?.056:.285;
    film+=glancing*.413;
    float sunspot=pow(max(0.,dot(reflect(dir,n),sun)),211.);
    tint+=vec3(1.1,.825,.51)*sunspot;
    finish(atmos(tint,vPos),min(.95,film+.29*sunspot));
  }`

const angles = new T.Euler(),
  basis = new T.Quaternion(),
  head = new T.Quaternion()
const pivot = new T.Vector3(),
  focus = new T.Vector3(),
  offset = new T.Vector3()
function cockpitView(p, t) {
  const q = p.plane
  if (!q.outside) {
    const shake = q.rpm * 0.00000051
    offset.set(-0.316 + shake * Math.sin(t * 52), eyeHeight - 1.65 + shake * Math.cos(t * 63), 0.073)
    offset.applyQuaternion(basis)
    // The world chart shrinks by (R-h)/R at altitude. Convert only the
    // offset of the eye so the instrument panel remains at arm's length.
    offset.x *= R / (R - pivot.y)
    U.eye.value.copy(pivot).add(offset)
    head.setFromEuler(angles.set(p.pitch, p.heading - p.yaw, 0, 'YXZ'))
    camera.quaternion.copy(basis).multiply(head)
  } else {
    const f = Math.tan((camera.fov * Math.PI) / 360)
    const aspect = camera.aspect
    const scale = clamp(0.618 / f, 0.824, 1.707) * clamp(1.297 / aspect, 1, 2.672)
    const boom = scale * (13.26 + Math.min(p.v, 75) * 0.021)
    const pitch = clamp(p.pitch + 0.071, -1.172, 0.381)
    const reach = boom * Math.cos(pitch)
    const x = pivot.x - (Math.sin(p.yaw) * reach * R) / (R - pivot.y),
      z = pivot.z + Math.cos(p.yaw) * reach
    const level = Math.max(0.364, ground(x, z) + 1.54)
    const y = Math.max(level, pivot.y - boom * Math.sin(pitch) + 1.021)
    U.eye.value.set(x, y, z)
    const height = Math.atan2(pivot.y - y, reach)
    camera.rotation.set(height + 0.061 + 0.081 * q.pitch, -p.yaw, p.roll * 0.126, 'YXZ')
  }
}
export function aircraft() {
  let full, far, body, pilot, clear, paint
  const display = flightInstruments()
  const hangar = [],
    wake = floatWake()
  function init() {
    const cached = prepared('lark')
    if (cached) [far, full, body, pilot] = cached
    else far = airframe(true)
    paint = shader(skin, lacquer, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
    clear = shader(skin, glass, { transparent: true, depthWrite: false, forceSinglePass: true })
  }
  function setup(g, material = paint) {
    const piece = mesh(g, material, material === clear ? 3 : 1)
    piece.layers.enable(1)
    piece.userData.rigidRadius = 8.316
    piece.userData.kind = 'plane'
    return piece
  }
  function add(port, p, t, active) {
    if (!far) init()
    const x = active ? p.x : port.x,
      z = active ? p.z : port.z
    const d = Math.hypot(p.x - x, p.z - z, p.y)
    const detailed = active || d < (U.fast.value ? 31 : 87)
    if (detailed && !full) {
      full = airframe()
      body = cockpitBody()
      pilot = airbornePilot()
    }
    const build = detailed ? full : far
    const slot =
      hangar[port.index] ??
      (hangar[port.index] = {
        hull: setup(build.outer),
        windows: setup(build.glass, clear),
      })
    slot.hull.geometry = build.outer
    slot.windows.geometry = build.glass
    if (detailed && !slot.cabin) {
      slot.cabin = setup(body)
      slot.pilot = setup(pilot)
    }
    const waves = active ? null : support(x, z, port.yaw, t, p.storm || 0)
    const y = active ? p.plane.h + p.bob : waves.lift
    pivot.set(x, 1.65 + y, z)
    basis.setFromEuler(
      angles.set(
        active ? p.plane.pitch + (p.plane.waterPitch || 0) : waves.pitch,
        active ? -p.heading : -port.yaw,
        active ? p.roll : waves.heel,
        'YXZ',
      ),
    )
    for (let part of Object.values(slot)) {
      part.visible = part === slot.pilot ? active && p.plane.outside : part !== slot.cabin || detailed
      part.position.copy(pivot)
      part.quaternion.copy(basis)
    }
    if (active) cockpitView(p, t)
  }
  return (p, t) => {
    for (const port of ports) {
      const active = p.mode === 'plane' && p.plane?.port === port.index
      const distance = Math.hypot(p.x - port.x, p.y, p.z - port.z)
      if (active || distance < (U.fast.value ? 391 : 1116)) add(port, p, t, active)
      else if (hangar[port.index])
        for (const part of Object.values(hangar[port.index])) part.visible = false
    }
    if (far) display(p, t)
    wake(p)
  }
}
