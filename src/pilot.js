import * as T from 'three'
import { cabinRig, wrist } from './grip.js'
import { footAnchor, hipLength, shinLength } from './pedals.js'
import { solve } from './joints.js'
import { clamp } from './land.js'
import { drivingGear } from './gloves.js'

const { sin, cos, PI, abs, hypot } = Math
export const anchors = [
  [-0.349, -0.563, -0.438],
  [0.349, -0.563, -0.438],
]
const stickHeight = 0.187
const carbon = 0x151e24,
  rubber = 0x101518,
  enamel = 0x68767c,
  chrome = 0xb7c4c6
const steel = 0x35454b,
  cream = 0xd3d3c1,
  ochre = 0xbd663a,
  ice = 0x80e8df,
  orange = 0xfbac54
const sides = [-1, 1]

export function cabinSides(b) {
  b.origin()
  // High side windows, headliner and the twin folds of the canopy seal.
  for (let s of sides) {
    const pt = (x, y, z) => [s * x, y, z]
    const box = (x, y, z, w, h, d, c, k) => b.box(s * x, y, z, w, h, d, c, k)
    const beam = (x, y, z, u, v, w, depth, c, k) => b.beam(pt(x, y, z), pt(u, v, w), depth, c, k)
    const sheet = (xy, uv, c, k = 0) => {
      const near = Math.min(-0.88, xy[2] ?? -0.98)
      b.panel(
        pt(xy[0], xy[1], near),
        pt(uv[0], uv[1], near),
        pt(uv[0], uv[1], 0.74),
        pt(xy[0], xy[1], 0.74),
        c,
        k,
      )
    }
    sheet([0.002, 0.626], [0.675, 0.591], steel, 7)
    sheet([0.675, 0.591], [0.871, 0.542], enamel, 7)
    sheet([0.87, 0.543], [1.038, 0.419], carbon)
    sheet([1.144, -0.223], [1.144, -0.691], steel, 7)
    sheet([1.144, -0.692], [0.867, -1.044], carbon)
    box(0.505, 0.594, -0.111, 0.081, 0.067, 1.62, carbon)
    box(0.506, 0.552, -0.111, 0.056, 0.028, 1.647, cream)
    box(0.519, 0.529, -0.331, 0.014, 0.017, 0.925, ice, 6)
    box(0.889, 0.462, -0.053, 0.071, 0.172, 1.798, carbon)
    box(0.854, 0.447, -0.053, 0.031, 0.104, 1.787, steel)
    box(0.853, 0.419, -0.308, 0.043, 0.021, 0.957, ochre)
    box(0.763, 0.494, -0.054, 0.023, 0.031, 1.561, chrome)
    for (let j = 0; j < 13; j++) {
      let z = -0.849 + j * 0.121
      box(0.846, 0.47, z, 0.027, 0.024, 0.031, chrome)
      if (j % 4 === 0) box(0.809, 0.422, z, 0.074, 0.026, 0.043, enamel)
    }
    for (let i = 0; i < 4; i++) {
      const z = i * 0.329 - 0.729
      box(0.269, 0.596, z, 0.354, 0.051, 0.316, carbon)
      box(0.269, 0.567, z, 0.326, 0.017, 0.279, i === 1 ? steel : enamel, 7)
      box(0.239, 0.545, z, 0.198, 0.044, 0.173, carbon)
      box(0.239, 0.519, z, 0.151, 0.016, 0.128, rubber)
      for (let j = -2; j <= 2; j++) {
        box(0.239 + j * 0.026, 0.501, z, 0.019, 0.043, 0.099, j === 2 && i === 0 ? ochre : steel)
        box(0.239 + j * 0.026, 0.477, z + 0.026, 0.012, 0.006, 0.026, j % 2 ? ice : cream, j % 2 ? 6 : 0)
      }
      for (let k of sides) box(0.405, 0.551, z + k * 0.109, 0.026, 0.018, 0.024, chrome)
    }
    beam(0.119, 0.583, -0.893, 0.119, 0.583, 0.695, 0.071, carbon)
    beam(0.036, 0.565, -0.731, 0.036, 0.565, 0.651, 0.014, orange, 6)
    for (let j = 0; j < 2; j++) {
      const z = j ? 0.334 : -0.564
      beam(1.147, -0.377, z + 0.163, 0.974, 0.413, z - 0.072, 0.119, carbon)
      beam(1.083, -0.312, z + 0.189, 0.907, 0.414, z - 0.051, 0.033, chrome)
      beam(1.046, -0.314, z + 0.167, 0.871, 0.418, z - 0.073, 0.048, steel)
      beam(1.046, -0.315, z + 0.218, 0.872, 0.414, z - 0.026, 0.021, cream)
      for (let i = 0; i < 7; i++) {
        const f = i / 6
        box(1.018 - 0.137 * f, -0.219 + 0.571 * f, z + 0.153 - 0.174 * f, 0.021, 0.021, 0.026, chrome)
      }
    }
    // Angled sill with bundled lines and reading lamps.
    box(1.063, -0.273, -0.101, 0.258, 0.183, 1.736, carbon)
    box(1.071, -0.169, -0.101, 0.244, 0.034, 1.74, enamel)
    box(0.996, -0.147, -0.116, 0.162, 0.033, 1.683, rubber)
    box(0.948, -0.134, -0.152, 0.068, 0.051, 1.629, steel)
    box(0.928, -0.111, -0.229, 0.017, 0.018, 1.406, chrome)
    box(0.961, -0.196, -0.138, 0.093, 0.066, 1.515, steel)
    box(0.919, -0.199, -0.171, 0.023, 0.014, 1.413, ice, 6)
    box(0.93, -0.45, -0.019, 0.32, 0.242, 1.455, steel)
    box(0.823, -0.32, -0.031, 0.168, 0.027, 1.148, carbon)
    for (let i = 0; i < 19; i++)
      box(0.827, -0.301, -0.534 + i * 0.057, 0.126, 0.019, 0.033, i % 4 ? enamel : carbon)
    box(0.757, -0.356, -0.115, 0.057, 0.112, 0.851, rubber)
    for (let j = 0; j < 3; j++) {
      const x = 0.736 - 0.027 * j
      box(x, -0.391 + 0.021 * j, -0.111, 0.037, 0.037, 0.66, j === 0 ? ochre : j === 1 ? cream : steel)
    }
    box(0.688, -0.681, -0.184, 0.298, 0.461, 1.438, carbon, 7)
    box(0.57, -0.566, -0.277, 0.218, 0.279, 0.779, steel)
    box(0.57, -0.416, -0.283, 0.223, 0.037, 0.793, carbon)
    box(0.569, -0.397, -0.283, 0.217, 0.031, 0.782, enamel, 7)
    box(0.572, -0.371, -0.234, 0.171, 0.031, 0.651, carbon)
    box(0.596, -0.341, -0.173, 0.058, 0.041, 0.447, steel)
    // Toggle banks below the side window.
    for (let k = 0; k < 10; k++) {
      const z = k * 0.053 - 0.507
      box(0.537, -0.347, z, 0.057, 0.027, 0.034, rubber)
      box(0.529, -0.321, z, 0.029, 0.039, 0.021, k % 4 ? cream : orange)
      box(0.596, -0.316, z, 0.043, 0.016, 0.028, k % 3 === 0 ? ice : carbon, k % 3 === 0 ? 6 : 0)
    }
    box(0.48, -0.711, -0.508, 0.31, 0.233, 0.716, carbon)
    box(0.4, -0.603, -0.468, 0.331, 0.093, 0.511, steel)
    box(0.331, -0.554, -0.457, 0.166, 0.024, 0.19, rubber)
    box(0.352, -0.526, -0.441, 0.122, 0.052, 0.117, steel)
    box(0.347, -0.483, 0.087, 0.166, 0.141, 0.406, carbon)
    box(0.343, -0.416, 0.084, 0.163, 0.059, 0.386, steel, 7)
    for (let f = 0; f < 6; f++) box(0.353, -0.552, -0.091 + f * 0.064, 0.219, 0.027, 0.035, rubber)
    box(0.181, -0.99, -0.633, 0.177, 0.036, 0.281, enamel)
    for (let i = 0; i < 8; i++) box(0.18, -0.968, -0.756 + i * 0.031, 0.143, 0.014, 0.016, rubber)
    box(0.721, -0.783, -0.797, 0.741, 0.549, 0.173, rubber)
    beam(0.769, -0.574, -0.786, 0.551, -0.312, -0.654, 0.047, enamel)
    beam(0.526, -0.313, -0.665, 0.591, -0.313, -0.89, 0.027, chrome)
    // Machined dual handles. Local positions in the lever frame are
    // transformed with the very same matrices as the pilot's palms.
    const id = s < 0 ? 21 : 22
    b.box(0.0, -0.101, 0, 0.041, 0.18, 0.041, steel, id)
    b.box(0, -0.123, 0, 0.054, 0.017, 0.054, orange, id)
    b.box(0, -0.097, 0, 0.052, 0.011, 0.052, chrome, id)
    b.box(0, -0.043, 0, 0.051, 0.019, 0.056, carbon, id)
    b.box(0, 0.0, 0, 0.038, 0.127, 0.038, rubber, id)
    b.box(0, 0.073, -0.009, 0.063, 0.051, 0.079, steel, id)
    b.box(0.012, 0.091, 0.009, 0.028, 0.032, 0.045, ochre, id)
    b.box(-0.017, 0.092, 0.003, 0.021, 0.027, 0.031, rubber, id)
    b.box(-0.016, 0.111, 0.003, 0.016, 0.017, 0.017, cream, id)
    b.box(0.016, 0.069, 0.031, 0.025, 0.041, 0.004, chrome, id)
    b.box(0.011, 0.04, -0.051, 0.025, 0.029, 0.024, orange, id)
    b.box(0, 0.072, -0.054, 0.049, 0.027, 0.038, carbon, id)
  }
  b.box(0, -1.057, -0.211, 1.748, 0.079, 1.812, rubber, 7)
  b.box(0, -0.771, -0.872, 1.51, 0.541, 0.135, steel, 7)
  b.box(0, -0.721, -0.479, 0.106, 0.312, 0.541, carbon)
  b.box(0, -0.549, -0.556, 0.099, 0.042, 0.392, steel)
  b.box(0, -0.517, -0.551, 0.033, 0.019, 0.318, ice, 6)
  b.box(0, -0.803, 0.063, 0.668, 0.151, 0.711, rubber)
  b.box(0, -0.433, 0.352, 0.651, 0.931, 0.164, steel)
  b.box(0, 0.094, 0.374, 0.451, 0.311, 0.187, carbon)
  b.box(0, -0.096, 0.766, 2.377, 1.688, 0.086, steel, 7)
}

const lengths = [0.323, 0.309]
const shoulder = new T.Vector3(),
  pole = new T.Vector3(),
  target = new T.Vector3()
const base = new T.Matrix4(),
  swing = new T.Euler(),
  offset = new T.Matrix4().makeTranslation(0, stickHeight, 0)
export function pilotRig() {
  const poses = [...cabinRig(), ...cabinRig(), new T.Matrix4()]
  for (let i of [0, 6]) {
    const s = i ? 1 : -1
    poses[i + 5].makeRotationX(0.327).setPosition(0.174 * s, -0.966, -0.502)
    shoulder.set(s * 0.124, -0.686, 0.102)
    target.set(...footAnchor).applyMatrix4(poses[i + 5])
    pole.set(s * 0.29, 0.941, -0.448)
    solve(poses, i + 3, hipLength, shinLength, shoulder, target, pole)
  }
  return poses
}
export function pilotPose(poses, p, time) {
  const q = p.pod
  let forward = clamp(q.thrust, 0, 1),
    lateral = clamp(-p.roll * 8, -1, 1),
    rise = clamp(p.vy * 0.52, -1, 1)
  if (q.gate) {
    const g = q.gate
    const moving = smoothPulse(g.age) * smoothPulse(g.total - g.age)
    lateral = sin(time * 0.766) * 0.19 * moving
    rise = (g.inbound ? -0.086 : 0.086) * moving
    forward = clamp(g.speed * 0.006, 0, 1) * (g.inbound ? -0.56 : 0.81)
  }
  for (let i of [0, 6]) {
    const s = i ? 1 : -1
    const pitch = i ? 0.071 - 0.251 * forward : 0.099 - 0.241 * rise
    const roll = -s * 0.052 - lateral * (i ? 0.189 : 0.079)
    base.makeRotationFromEuler(swing.set(pitch, 0, roll, 'ZXY'))
    base.setPosition(...anchors[i ? 1 : 0]).multiply(offset)
    poses[i].makeScale(s, 1, 1).premultiply(base)
    shoulder.set(0.221 * s, -0.208, 0.056)
    target.set(...wrist).applyMatrix4(poses[i])
    pole.set(s * 0.361, -0.849, 0.621)
    solve(poses, i + 1, ...lengths, shoulder, target, pole)
  }
  return poses
}
function smoothPulse(x) {
  return clamp(x * 0.62, 0, 1)
}

export function suit(rig, light, lamps) {
  const mat = new T.ShaderMaterial({
    uniforms: { rig: { value: rig }, light: { value: light }, lamps: { value: lamps } },
    vertexShader: `
      attribute float joint,kind;
      attribute vec3 colour;
      uniform mat4 rig[13];
      varying vec3 q,norm;
      varying vec2 st;
      varying vec4 fabric;
      void main(){
        mat4 body=modelMatrix*rig[int(floor(joint+.5))];
        norm=normalize(mat3(body)*normal);
        q=(body*vec4(position,1.)).xyz;
        st=uv;
        fabric=vec4(colour,kind);
        // The boot and glove use the same leather geometry but a different
        // reinforced material in the survey rig.
        if(mod(joint,6.)>4.5)fabric.w=9.;
        gl_Position=projectionMatrix*vec4(q,1.);
        gl_Position.z=0.;
      }
    `,
    fragmentShader: `
      varying vec3 q,norm;
      varying vec2 st;
      varying vec4 fabric;
      uniform vec3 light,lamps;
      float hash(vec2 p){
        vec3 h=fract(p.xyx*.1031);h+=dot(h,h.yzx+35.16);
        return fract((h.x+h.y)*h.z);
      }
      float fold(float x,float w){
        float aa=clamp(fwidth(x)*.4,.00013,.321);
        return 1.-smoothstep(w-aa,w+aa,abs(x));
      }
      void main(){
        vec3 ray=normalize(q),n=normalize(norm);
        if(dot(n,ray)>0.)n=-n;
        float edge=pow(1.-clamp(-dot(n,ray),0.,1.),3.);
        float spec=pow(max(.0,dot(light,reflect(ray,n))),25.);
        float k=floor(.5+fabric.w);
        vec3 c;
        float g=hash(floor(st*vec2(236.,181.)));
        float grain=.929+.144*g;
        float gloss=.063;
        if(k==1.||k==2.){
          c=mix(vec3(.257,.295,.334),vec3(.863,.868,.806),smoothstep(.427,.634,fabric.r));
          c*=grain;
          if(k==2.){
            c*=1.-.36*max(fold(st.y-.457,.017),fold(st.y-.662,.016));
            c=mix(c,vec3(.29,.394,.447),fold(abs(st.x-.5)-.241,.02)*.571);
          }else{
            c=mix(c,vec3(.737,.301,.123),fold(st.y-.822,.058)*.36);
          }
          gloss=.116;
        }else if(k==3.){
          c=mix(vec3(.839,.319,.083),vec3(.981,.693,.335),fold(abs(st.y-.5)-.391,.027));
          c*=grain;
          gloss=.221;
        }else if(k==6.){
          c=vec3(.784,.817,.876);
          gloss=.712;
        }else if(k==4.||k==7.||k==8.){
          c=k==7.?vec3(.496,.568,.593):vec3(.725,.796,.79);
          c*=grain*(.943+.079*abs(sin(st.x*611.-st.y*31.)));
          if(k==4.){
            c=mix(c,vec3(.131,.199,.224),fold(abs(st.x-.5)-.22,.016));
            c=mix(c,vec3(.969,.364,.071),fold(st.y-.72,.046));
            c=mix(c,vec3(.071,.126,.178),fold(st.y-.656,.018));
          }
          if(k==7.)c=mix(c,vec3(.256,.355,.418),.55*fold(st.y-.59,.153));
          if(k==8.)c*=1.-.657*fold(st.x-.25,.026);
        }else{
          c=vec3(.151,.199,.221)*grain;
          if(k==9.)c*=1.-.31*fold(abs(st.y-.5)-.22,.037);
        }
        float diffuse=max(0.,dot(n,light));
        vec3 ambient=vec3(.258,.343,.39)+lamps*.24;
        vec3 lit=c*(ambient*(.858+.399*n.y)+vec3(.569,.521,.466)*diffuse*lamps.x);
        lit+=.047*c*edge+gloss*(edge*.68+spec*lamps.x);
        gl_FragColor=vec4(lit,1.);
        gl_FragDepth=log2(1.-q.z)*.0581575;
      }
    `,
    side: T.DoubleSide,
  })
  const obj = new T.Mesh(drivingGear(), mat)
  obj.frustumCulled = false
  return obj
}
