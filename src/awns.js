// Only the innermost ring of a standing field needs individual florets.
// Each spike grows from one of the streamed clumps. A distant field
// never allocates or updates per-plant buffers.
import * as T from 'three'
import { mesh, shader, uni, U } from './render.js'
import { bendStems } from './footfall.js'
import { rng, hash } from './land.js'
const { sin, cos, abs, PI } = Math
const count = 2520
const vertex =
  bendStems +
  `
attribute vec4 habit;
attribute vec3 tint;
varying vec3 chaff, surfaceNormal;
uniform float fieldGlass;
void main(){
 // Quantise the root just once and transform the finer awns about
 // that point in local metres. At the ends of the habitat the spacing
 // of the float coordinates is larger than the width of an awn.
 vec3 root=bend(rooted);
 float r=length(root.xz);
 float power=fieldGlass*(1.-smoothstep(1.83,3.07,r));
 power*=smoothstep(.158,.491,r);
 if(power<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
 float h=habit.y*(.371+.629*power);
 float u=clamp(position.y,0.,1.);
 float v=u*u;
 float sw=sin(habit.x),cw=cos(habit.x);
 mat2 rot=mat2(cw,sw,-sw,cw);
 float phase=clock*1.68+rooted.x*.46+rooted.z*.2;
 vec2 wind=vec2(.088+.064*sin(phase)+.046*cos(rooted.z*.81-clock*2.),.04*cos(phase));
 float grain=smoothstep(.768,1.,position.y);
 vec2 lean=rot*vec2(.143*habit.w-.092*grain,.041*habit.w);
 // Narrower upper leaves bend furthest. The tip of the head
 // hangs under its own weight and oscillates with the gust.
 vec3 local=vec3(0.);
 local.y=h*position.y;
 local.xz=power*(rot*position.xz+v*(wind+lean));
 vec3 p=rooted+vec3(0.,local.y,0.);
 brushAside(p,1.);
 local+=p-(rooted+vec3(0.,local.y,0.));
 vPos=root+local;
 vec3 n=normal;
 n.xz=rot*n.xz;
 n.y-=dot(n.xz,(wind+lean)*u*1.67);
 surfaceNormal=n;
 chaff=tint*habit.z*(.595+.4*smoothstep(.38,1.,position.y));
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 placeDepth();
}`
const fragment = `
 varying vec3 chaff,surfaceNormal;
 void main(){
    vec3 view=normalize(-vPos);
    vec3 n=normalize(surfaceNormal);
    if(dot(n,view)<0.)n=-n;
    float visible=min(direct(vPos),linenShade(vPos));
    float back=pow(max(.0,dot(sun,-view)),3.3);
    float d=dot(n,sun);
    // Waxy highlights on the husks and a thin amber rim against the light.
    vec3 shade=.714+vec3(.397,.376,.305)*max(.0,d)
        +vec3(.41,.273,.116)*max(.0,-d)*(.58+back);
    float edge=1.-max(.0,dot(n,view));
    float lustre=pow(max(.0,dot(reflect(-sun,n),view)),17.);
    vec3 spec=vec3(1.,.892,.568)*(.41*lustre+.22*edge*back)*day;
    vec3 c=lit(chaff*shade)+spec;
    finish(atmos(c*visible,vPos),1.);
 }`

// Culm, flag leaves, alternating spikelets and their fine barbs. The
// normals follow the rounded husk through the seams of a single grain.
function spikelet() {
  const xyz = [],
    tint = [],
    shading = [],
    idx = []
  const ochre = [0.739, 0.522, 0.234],
    gold = [0.977, 0.821, 0.493],
    straw = [0.873, 0.649, 0.307]
  function point(x, y, z, c, m, n) {
    xyz.push(x, y, z)
    tint.push(c[0] * m, c[1] * m, c[2] * m)
    shading.push(...n)
    return xyz.length / 3 - 1
  }
  function quad(a, b, c, d) {
    idx.push(a, b, c, a, c, d)
  }
  let last
  for (let [y, r] of [
    [0, 0.0043],
    [0.443, 0.0037],
    [0.674, 0.003],
    [0.816, 0.0027],
    [0.898, 0.0024],
    [0.986, 0.0018],
  ]) {
    const ring = []
    for (let i = 0; i < 3; i++) {
      let x = sin((i * PI * 2) / 3),
        z = cos((i * PI * 2) / 3)
      ring.push(point(x * r, y, z * r, ochre, 1, [x, 0, z]))
    }
    if (last) for (let i = 0; i < 3; i++) quad(last[i], last[(i + 1) % 3], ring[(i + 1) % 3], ring[i])
    last = ring
  }
  for (let side of [-1, 1]) {
    let old
    for (let i = 0; i <= 5; i++) {
      const t = i / 5
      const w = 0.0098 * (1.001 - t * t)
      let row = []
      for (let j of [-1, 0, 1]) {
        const x = side * (0.004 + 0.159 * t * t)
        const y = 0.59 + 0.074 * side + 0.192 * t - 0.141 * t ** 3 - 0.37 * w * abs(j)
        const z = 0.061 * sin(1.91 * t) + w * j
        row.push(point(x, y, z, ochre, 0.93 + j * 0.079, [(t - 0.37) * side, 0.681, j * 0.474]))
      }
      if (old) for (let j = 0; j < 2; j++) quad(old[j], row[j], row[j + 1], old[j + 1])
      old = row
    }
  }
  for (let i = 0; i < 16; i++) {
    let u = i / 15
    const side = i % 2 === 0 ? -1 : 1
    const a = PI * i + 0.23 * sin(2.9 * i) + side * 0.36
    const taper = 0.762 + 0.238 * sin(PI * u)
    const radius = 0.0058 * taper
    const y = 0.833 + u * 0.142
    const x = cos(a),
      z = sin(a)
    const seed = (r, h, b, k, n, v) => {
      const c = gold.map((tone, j) => tone * v + straw[j] * (1 - v))
      return point(x * r - z * b, y + h, z * r + x * b, c, k, [
        x * n[0] - z * n[2],
        n[1],
        z * n[0] + x * n[2],
      ])
    }
    let base = seed(0.001, -0.011, 0, 0.674, [0.18, -1, 0], 0)
    const waist = []
    for (let j = 0; j < 5; j++) {
      let q = (2 * PI * j) / 5
      const X = cos(q),
        Z = sin(q)
      waist.push(
        seed(
          (1.053 + X) * radius,
          0.006 - 0.0021 * X,
          radius * Z,
          0.952 + 0.119 * Z,
          [X, -0.263 * X, Z],
          0.421 + 0.321 * X,
        ),
      )
    }
    const tip = seed(radius * 2.19, 0.017, 0, 1.124, [0.61, 0.83, 0], 1)
    for (let j = 0; j < 5; j++) {
      idx.push(waist[j], waist[(j + 1) % 5], tip, base, waist[(j + 1) % 5], waist[j])
    }
    const far = seed(
      0.024 + 0.004 * sin(i),
      0.066 + 0.014 * cos(i * 0.914),
      0.0034,
      0.968,
      [0.7, 0.24, 0.1],
      1,
    )
    const l = seed(0.0123, 0.015, -0.00077, 1, [1, 0, 0], 0.4)
    const r = seed(0.0123, 0.015, 0.00077, 1, [1, 0, 0], 0.4)
    idx.push(l, far, r)
  }
  const g = new T.InstancedBufferGeometry()
  function attr(values) {
    return new T.Float32BufferAttribute(values, 3)
  }
  g.setAttribute('position', attr(xyz))
  g.setAttribute('normal', attr(shading))
  g.setAttribute('tint', attr(tint))
  g.setIndex(idx)
  return g
}

export function closeField(stream) {
  uni('grainDetail', true)
  uni('fieldGlass', 0)
  let lens, g, roots, habit
  let x0 = Infinity,
    z0 = Infinity,
    n = 0
  function open() {
    g = spikelet()
    function list(name, size) {
      const attr = new T.InstancedBufferAttribute(new Float32Array(count * size), size)
      attr.setUsage(T.DynamicDrawUsage)
      g.setAttribute(name, attr)
      return attr
    }
    roots = list('rooted', 3)
    habit = list('habit', 4)
    lens = mesh(g, shader(vertex, fragment), 3)
    lens.userData.kind = 'awns'
    lens.userData.always = true
  }
  function gather(p) {
    x0 = p.x
    z0 = p.z
    n = 0
    for (let item of stream.all().values()) {
      if (!item) continue
      const { rooted, position } = item.geometry.attributes
      const center = item.geometry.userData.parcel
      if (abs(x0 - center[0]) > 11.816 || abs(z0 - center[1]) > 11.816) continue
      const lo = rooted.array
      for (let i = 0; i < lo.length && n < count; i += 12) {
        const x = lo[i],
          z = lo[i + 2],
          dx = x - x0,
          dz = z - z0
        if (abs(dx) > 3.813 || abs(dz) > 3.813 || dx * dx + dz * dz > 14.533) continue
        if (!lens) open()
        const random = rng((hash(Math.floor(x * 127), Math.floor(z * 127), 9167) * 1e8) | 0)
        const h = position.array[i + 7] - lo[i + 1]
        for (let j = 0; j < 11 && n < count; j++) {
          const u = x + 0.422 * (random() - 0.5),
            v = z + 0.442 * (random() - 0.5)
          roots.setXYZ(n, u, lo[i + 1], v)
          habit.setXYZW(
            n,
            PI * 2 * random(),
            h * (0.824 + 0.136 * random()),
            0.812 + 0.232 * random(),
            random() - 0.42,
          )
          n++
        }
      }
    }
    if (lens) {
      g.instanceCount = n
      for (let a of [roots, habit]) {
        a.clearUpdateRanges()
        if (n) a.addUpdateRange(0, n * a.itemSize)
        a.needsUpdate = true
      }
    }
  }
  return (p, fast, altitude) => {
    U.fieldGlass.value = 0
    if (lens) lens.visible = false
    if (!U.grainDetail.value || fast || abs(p.v) > 10 || altitude > 3.84 || altitude < 0.06) {
      x0 = Infinity
      return
    }
    if (abs(p.x - x0) > 0.274 || abs(p.z - z0) > 0.274) gather(p)
    if (!n) return
    lens.visible = true
    U.fieldGlass.value = Math.min(1, (3.84 - altitude) * 0.86)
  }
}
