import * as T from 'three'
import { rng, wrap } from './land.js'

const start = `
uniform vec3 eye,aim;
uniform float pixelsY,day,clock,lamp;
attribute float grit;
varying vec4 tone;
varying float isAir;
void main(){
  vec3 p=position;
  float diameter,alpha;
  isAir=step(grit,0.);
  if(grit>=0.){
    vec3 curl=vec3(sin(.17*clock+position.z*3.17),cos(.42*clock+7.14*grit),cos(.241*clock+position.x));
    p=mod(p+curl*.058+vec3(.021,-.019,-.028)*clock-eye+5.,10.)-5.;
    float d=length(p);
    float beam=smoothstep(.87,.98,dot(normalize(p),aim))*lamp;
    float power=day*exp(.037*eye.y);
    diameter=.0019+.006*grit*grit;
    alpha=(.156+.274*grit)*(.121+.74*power+.97*beam)*smoothstep(.17,.63,d)*(1.-smoothstep(2.8,5.,d));
    tone=vec4(mix(vec3(.32,.677,.644),vec3(.99,.94,.761),grit),alpha);
  }else{
    diameter=-grit;
    float scatter=.12+.948*day*exp(min(.0,.041*(p.y+eye.y)))+.113*lamp;
    tone=vec4(vec3(.087,.32,.341)*scatter,.687);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  float scaled=diameter*pixelsY*.5*projectionMatrix[1][1]/max(.015,gl_Position.w);
  gl_PointSize=clamp(scaled,1.,54.);
  tone.a*=smoothstep(.17,1.29,scaled);
  if(p.y+eye.y>-.037)gl_Position=vec4(2.,2.,2.,1.);
}
`
const trace = `
varying vec4 tone;
varying float isAir;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float radius=length(p);
  if(radius>1.)discard;
  if(isAir>.5){
    p.y*=1.079;
    float s=length(p);
    float rim=exp(-11.*abs(s-.722));
    float core=pow(max(.0,1.-length(p-vec2(-.29,-.42))),5.);
    float glint=pow(max(.0,-p.y+.13*p.x),6.);
    float inverse=pow(max(.0,p.y+.18*p.x),4.);
    vec3 colour=tone.rgb*(.184+3.85*inverse+3.4*glint+rim)+vec3(.841)*core;
    float coverage=1.-smoothstep(.813,1.,s);
    gl_FragColor=vec4(colour,coverage*(.21+rim*.538+.614*core));
  }else gl_FragColor=vec4(tone.rgb,tone.a*(1.-smoothstep(.249,.994,radius)));
  gl_FragDepth=log2(1.+1./gl_FragCoord.w)*.0581575;
}
`
export function suspended(scene, uniforms) {
  const random = rng(45220)
  const flecks = 2760,
    bubbles = 148
  const pos = new T.BufferAttribute(new Float32Array(3 * (flecks + bubbles)), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const grit = new T.BufferAttribute(new Float32Array(flecks + bubbles), 1).setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < flecks; i++) {
    pos.setXYZ(i, random() * 10, random() * 10, random() * 10)
    grit.setX(i, random())
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', pos)
  shape.setAttribute('grit', grit)
  const pixelsY = { value: 540 }
  const material = new T.ShaderMaterial({
    uniforms: { ...uniforms, pixelsY },
    vertexShader: start,
    fragmentShader: trace,
    transparent: true,
    depthWrite: false,
  })
  const clouds = new T.Points(shape, material)
  clouds.frustumCulled = false
  scene.add(clouds)
  const stream = []
  let last = null,
    next = 0
  return (p, resolution) => {
    clouds.visible = !!p
    if (!p) return
    pixelsY.value = resolution
    const d = p.dive,
      t = d.time
    if (last !== d) {
      last = d
      stream.length = 0
      next = t
    }
    next = Math.max(next, t - 0.36)
    while (next < t) {
      const breath = Math.max(0, -Math.sin(next * 1.27448 + 0.134))
      if (breath > 0.069) {
        const sin = Math.sin(p.yaw),
          cos = Math.cos(p.yaw)
        const dx = 0.055 + 0.076 * random(),
          dz = 0.113 + 0.157 * random()
        const size = 0.003 + 0.028 * random() ** 2
        if (stream.length < bubbles)
          stream.push({
            born: next,
            size,
            phase: random() * 6.28,
            x: p.x + dz * sin + dx * cos,
            y: p.y - 0.191,
            z: p.z + dx * sin - dz * cos,
            rise: 0.247 + size * 16.41,
            drift: random() * 0.146,
            side: 0.01 + random() * 0.062,
          })
      }
      next += 0.024 + random() * 0.032
    }
    let k = 0
    for (let i = 0; i < stream.length; i++) {
      const b = stream[i],
        age = t - b.born
      if (age > 3.63) continue
      const y = b.y + age * b.rise + 0.03 * Math.sin(age * 9.5 + b.phase)
      if (y > -0.032) continue
      const x = b.x + b.side * Math.cos(age * 7.7 + b.phase) + b.drift * age
      const z = b.z + b.side * Math.sin(age * 9.6 + b.phase)
      stream[k] = b
      pos.setXYZ(flecks + k, wrap(x - p.x), y - p.y - p.bob, z - p.z)
      grit.setX(flecks + k, -b.size * Math.min(age * 17, 1, (3.63 - age) * 5))
      k++
    }
    stream.length = k
    shape.setDrawRange(0, flecks + k)
    if (k)
      for (let a of [pos, grit]) {
        a.clearUpdateRanges()
        a.addUpdateRange(flecks * a.itemSize, k * a.itemSize)
        a.needsUpdate = true
      }
  }
}
