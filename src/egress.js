import * as T from 'three'
import { Batch } from './batch.js'
import {
  throat,
  rim,
  shell,
  milk,
  blue,
  slate,
  enamel,
  carbon,
  soot,
  amber,
  ice,
  copper,
  orange,
  nickel,
  brass,
} from './shuttle.js'
import { lock } from './south.js'
import { dockRadius, dockAngle, dockZ } from './launch.js'
import { rotationRate } from './orbit.js'

const { sin, cos, PI, abs, hypot } = Math
const tau = PI * 2,
  sides = [-1, 1]
const point = (angle, radius, z) => [cos(angle) * radius, sin(angle) * radius, z]
const iron = 0x6e7a82,
  teal = 0x59ffcf

// The carriage has been released from the bay. Lock the pilot to the
// rotating tube for the first leg, including the time to open the doors.
function hatch(b) {
  const ring = (z, r, w, h, c, m = 5) => rim(b, 0, 0, z, r, w, h, c, m, 64)
  ring(8.83, 8.124, 8.936, 1.144, slate)
  ring(8.659, 8.236, 8.591, 0.217, brass)
  ring(8.798, 7.941, 8.177, 0.161, ice, 7)
  ring(10.235, 7.883, 8.651, 0.128, carbon)
  for (let s of sides) {
    const origin = (s === 1 ? -0.5 : 0.5) * PI
    const m = s === 1 ? 100 : 200
    const half = (z, inner, outer, depth, c, t) =>
      throat(b, 0, 0, z, inner, outer, depth, c, m + t, 44, origin, origin + PI)
    // Each moving leaf has thickness, a rubber seal and a service plate.
    half(10.716, 8.53, 0.0, 0, 0x495964, 1)
    half(11.24, 8.53, 0.0, 0, iron, 1)
    half(10.716, 8.53, 8.53, 0.524, carbon, 5)
    const plate = (z, r, w, h, c, t) => {
      half(z, r, w, 0, c, t)
      half(z, r, r, h, c, t)
      half(z, w, w, h, c, t)
    }
    plate(10.657, 6.821, 7.91, 0.079, carbon, 2)
    plate(10.595, 6.921, 7.053, 0.069, ice, 7)
    plate(10.625, 7.48, 7.951, 0.094, orange, 3)
    plate(10.625, 5.874, 6.81, 0.097, enamel, 1)
    plate(10.6, 2.717, 2.81, 0.134, copper, 5)
    plate(10.61, 0.0, 2.412, 0.114, carbon, 5)
    plate(10.593, 2.257, 2.38, 0.071, amber, 6)
    plate(10.601, 0.0, 2.182, 0.071, blue, 1)
    for (let j = 0; j < 13; j++) {
      const a = origin + (PI * (j + 0.5)) / 13
      b.beam(point(a, 2.653, 10.629), point(a, 5.911, 10.633), 0.144, nickel, m + 5)
      b.beam(point(a, 5.72, 10.551), point(a, 6.826, 10.583), 0.298, slate, m + 5)
      b.beam(point(a, 5.927, 10.398), point(a, 6.581, 10.394), 0.103, teal, m + 8)
      b.beam(point(a, 3.264, 10.64), point(a, 4.483, 10.599), 0.279, carbon, m + 2)
    }
    b.box(s * 0.107, 0, 10.811, 0.214, 16.937, 0.916, soot, m + 2)
    b.box(s * 0.236, 0, 10.372, 0.137, 15.631, 0.083, copper, m + 5)
    for (let j of [-1, 1]) {
      b.box(s * 0.526, j * 4.314, 10.451, 0.519, 3.714, 0.415, slate, m + 1)
      b.box(s * 0.548, j * 4.312, 10.227, 0.233, 2.713, 0.06, amber, m + 6)
    }
    // Half the stencil on each leaf, in registration at closure.
    const x0 = s > 0 ? 1.713 : 0,
      x1 = s > 0 ? 0 : -1.713
    b.quad(
      [x0, -0.863, 10.272],
      [x1, -0.863, 10.272],
      [x1, 0.863, 10.272],
      [x0, 0.863, 10.272],
      milk,
      m + (s > 0 ? 16 : 17),
    )
  }
  // Far wall behind the docking sight. The amber rings are a distinct
  // reference for the pilot approaching the now sealed transfer chamber.
  throat(b, 0, 0, -12.019, 8.781, 0.0, 0, slate, 2, 52)
  ring(-11.968, 7.431, 8.541, 0.171, carbon)
  ring(-11.831, 7.318, 7.449, 0.089, ice, 7)
  ring(-11.879, 6.811, 7.258, 0.127, orange, 3)
  ring(-11.816, 3.296, 4.416, 0.318, enamel)
  ring(-11.77, 3.511, 3.664, 0.316, amber, 6)
  ring(-11.866, 2.453, 3.261, 0.287, carbon)
  throat(b, 0, 0, -11.821, 0.0, 2.47, 0, blue, 1, 48)
  b.quad(
    [-1.987, -1.006, -11.726],
    [1.987, -1.006, -11.726],
    [1.987, 1.006, -11.726],
    [-1.987, 1.006, -11.726],
    milk,
    10,
  )
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    b.beam(point(a, 4.494, -11.681), point(a, 6.766, -11.748), 0.254, i % 4 === 0 ? orange : slate, 5)
    b.beam(
      point(a, 4.641, -11.458),
      point(a, 6.584, -11.543),
      0.128,
      i % 4 === 0 ? amber : nickel,
      i % 4 === 0 ? 6 : 5,
    )
  }
}

// The luminous tracks are independent of the repeating structural bays.
// Their pulse travels with the carriage to communicate direction of travel.
function guideway(b) {
  const end = lock.length
  const ring = (z, r, w, h, c, m = 5, n = 40) => rim(b, 0, 0, z, r, w, h, c, m, n)
  const segments = 24
  const step = (end + 12) / segments
  for (let i = 0; i < segments; i++) {
    const z = i * step - 12
    throat(b, 0, 0, z, 8.74, 8.74, step + 0.018, 0x516170, 2, 64)
    if (i) {
      ring(z - 0.369, 8.27, 8.776, 0.739, slate)
      ring(z - 0.449, 8.233, 8.694, 0.097, nickel)
      ring(z + 0.336, 8.233, 8.694, 0.127, nickel)
      ring(z - 0.074, 8.194, 8.291, 0.148, carbon, 1)
      ring(z + 1.813, 8.431, 8.816, 0.541, iron, 2)
      ring(z - 1.776, 8.571, 8.798, 0.081, iron)
      ring(z + 0.616, 8.401, 8.647, 0.093, ice, i % 3 === 0 ? 7 : 8)
      ring(z - 0.971, 8.401, 8.647, 0.077, i % 3 === 0 ? amber : ice, i % 3 === 0 ? 6 : 8)
      if (i % 3 === 0) {
        ring(z + 14.236, 8.082, 8.767, 0.623, soot)
        ring(z + 14.164, 8.23, 8.694, 0.823, copper)
        ring(z + 14.081, 8.017, 8.368, 0.181, amber, 6)
        ring(z + 14.826, 8.026, 8.371, 0.142, amber, 6)
      }
    }
    for (let k = 0; k < 12; k++) {
      const a = (k * tau) / 12,
        lit = k % 3 === 1
      b.beam(
        point(a, 8.477, z + 2.2),
        point(a, 8.477, z + step - 1.791),
        0.421,
        k % 3 === 0 ? slate : iron,
        1,
      )
      b.beam(
        point(a, 8.191, z + 4.73),
        point(a, 8.191, z + step - 4.797),
        0.163,
        lit ? amber : nickel,
        lit ? 6 : 5,
      )
      if (k % 3 === 0) {
        b.beam(point(a, 7.968, z - 0.74), point(a, 7.968, z + step - 0.73), 0.418, blue, 5)
        b.beam(point(a, 7.723, z + 2.87), point(a, 7.723, z + step - 3.34), 0.14, ice, 9)
        for (let j = 0; j < 5; j++) {
          const t = z + 4.91 + j * 5.789
          b.beam(point(a - 0.044, 8.339, t), point(a - 0.044, 8.339, t + 2.08), 0.171, enamel, 13)
          b.beam(point(a + 0.044, 8.339, t), point(a + 0.044, 8.339, t + 2.08), 0.171, enamel, 13)
        }
      } else {
        b.beam(point(a, 8.681, z + 2.69), point(a + PI / 12, 8.472, z + step - 2.07), 0.201, slate)
        b.beam(point(a, 8.681, z + 2.69), point(a - PI / 12, 8.472, z + step - 2.07), 0.201, slate)
      }
      if (i > 0) {
        b.beam(point(a, 8.069, z - 0.266), point(a, 8.069, z + 0.249), 0.367, carbon, 5)
        b.beam(point(a, 7.967, z - 0.337), point(a, 7.967, z + 0.35), 0.081, lit ? amber : ice, lit ? 6 : 7)
      }
    }
  }
  for (let s of sides) {
    b.box(1.89 * s, -7.733, (end - 12) * 0.5, 0.261, 0.297, end + 12, carbon, 5)
    b.box(1.89 * s, -7.526, (end - 12) * 0.5, 0.119, 0.093, end + 12, orange, 6)
  }
}

function berth(b) {
  // From outside the pressure ring this is a real structure in the
  // revolving reference frame. Even in free flight the collar remains
  // visible, with the tube sealed and the navigation beacons running.
  const end = lock.length
  b.origin(0, 0, end)
  const ring = (z, r, w, h, c, m = 14, n = 56) => rim(b, 0, 0, z, r, w, h, c, m, n)
  throat(b, 0, 0, -802, 10.642, 10.642, 801.758, slate, 14, 56)
  throat(b, 0, 0, -471, 17.713, 12.011, 262, iron, 14, 56)
  ring(-231, 11.876, 14.136, 24.4, shell)
  ring(-179, 10.413, 14.721, 25.1, carbon)
  ring(-171, 14.474, 14.924, 7.811, enamel)
  ring(-161, 14.43, 14.852, 1.412, amber, 6)
  for (let i = 0; i < 7; i++) {
    const z = -148.091 + i * 21
    ring(z, 10.527, 11.796, 3.146, i % 3 === 2 ? orange : shell)
  }
  ring(-12.31, 10.202, 13.137, 5.341, carbon)
  ring(-6.919, 10.006, 14.913, 6.128, enamel)
  ring(-1.513, 10.251, 13.687, 2.052, blue)
  ring(-1.039, 8.365, 10.424, 1.281, carbon)
  ring(-0.147, 8.718, 9.84, 0.721, shell)
  ring(0.131, 8.404, 8.647, 0.161, ice, 7)
  ring(0.259, 9.072, 9.593, 0.416, orange, 15)
  ring(0.243, 10.671, 11.531, 0.443, shell)
  ring(0.043, 12.428, 13.114, 0.687, nickel)
  ring(0.128, 13.164, 13.481, 0.52, amber, 6)
  ring(-0.849, 13.687, 14.601, 0.859, carbon)
  ring(0.531, 14.016, 14.363, 0.39, ice, 8)
  for (let j = 0; j < 36; j++) {
    const a = (j * tau) / 36
    const ray = (r, z) => point(a, r, z)
    b.beam(ray(11.396, 0.73), ray(12.397, 0.719), 0.781, j % 3 === 0 ? orange : enamel, 14)
    b.beam(ray(11.653, 1.149), ray(12.163, 1.16), 0.238, j % 3 === 0 ? teal : carbon, j % 3 === 0 ? 8 : 14)
    if (j % 3 === 0) {
      b.beam(ray(13.829, -21.1), ray(11.127, -31.7), 0.957, slate, 14)
      b.beam(ray(13.819, -21.217), ray(13.811, -5.109), 1.074, shell, 14)
      b.beam(ray(10.696, -151), ray(10.696, -12.663), 1.073, enamel, 14)
      b.beam(ray(14.903, -215.626), ray(11.366, -129.721), 1.636, iron, 14)
      for (let i = 0; i < 3; i++) {
        const z = i * 31.31 - 128
        b.beam(ray(11.241, z + 11.586), ray(11.241, z + 19.092), 0.442, ice, 7)
      }
    }
  }
  for (let s of sides) {
    b.box(s * 15.141, 0, -5.317, 4.41, 7.27, 11.331, slate, 14)
    b.box(s * 15.343, 0, 0.256, 3.787, 6.574, 0.467, shell, 14)
    b.box(s * 15.686, 0, 0.496, 2.716, 5.813, 0.331, blue, 14)
    for (let j = -2; j <= 2; j++)
      b.box(s * 15.734, 1.069 * j, 0.744, 2.199, 0.586, 0.357, ice, j === 0 ? 7 : 9)
    b.box(s * 16.391, 0.046, -1.001, 1.516, 1.684, 7.267, iron, 14)
    b.box(s * 16.391, 0.054, 2.411, 1.193, 1.239, 1.142, 0xff6039, 12)
    b.box(0, s * 14.834, -3.138, 11.717, 5.879, 7.675, slate, 14)
    b.box(0, s * 14.937, 0.753, 10.412, 5.38, 0.636, carbon, 14)
    const h = 14.936 * s
    b.quad(
      [-4.824, h - 2.451, 1.093],
      [4.824, h - 2.451, 1.093],
      [4.824, h + 2.451, 1.093],
      [-4.824, h + 2.451, 1.093],
      milk,
      10,
    )
  }
  b.origin(0, 0, 0)
}

function clearance() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const g = canvas.getContext('2d', { alpha: false })
  g.fillStyle = '#102632'
  g.fillRect(0, 0, 1024, 512)
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.fillStyle = '#ffb037'
  g.font = 'bold 419px Arial'
  g.fillText('03', 512, 204)
  for (let s of sides) {
    const x = 512 + s * 373
    for (let j = 0; j < 6; j++) {
      g.fillStyle = j === 0 || j === 5 ? '#eff6e3' : j === 1 || j === 4 ? '#4c93a4' : '#295664'
      g.fillRect(x - 52, j * 51 + 41, 104, 31)
    }
  }
  g.fillStyle = '#e9f3ed'
  g.font = 'bold 58px Arial'
  g.letterSpacing = '8px'
  g.fillText('SOUTH TERMINAL', 516, 437)
  const t = new T.CanvasTexture(canvas)
  t.anisotropy = 4
  return t
}
function tunnel(common) {
  const b = new Batch()
  hatch(b)
  guideway(b)
  berth(b)
  const uniforms = {
    clock: common.clock,
    centre: { value: new T.Vector3() },
    dir: { value: new T.Vector2() },
    cycle: { value: new T.Vector4() },
    stencil: { value: clearance() },
  }
  const program = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
      attribute vec4 tint;
      uniform vec3 centre;
      uniform vec2 dir;
      uniform vec4 cycle;
      varying vec3 p,toEye;
      varying vec4 hue;
      varying vec2 st;
      varying float distanceW;
      void main(){
        hue=tint;
        st=uv;
        p=position;
        float door=floor(tint.w/100.);
        if(door>.5){
          p.x+=(door>1.5?-1.:1.)*9.746*cycle.x;
          hue.w-=door*100.;
        }
        mat2 swivel=mat2(dir.x,dir.y,-dir.y,dir.x);
        // The local origin is subtracted on the CPU in double precision.
        // Crossing the pressure seal at low speed retains sub-mm precision.
        vec3 sight=centre+vec3(swivel*p.xy,p.z);
        toEye=-vec3(sight.xy*swivel,sight.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(sight*.316,1.);
        distanceW=1.+gl_Position.w;
        gl_Position.z=.0;
      }
    `,
    fragmentShader: `
      uniform vec2 dir;
      uniform vec4 cycle;
      uniform sampler2D stencil;
      uniform float clock;
      varying vec3 p,toEye;
      varying vec4 hue;
      varying vec2 st;
      varying float distanceW;
      const float PI=3.14159265;
      const float end=${lock.length}.;
      float rnd(vec2 q){
        vec3 v=fract(q.xyx*.1061);v+=dot(v,v.yzx+29.561);
        return fract((v.x+v.z)*v.y);
      }
      float mask(float a,float w){
        float bw=clamp(fwidth(a)*.47,.0007,.5);
        float f=abs(fract(a+.5)-.5);
        return mix(1.-smoothstep(w-bw,w+bw,f),2.*w,smoothstep(.17,.51,bw));
      }
      float line(float a,float w){
        float bw=clamp(fwidth(a)*.47,.0007,.43);
        return 1.-smoothstep(w-bw,w+bw,abs(a));
      }
      void main(){
        gl_FragDepth=log2(max(.00001,distanceW))*.0581575;
        float d=length(toEye);
        vec3 view=toEye/max(.0001,d);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        if(dot(n,view)<.0)n=-n;
        float grazing=pow(1.-clamp(dot(n,view),0.,1.),3.);
        vec3 c=hue.rgb;
        float m=floor(hue.w+.5);
        vec2 uv=st;
        if(m==10.||m==16.||m==17.){
          if(m!=10.)uv.x=uv.x*.5+(m==17.?.5:0.);
          gl_FragColor=vec4(texture2D(stencil,uv).rgb*1.073,1.);
          return;
        }
        float z=p.z;
        float r=length(p.xy);
        float a=atan(p.y,p.x+.00001);
        float gate=exp(-abs(z-10.5)*.241)+exp(-abs(z+11.)*.241);
        float room=1.-smoothstep(5.,34.,z);
        float edge=smoothstep(end-82.,end,z);
        vec2 plate=vec2((a/PI+.5)*18.,(z+12.)*.1420118);
        if(abs(n.z)>.684)plate=vec2((a/PI+.5)*24.,r);
        if(z<14.&&r<7.62)plate=p.xy*vec2(.413,.54);
        vec2 tile=floor(plate);
        float joint=mask(plate.x,.0057)+mask(plate.y,.0056);
        float stripe=mask(plate.y*2.,.0021);
        float rivet=mask(plate.y+.0227,.0057)*mask(plate.x*4.,.029);
        float groove=mask(plate.x*8.,.068)*line(fract(plate.y)-.366,.184);
        float aa=1.-smoothstep(9.,121.,d);
        float scuff=rnd(floor(plate*163.));
        float coat=.936+.113*rnd(tile)+.119*aa*(scuff-.5)-.611*joint-.21*stripe-.51*rivet;
        if(m==2.)coat*=.948-.393*groove;
        c*=max(.112,coat);
        if(m==3.||m==15.){
          c=mix(vec3(.122,.153,.187),vec3(1.,.529,.098),mask(19.*a/PI+r*.347,.316));
        }
        float interval=(z+12.)*24./(end+12.);
        float support=exp(-abs(fract(interval+.5)-.5)*13.);
        float longitudinal=pow(.5+.5*cos(a*4.),9.);
        float screen=abs(cos(a*6.));
        float running=.31+.69*smoothstep(.462,.989,screen);
        float nearEye=1./(1.+.00194*d*d);
        float outwards=cycle.w;
        float wave=fract((z*-.0284+clock*1.349)*outwards);
        float pulse=smoothstep(.742,.897,wave)*(1.-smoothstep(.928,.999,wave));
        float operating=cycle.z;
        vec3 glow=vec3(0.);
        if(m==6.)glow=.182*c+vec3(1.464,.737,.211);
        if(m==7.)glow=.063*c+vec3(.911,1.502,1.963);
        if(m==8.)glow=mix(vec3(.94,.396,.117),vec3(.23,1.34,.987),operating);
        if(m==9.)glow=mix(vec3(.23,.41,.613),vec3(.46,1.45,1.93),.152+.836*pulse);
        if(m==12.)glow=vec3(2.236,.267,.049)*(.231+pow(max(.0,cos(clock*4.69)),4.));
        if(m==13.)glow=vec3(.32,1.326,1.187)*(.013+pulse);
        vec3 blue=vec3(.721,.899,1.13),gold=vec3(1.201,.746,.318);
        vec3 light=blue*(.17+.529*nearEye+.219*support+.241*running+.118*longitudinal);
        light+=gold*(.18*gate+.21*room);
        light*=.791+.317*max(.0,n.y);
        vec3 spec=vec3(.18,.463,.665)*grazing*(.178+.292*nearEye);
        vec3 h=reflect(-view,n);
        spec+=blue*.276*pow(max(.0,dot(h,normalize(vec3(-.01,.676,-1.)))),44.);
        spec+=gold*.243*pow(max(.0,dot(h,normalize(vec3(.74,.157,1.)))),36.);
        if(z<13.93){
          float rings=line(r-7.061,.091)+line(r-2.35,.074)+line(r-3.58,.071)*step(z,0.);
          light+=rings*.28*blue;
        }
        if(m>13.5||edge>.0){
          vec3 s=vec3(mat2(dir.x,-dir.y,dir.y,dir.x)*vec2(-.326185,.720532),.611911);
          float sun=max(0.,dot(s,n));
          float shine=pow(max(.0,dot(h,s)),32.);
          float exterior=m>=14.?1.:edge;
          light=mix(light,vec3(.196,.244,.328)+sun*vec3(.968,.895,.846),exterior);
          spec+=shine*.571*exterior;
        }
        if(r>9.62&&p.z<end-68.&&m<13.5&&m!=6.&&m!=7.)c*=.731;
        vec3 pbr=(c*light+spec*(m==5.?1.:.39))+glow;
        float falloff=1.-exp(-d*.001076);
        float farSide=1.-smoothstep(end-34.,end+8.,p.z);
        pbr=mix(pbr,vec3(.161,.23,.331),falloff*.636*farSide);
        gl_FragColor=vec4(pbr,1.);
      }
    `,
  })
  const object = new T.Mesh(b.build(), program)
  object.frustumCulled = false
  object.visible = false
  return object
}
export function egress(scene, common) {
  let tube
  return (q, time, draw) => {
    if (!draw) {
      if (tube) tube.visible = false
      common.bore.value.z = 0
      return
    }
    const angle = dockAngle + time * rotationRate,
      dx = cos(angle),
      dy = sin(angle)
    const x = dockRadius * dy,
      y = -dockRadius * dx
    const g = q.gate
    if (!g?.tube && hypot(x - q.x, y - q.y, dockZ + lock.length * 0.001 - q.z) > 4.62) return
    if (!tube) {
      tube = tunnel(common)
      scene.add(tube)
    }
    common.bore.value.set(x, y, 1)
    const u = tube.material.uniforms
    u.dir.value.set(dx, dy)
    u.centre.value.set((x - q.x) * 1000, (y - q.y) * 1000, (dockZ - q.z) * 1000)
    u.cycle.value.set(g?.lock || 0, g?.distance || 0, g ? 1 : 0, g?.inbound ? -1 : 1)
    tube.visible = true
  }
}
