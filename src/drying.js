import { geo, mesh, shader } from './render.js'
import { ground, smooth } from './land.js'
import { line, linen, sag, hanging, airDry, resetWash, flutter } from './linen.js'

export function pegs(B) {
  const { x, z, width } = line
  B.origin(x, ground(x, z), z)
  const zinc = 0x636964,
    oak = 0x8b6143
  for (let end of [0, width]) {
    B.tube(end, -0.28, 0, 0.099, 2.751, oak, 50, 9, 0.081)
    B.tube(end, 0.0, 0, 0.132, 0.183, 0x726e65, 64, 10)
    B.tube(end, 2.421, 0, 0.094, 0.066, zinc, 14, 11, 0.086)
    B.tube(end, 2.482, 0, 0.089, 0.074, 0x454549, 14, 11, 0.016)
    B.block(end, 0.994, 0, 0.204, 2.653, 0.204)
    for (let i of [-1, 1]) B.tube(end, 2.248 + 0.037 * i, 0, 0.095, 0.021, zinc, 14, 9)
  }
  const step = width / 20
  for (let i = 0; i < 20; i++)
    B.beam([step * i, sag(step * i), 0], [step * (i + 1), sag(step * (i + 1)), 0], 0.014, 0xc3b59c)
  for (let [start, w, , , , kind] of linen) {
    for (let f of w > 2 ? [0, 0.5, 1] : [0, 1]) {
      const a = start + f * w,
        y = sag(a)
      B.box(a, y + 0.021, 0, 0.032, 0.101, 0.026, kind === 1 ? 0x9a4241 : 0xcea776, 1)
      B.box(a, y + 0.026, 0, 0.034, 0.019, 0.033, zinc)
    }
  }
  B.origin(0, 0, 0)
}
const fabric = `
  attribute float fabric;
  varying float code;
  varying vec3 normalView;
  varying vec2 st;
  void main(){
    st=uv;
    code=fabric;
    normalView=normal;
    project((modelMatrix*vec4(position,1.)).xyz);
  }
`
const weave = `
  varying vec3 normalView;
  varying float code;
  varying vec2 st;
  float thread(float t,float width){
    float w=max(fwidth(t),.0001);
    return 1.-smoothstep(width-w*.45,width+w*.655,abs(t));
  }
  void main(){
    float d=length(vPos);
    vec3 cream=vec3(.938,.912,.824);
    float edge=min(st.y,1.-st.y);
    float selvage=min(edge,min(st.x,1.-st.x));
    vec3 c=cream;
    if(code<.5){
      float stripe=thread(edge-.13,.029)+thread(edge-.174,.006)+thread(edge-.071,.006);
      c=mix(vec3(.234,.408,.464),cream,clamp(stripe,.0,1.));
    }else if(code<1.5){
      vec2 square=st*vec2(14.,10.);
      vec2 dark=1.-smoothstep(vec2(.236),vec2(.274),abs(fract(square)-.5));
      c=mix(cream,vec3(.626,.17,.111),.5*(dark.x+dark.y));
    }else if(code<2.5){
      c=vec3(.936,.92,.866);
      float seam=thread(selvage-.024,.004);
      c*=1.-.172*seam;
    }else{
      c=mix(vec3(.861,.65,.339),vec3(.99,.848,.592),thread(edge-.086,.024));
    }
    float grain=noise(st*431.);
    float crease=noise(st*vec2(65.,2.));
    c*=.939+.104*grain+.087*(crease-.5)-.142*thread(selvage,.014);
    vec3 n=normalize(normalView);
    if(dot(n,vPos)>.0)n=-n;
    float wrapLight=.774+.27*abs(dot(sun,n))+.124*n.y;
    float glow=.193*max(.0,-dot(n,sun));
    c*=.814+.186*smoothstep(.0,.451,st.y);
    c=lit(c)*(wrapLight*mix(.52,1.,direct(vPos))+glow);
    finish(atmos(c,vPos),1.);
  }
`

export function laundry() {
  const { x, z, width } = line
  const y = ground(x, z)
  let sheet,
    pieces,
    last = NaN,
    lastSolve = NaN,
    time = 0,
    remaining = 0
  function prepare() {
    pieces = linen.map((row) => hanging(...row))
    let pos = [],
      st = [],
      type = [],
      idx = []
    for (let a of pieces) {
      const offset = pos.length / 3
      pos.push(...a.xyz)
      st.push(...a.uv)
      type.push(...a.colour)
      for (let i of a.index) idx.push(i + offset)
    }
    const g = geo({ position: [pos, 3], uv: [st, 2], fabric: [type, 1] }, idx)
    const mat = shader(fabric, weave, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
    sheet = mesh(g, mat)
    sheet.userData.kind = 'linen'
    sheet.userData.rigidRadius = width + 0.19
    sheet.position.set(x, y, z)
  }
  return (p, clock, fast, storm) => {
    const d = Math.hypot(p.x - x - width * 0.5, p.y - y, p.z - z)
    if (d > (fast ? 88 : 236)) {
      if (sheet) sheet.visible = false
      last = NaN
      return
    }
    if (!sheet) prepare()
    sheet.visible = true
    if (clock === last && Number.isFinite(lastSolve)) return
    last = clock
    const blend = 1 - smooth(14, 28, d)
    const skipped = clock - lastSolve,
      dt = 1 / 64
    if (blend <= 0) {
      remaining = 0
      lastSolve = NaN
    } else if (!(skipped >= 0 && skipped <= 0.57)) {
      // A teleport can enter the near range in one step. A normal approach
      // has many frames of overlap for the fabric to settle under gravity.
      remaining = blend > 0.5 ? 0.1875 : dt
      time = clock - remaining
      for (let a of pieces) resetWash(a)
    } else remaining += skipped
    if (blend > 0) lastSolve = clock
    const body = p.mode === 'walk' && d < 6.831 ? { x: p.x - x, y: p.y - y, z: p.z - z } : null
    while (remaining >= dt) {
      time += dt
      for (let a of pieces) airDry(a, dt, time, storm, body)
      remaining -= dt
    }
    const g = sheet.geometry,
      attr = g.attributes.position
    let offset = 0
    for (let a of pieces) {
      if (blend < 1) flutter(a, attr.array, offset, clock, storm, blend)
      else attr.array.set(a.xyz, offset)
      offset += a.xyz.length
    }
    attr.needsUpdate = true
    g.computeVertexNormals()
  }
}
