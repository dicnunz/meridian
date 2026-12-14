import * as T from 'three'
import { pilotRig, pilotPose, cabinSides, suit } from './pilot.js'
import { Shipyard } from './hull.js'
import { homeLook } from './orbit.js'
import { clamp, mod } from './land.js'

const iron = 0x393733,
  metal = 0x656b70
const rubber = 0x121619,
  graphite = 0x21282a,
  panel = 0x374146,
  alloy = 0x777f7f
const nickel = 0x9ca8ab,
  milk = 0xcccbc3,
  foam = 0x283134,
  cork = 0x987650
const turquoise = 0x77dadc,
  orange = 0xf49c4b,
  white = 0xebede7
const { sin, cos, PI } = Math

function capsule() {
  const B = new Shipyard()
  const beam = (a, b, s, c, k = 0) => B.beam(a, b, s, c, k)
  const box = (...a) => B.box(...a)
  // Pressure glazing, two machined retaining strips and overhead air lines.
  for (let s of [-1, 1]) {
    for (let [x, y, z, w, c] of [
      [0.917, 0.461, -0.968, 0.113, rubber],
      [0.953, 0.457, -0.969, 0.103, panel],
      [0.866, 0.443, -0.978, 0.029, alloy],
      [0.91, 0.434, -0.923, 0.061, graphite],
      [0.934, 0.431, -0.911, 0.029, milk],
    ]) {
      beam([s * x, y, z], [s * (x - 0.155), -0.583, z - 0.13], w, c)
      beam([s * x, y, z], [s * (x - 0.249), y + 0.127, z - 0.069], w, c)
      beam([s * (x - 0.249), y + 0.127, z - 0.069], [0, y + 0.139, z - 0.096], w, c)
    }
    for (let i = 0; i < 11; i++) {
      const t = i / 10,
        x = s * (0.924 - 0.159 * t),
        y = 0.434 - 1.023 * t,
        z = -0.871 - 0.139 * t
      box(x, y, z, 0.017, 0.017, 0.011, nickel)
      box(x, y, z + 0.007, 0.009, 0.003, 0.003, graphite)
      if (i % 2) box(x, y - 0.043, z - 0.006, 0.024, 0.042, 0.021, 0x524a37)
    }
    beam([s * 0.797, 0.36, -0.891], [s * 0.667, -0.381, -0.98], 0.016, iron)
    beam([s * 0.918, 0.176, -0.816], [s * 0.693, -0.359, -0.871], 0.027, cork)
    beam([s * 0.981, 0.313, -0.919], [s * 1.004, 0.294, -0.604], 0.113, rubber)
    for (let x of [0.07, 0.246, 0.491, 0.62]) {
      box(s * x, 0.558, -0.952, 0.091, 0.043, 0.069, panel)
      box(s * x, 0.535, -0.951, 0.043, 0.007, 0.037, alloy)
    }
    box(s * 0.667, 0.523, -0.95, 0.126, 0.068, 0.052, graphite)
    box(s * 0.667, 0.514, -0.916, 0.071, 0.008, 0.009, turquoise, 6)
    box(s * 0.824, 0.242, -0.836, 0.119, 0.171, 0.117, rubber)
    box(s * 0.839, 0.248, -0.761, 0.116, 0.115, 0.039, panel)
    box(s * 0.834, 0.239, -0.734, 0.083, 0.083, 0.032, alloy)
    box(s * 0.834, 0.239, -0.716, 0.041, 0.041, 0.022, foam)
    box(s * 0.818, -0.576, -0.742, 0.413, 0.411, 0.762, graphite)
    box(s * 0.803, -0.289, -0.926, 0.209, 0.171, 0.536, rubber)
    box(s * 0.818, -0.206, -0.948, 0.194, 0.019, 0.463, panel)
    for (let i = 0; i < 6; i++) {
      box(s * (0.728 + i * 0.025), -0.191, -0.979, 0.014, 0.016, 0.083, alloy)
    }
    beam([s * 0.718, -0.24, -1.066], [s * 1.173, -0.34, -0.436], 0.065, metal)
    beam([s * 0.705, -0.243, -1.034], [s * 0.582, -0.393, -0.945], 0.062, graphite)
  }
  box(0, 0.657, -0.901, 1.455, 0.214, 0.378, graphite)
  box(0, 0.562, -0.904, 0.437, 0.082, 0.178, rubber)
  box(0, 0.522, -0.885, 0.351, 0.025, 0.138, panel)
  for (let i = -9; i <= 9; i++) {
    box(i * 0.017, 0.528, -0.801, 0.008, 0.046, 0.021, iron)
    if (i % 3 === 0) box(i * 0.017, 0.501, -0.866, 0.01, 0.003, 0.02, white, 6)
  }
  // Three independently upholstered hoods surround the live instruments.
  box(0, -0.917, -1.102, 1.913, 0.493, 0.622, rubber)
  box(0, -0.661, -1.393, 1.642, 0.171, 0.341, graphite)
  for (let s of [-1, 1]) {
    beam([0, -0.493, -1.291], [s * 0.863, -0.391, -1.178], 0.117, foam)
    beam([0, -0.473, -1.332], [s * 0.867, -0.378, -1.192], 0.054, rubber)
    beam([s * 0.49, -0.364, -1.09], [s * 0.963, -0.369, -0.762], 0.069, alloy)
  }
  for (let k = -1; k <= 1; k++) {
    const turn = k * 0.336,
      tilt = -0.188
    const A = [cos(turn), 0, sin(turn)]
    const B0 = [-sin(turn) * sin(tilt), cos(tilt), cos(turn) * sin(tilt)]
    const C = [-sin(turn) * cos(tilt), -sin(tilt), cos(turn) * cos(tilt)]
    B.origin(k * 0.49, -0.453 + Math.abs(k) * 0.028, -1.072 + 0.128 * Math.abs(k), A, B0, C)
    const w = k ? 0.342 : 0.509,
      h = k ? 0.19 : 0.221
    box(0, 0, -0.041, w + 0.082, h + 0.099, 0.176, rubber)
    box(0, 0, 0.043, w + 0.061, h + 0.08, 0.023, alloy)
    box(0, 0, 0.055, w + 0.052, h + 0.07, 0.017, graphite)
    box(0, 0, 0.066, w + 0.01, h + 0.018, 0.012, rubber)
    B.panel(
      [-w * 0.5, -h * 0.5, 0.074],
      [w * 0.5, -h * 0.5, 0.074],
      [w * 0.5, h * 0.5, 0.074],
      [-w * 0.5, h * 0.5, 0.074],
      white,
      11 + k,
      1,
      1,
    )
    for (let s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const y = (j - 2) * h * 0.213
        box(s * (w * 0.5 + 0.014), y, 0.067, 0.011, 0.022, 0.019, alloy)
        box(s * (w * 0.5 + 0.014), y + 0.004, 0.078, 0.006, 0.003, 0.002, white, 6)
      }
      for (let i of [-1, 1])
        box(s * (w * 0.5 + 0.023), i * (h * 0.5 + 0.026), 0.068, 0.008, 0.008, 0.011, nickel)
    }
    for (let j = -5; j <= 5; j++) {
      let x = (j * w) / 12
      box(x, -0.5 * h - 0.022, 0.067, 0.027, 0.013, 0.017, j === 4 ? orange : panel)
      box(x, -0.5 * h - 0.021, 0.078, 0.017, 0.003, 0.004, j === 4 ? orange : turquoise, 6)
      if (j % 2) box(x, 0.5 * h + 0.019, 0.064, 0.014, 0.005, 0.006, white, 6)
    }
    box(0, 0.5 * h + 0.039, 0.024, w + 0.099, 0.048, 0.193, graphite)
    box(0, 0.5 * h + 0.049, 0.114, w + 0.104, 0.016, 0.078, rubber)
    box(0, 0.5 * h + 0.073, 0.017, w + 0.096, 0.012, 0.182, foam)
  }
  cabinSides(B)
  return B.geometry()
}

const ice = '#93e8e7',
  ivory = '#f8efd6',
  amber = '#ffac59',
  blue = '#73aeb4'
function instruments() {
  const canvas = document.createElement('canvas')
  const W = 768,
    H = 344
  canvas.width = W
  canvas.height = H * 3
  const g = canvas.getContext('2d'),
    t = new T.CanvasTexture(canvas)
  t.anisotropy = 4
  const text = (str, x, y, size = 34, col = ivory, align = 'left') => {
    g.textAlign = align
    g.fillStyle = col
    g.font = 'bold ' + size + 'px monospace'
    g.fillText(str, x, y)
  }
  const line = (x, y, u, v, c = blue, w = 3) => {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
  }
  const ring = (x, y, r, c = blue, w = 3) => {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.stroke()
  }
  const strip = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  let last = ''
  function paint(p, time) {
    const q = p.pod
    const at = homeLook(q)
    let yaw = at.yaw - p.yaw,
      pitch = at.pitch - p.pitch
    let key = [Math.round(time * 18), q.x, q.y, q.z, pitch, yaw, p.v, !!p.cruise].join(',')
    if (last === key) return
    last = key
    for (let i = 0; i < 3; i++) {
      g.save()
      g.translate(0, H * i)
      strip(0, 0, W, H, '#06171b')
      strip(21, 16, 725, 54, '#11383d')
      if (i === 0) {
        text('01    HOME VECTOR', 36, 54, 35, ice)
        text('NAV', 712, 54, 33, ivory, 'right')
        const x = 211,
          y = 206
        for (let j = 1; j <= 3; j++) ring(x, y, 38 * j, blue, 2)
        for (let j = 0; j < 24; j++) {
          const a = (j * PI) / 12
          const r = j % 3 ? 106 : 91
          line(x + r * cos(a), y + r * sin(a), x + 114 * cos(a), y + 114 * sin(a), ice, 3)
        }
        const blipX = x + 110 * clamp(Math.atan2(sin(yaw), cos(yaw)) / PI, -1, 1)
        const blipY = y - 105 * clamp(pitch / 1.619, -1, 1)
        line(x, y, blipX, blipY, amber, 5)
        ring(blipX, blipY, 12, amber, 7)
        line(x - 33, y, x + 33, y, ivory, 4)
        line(x, y - 27, x, y + 27, ivory, 4)
        text('AZIMUTH', 388, 124, 29, blue)
        text(String(Math.round(mod((180 * at.yaw) / PI, 360))).padStart(3, '0') + '°', 385, 188, 63)
        text('PITCH', 388, 245, 28, blue)
        text((at.pitch > 0 ? '+' : '') + Math.round((at.pitch * 180) / PI) + '°', 385, 306, 54)
      } else if (i === 1 && q.gate) {
        const h = q.gate
        text(h.inbound ? 'AUTODOCK' : 'LAUNCH', 39, 55, 38, ice)
        text(h.stage.toUpperCase(), 715, 55, 34, amber, 'right')
        text('VELOCITY', 44, 123, 32, blue)
        text(h.inbound ? 'ARRIVAL' : 'RELEASE', 413, 123, 32, blue)
        text(Math.round(h.speed).toString(), 39, 214, 82, ivory)
        const timer = Math.floor(h.seconds / 60) + ':' + String(h.seconds % 60).padStart(2, '0')
        text(timer, 409, 214, 82, ivory)
        text('M/S', 44, 259, 28, blue)
        text('MIN   SEC', 411, 259, 28, blue)
        line(373, 103, 373, 254, blue)
        for (let j = 0; j < 36; j++)
          strip(45 + j * 19, 291, 13, j % 6 ? 18 : 26, j / 36 < h.age / h.total ? amber : '#23535c')
      } else if (i === 1) {
        text('MERIDIAN', 39, 55, 38, ice)
        text(p.cruise ? 'ORBIT' : 'MANUAL', 715, 55, 36, amber, 'right')
        text('VELOCITY', 44, 123, 32, blue)
        text('CLEARANCE', 413, 123, 32, blue)
        text((p.v / 1000).toFixed(2), 39, 214, 82, ivory)
        text(
          q.clearance.toFixed(q.clearance < 10 ? 2 : 1),
          407,
          214,
          82,
          q.clearance < 0.69 ? amber : ivory,
        )
        text('KM/S', 44, 259, 28, blue)
        text('KM', 411, 259, 28, blue)
        line(373, 103, 373, 254, blue)
        for (let j = 0; j < 36; j++)
          strip(45 + j * 19, 291, 13, j % 6 ? 18 : 26, j / 36 < q.thrust ? amber : '#23535c')
      } else {
        text('03    THRUST', 39, 55, 36, ice)
        text('SYS', 713, 55, 35, ivory, 'right')
        for (let j = 0; j < 3; j++) {
          const v = [p.vx, p.vy, p.vz][j],
            y = 122 + 78 * j
          text(['X', 'Y', 'Z'][j], 51, y + 14, 43)
          strip(113, y - 17, 411, 34, '#163f4a')
          for (let i = -9; i < 10; i++) {
            const h = i % 3 === 0 ? 27 : 19
            strip(
              309 + i * 21,
              y - h * 0.5,
              12,
              h,
              Math.sign(i) === Math.sign(v) && Math.abs(i) * 0.5 <= Math.abs(v) ? amber : '#36606b',
            )
          }
          text(v.toFixed(2), 713, y + 14, 43, ice, 'right')
        }
      }
      g.restore()
    }
    t.needsUpdate = true
  }
  return { texture: t, paint }
}

export function flightDeck() {
  const scene = new T.Scene()
  const panel = new T.PerspectiveCamera(65, 1, 0.01, 5)
  const display = instruments()
  const light = new T.Vector3(),
    rot = new T.Quaternion(),
    lamps = new T.Vector3(),
    rig = pilotRig(),
    scan = new T.Euler()
  const program = new T.ShaderMaterial({
    uniforms: {
      instruments: { value: display.texture },
      light: { value: light },
      time: { value: 0 },
      lamps: { value: lamps },
      sticks: { value: [rig[0], rig[6]] },
    },
    vertexShader: `
      attribute vec4 coating;
      uniform mat4 sticks[2];
      varying vec2 st;
      varying vec3 q;
      varying vec4 tint;
      void main(){
        st=uv;
        vec4 placed=vec4(position,1.);
        tint=coating;
        if(coating.w>20.5){
          placed=sticks[coating.w>21.5?1:0]*placed;
          tint.w=1.;
        }
        q=(modelMatrix*placed).xyz;
        gl_Position=projectionMatrix*vec4(q,1.);
        gl_Position.z=0.;
      }
    `,
    fragmentShader: `
      varying vec2 st;
      varying vec3 q;
      varying vec4 tint;
      uniform sampler2D instruments;
      uniform vec3 light,lamps;
      uniform float time;
      float dots(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
      void main(){
        vec3 n=normalize(cross(dFdx(q),dFdy(q)));
        vec3 ray=normalize(q);
        n=dot(n,ray)>.0?-n:n;
        float near=max(.0,1.-length(q.xy));
        vec3 c=tint.rgb;
        float k=dot(n,light);
        vec3 key=vec3(.955,.907,.846)*max(.0,k)*.687;
        c*=vec3(.25,.282,.363)+key*lamps.x+lamps*.191;
        float rim=pow(1.-max(.0,dot(n,-ray)),4.);
        if(tint.w==7.){
          c*=.868+.189*dots(floor(st*370.))+.043*cos(st.y*1261.);
        }
        c+=.109*rim+vec3(.012,.056,.063)*near;
        c+=lamps.x*vec3(.37,.383,.401)*pow(max(.0,dot(light,reflect(ray,n))),52.);
        c+=.041*(dots(gl_FragCoord.xy)-.5);
        c+=vec3(.181,.088,.031)*max(.0,-q.y)*.391;
        if(tint.w>5.5&&tint.w<6.5)c=tint.rgb;
        if(tint.w>9.5){
          vec2 uv=vec2(st.x,(12.-floor(tint.w+.5)+st.y)/3.);
          c=texture2D(instruments,uv).rgb+.023;
          c*=1.093+.033*cos(75.*q.y);
          c+=vec3(.031,.027,.012)*st.y;
        }
        gl_FragColor=vec4(c,1.);
        gl_FragDepth=log2(1.-q.z)*.0581575;
      }
    `,
    side: T.DoubleSide,
  })
  const frame = new T.Mesh(capsule(), program)
  frame.frustumCulled = false
  const pilot = suit(rig, light, lamps)
  scene.add(frame, pilot)
  return (renderer, cam, p, time) => {
    const q = p.pod
    if (!q.cabin) return
    display.paint(p, time)
    rot.copy(cam.quaternion).invert()
    light.set(-0.326185, 0.720532, 0.611911).normalize().applyQuaternion(rot)
    program.uniforms.time.value = time
    panel.aspect = cam.aspect
    panel.fov = 66
    panel.updateProjectionMatrix()
    pilotPose(rig, p, time)
    const g = q.gate
    if (g && g.tube > 0.72 && g.distance < 873) {
      const crossing = 0.5 + 0.5 * cos(((g.distance + 12) * 2 * PI * 24) / 843)
      const intensity = 0.197 + 0.256 * crossing
      lamps.set(intensity * 0.73, intensity * 1.21, intensity * 1.72)
    } else lamps.set(1, 0.141, 0.021)
    frame.quaternion.setFromEuler(scan.set(q.headPitch || 0, -(q.headYaw || 0), 0, 'YXZ')).invert()
    if (!q.gate) frame.rotateZ(-p.roll * 0.24)
    frame.position.set(
      0,
      -0.0019 * sin(71.17 * time) * q.thrust + 0.0041 * sin(time * 1.31),
      q.thrust * 0.014 - 0.018,
    )
    frame.position.applyQuaternion(frame.quaternion)
    pilot.quaternion.copy(frame.quaternion)
    pilot.position.copy(frame.position)
    renderer.autoClear = false
    renderer.render(scene, panel)
    renderer.autoClear = true
  }
}
