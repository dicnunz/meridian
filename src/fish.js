import * as T from 'three'
import { shoals } from './shoals.js'
import { lakeVertex, lakeSurface } from './lakeLight.js'

// Fusiform cross-sections run from lip to caudal peduncle. Fins are
// separate fans whose tips follow the travelling wave down the body.
export function fishBody(id, far = false) {
  const yScale = [1.381, 1, 0.831, 0.697][id]
  const depth = [0.847, 0.937, 1.196, 0.746][id]
  const pos = [],
    uv = [],
    region = [],
    index = []
  function vertex(x, y, z, u, v, k) {
    const j = pos.length / 3
    pos.push(x, y * yScale, z * depth)
    uv.push(u, v)
    region.push(k)
    return j
  }
  const rings = [
    [0.462, 0.008, 0.011, 0.005],
    [0.448, 0.013, 0.028, 0.029],
    [0.404, 0.022, 0.063, 0.048],
    [0.337, 0.024, 0.101, 0.065],
    [0.243, 0.015, 0.137, 0.08],
    [0.17, 0.008, 0.163, 0.086],
    [0.032, 0.011, 0.168, 0.083],
    [-0.096, 0.014, 0.149, 0.071],
    [-0.204, 0.004, 0.107, 0.052],
    [-0.293, 0.003, 0.067, 0.038],
    [-0.357, 0.011, 0.043, 0.019],
    [-0.401, 0.009, 0.035, 0.009],
  ]
  const count = far ? 6 : 16
  let prior = -1
  for (let i = 0; i < rings.length; i++) {
    if (far && [1, 3, 5, 7, 9, 10].includes(i)) continue
    const [x, y, h, w] = rings[i],
      base = pos.length / 3
    for (let j = 0; j < count; j++) {
      const a = (Math.PI * j * 2) / count,
        c = Math.cos(a),
        s = Math.sin(a)
      vertex(x, y + c * h, s * w, x, c, 0)
    }
    if (prior >= 0) {
      for (let k = 0; k < count; k++) {
        let j = (k + 1) % count
        index.push(prior + k, base + k, base + j, prior + k, base + j, prior + j)
      }
    } else for (let j = 1; j < count - 1; j++) index.push(base, base + j, base + j + 1)
    prior = base
  }
  for (let j = 1; j < count - 1; j++) index.push(prior, prior + j + 1, prior + j)
  function fan(k, root, points) {
    const centre = vertex(...root, 0.5, 0, k)
    for (let i = 0; i < points.length; i++) {
      const v = vertex(...points[i], i / (points.length - 1), 1, k)
      if (i > 0) index.push(centre, v - 1, v)
    }
  }
  const fork = id === 0 ? -0.509 : id === 1 ? -0.469 : -0.441
  fan(
    1,
    [-0.367, 0.013, 0],
    [
      [-0.354, 0.043, 0],
      [-0.427, 0.081, 0],
      [-0.556, 0.149, 0.004],
      [-0.542, 0.075, 0.003],
      [fork, 0.008, 0],
      [-0.542, -0.081, -0.004],
      [-0.558, -0.12, -0.006],
      [-0.402, -0.04, 0],
      [-0.351, -0.028, 0],
    ],
  )
  if (id === 0 || id === 1) {
    fan(
      2,
      [-0.047, 0.108, 0],
      [
        [0.189, 0.146, 0],
        [0.132, 0.257, 0],
        [0.069, 0.24, 0],
        [0.008, 0.214, 0],
        [-0.041, 0.197, 0.003],
        [-0.133, 0.121, 0],
      ],
    )
  }
  fan(
    2,
    [-0.151, 0.091, 0],
    [
      [-0.009, 0.141, 0],
      [-0.084, 0.239, 0],
      [-0.143, 0.215, 0],
      [-0.213, 0.173, 0],
      [-0.257, 0.087, 0],
      [-0.241, 0.071, 0],
    ],
  )
  fan(
    3,
    [-0.177, -0.084, 0],
    [
      [-0.096, -0.108, 0],
      [-0.186, -0.198, 0.001],
      [-0.241, -0.172, 0.002],
      [-0.266, -0.098, 0],
      [-0.25, -0.063, 0],
    ],
  )
  if (!far)
    for (const s of [-1, 1]) {
      fan(
        4,
        [0.221, 0.023, s * 0.072],
        [
          [0.195, 0.011, s * 0.074],
          [0.065, -0.016, s * 0.159],
          [0.053, -0.063, s * 0.161],
          [0.134, -0.078, s * 0.121],
          [0.22, -0.052, s * 0.065],
        ],
      )
      fan(
        3,
        [0.091, -0.124, s * 0.023],
        [
          [0.134, -0.116, s * 0.024],
          [0.042, -0.226, s * 0.068],
          [-0.037, -0.211, s * 0.071],
          [0.011, -0.13, s * 0.043],
        ],
      )
      // Cornea, dark pupil and bright iris. Raised to hold the silhouette
      // at grazing angles instead of applying an eye to the albedo.
      const r = id === 3 ? 0.032 : 0.029
      const eye = [0.353, 0.042, s * 0.0651]
      for (let [k, rad, z] of [
        [5, 1, 0],
        [6, 0.86, 0.002],
        [7, 0.581, 0.004],
        [8, 0.179, 0.006],
      ]) {
        const x = eye[0] + (k === 8 ? 0.008 : 0),
          y = eye[1] + (k === 8 ? 0.007 : 0),
          q = eye[2] + s * z
        const center = vertex(x, y, q + 0.002 * s, 0, 0, k)
        for (let j = 0; j <= 12; j++) {
          const a = (j * Math.PI) / 6
          const dx = Math.cos(a) * rad * r,
            dy = (Math.sin(a) * rad * r) / yScale
          const v = vertex(x + dx, y + dy, q - s * dx * 0.181, 1, 1, k)
          if (j > 0) index.push(center, s > 0 ? v - 1 : v, s > 0 ? v : v - 1)
        }
      }
      fan(
        9,
        [0.441, 0.011, 0.032 * s],
        [
          [0.46, 0.012, 0.006 * s],
          [0.461, 0.005, 0.005 * s],
          [0.443, 0.004, 0.034 * s],
          [0.395, -0.008, 0.05 * s],
          [0.428, 0.009, 0.042 * s],
          [0.46, 0.012, 0.006 * s],
        ],
      )
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('part', new T.Float32BufferAttribute(region, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

const pulse =
  lakeVertex +
  `
attribute vec4 base,param,motion;
attribute float part;
varying vec3 profile;
void main(){
  vec3 q=position;
  float wave=motion.x+6.41*q.x;
  float sweep=clamp(.371-q.x,.0,1.);
  float a=.151+.063*motion.z;
  float dz=a*sweep*sweep*sin(wave);
  q.z+=dz;
  q.x+=dz*dz*.719;
  q.y+=.0145*sin(wave*.61)*sweep;
  if(part>3.51&&part<4.49){
    q.z+=.056*uv.y*sign(position.z)*sin(motion.x*.571);
    q.y+=.037*uv.y*cos(motion.x*.571);
  }
  float y=param.x,p=param.y,b=param.z+.042*sin(motion.x*.57);
  vec3 f=vec3(sin(y)*cos(p),sin(p),-cos(y)*cos(p));
  vec3 s=vec3(cos(y),.0,sin(y));
  vec3 u=cross(s,f);
  mat3 axis=mat3(f,u*cos(b)+s*sin(b),s*cos(b)-u*sin(b));
  vec3 n=normal;
  n.x-=a*(-2.*sweep*sin(wave)+6.41*sweep*sweep*cos(wave))*n.z;
  profile=position;
  mark=vec4(part,param.w,motion.y,motion.z);
  st=uv;
  send(axis*q*base.w+base.xyz,axis*n);
}
`
const scales =
  lakeSurface +
  `
varying vec3 profile;
float banding(float value,float width){
  float k=max(.0007,.68*fwidth(value));
  return 1.-smoothstep(width-k,width+k,abs(value));
}
void main(){
  vec3 n=normalize(N);
  if(dot(n,point)>.0)n=-n;
  float x=profile.x,y=profile.y;
  float light=mark.z;
  int id=int(mark.y+.1);
  vec3 belly=vec3(.935,.821,.669);
  vec3 back=vec3(.195,.368,.291);
  vec3 flank=vec3(.665,.781,.567);
  vec3 fin=vec3(.996,.517,.161);
  if(id==0){
    belly=vec3(1.,.576,.105);
    back=vec3(.126,.266,.251);
    flank=vec3(.977,.759,.264);
  }else if(id==1){
    belly=vec3(.882,.848,.541);
    back=vec3(.284,.327,.222);
    flank=vec3(.91,.794,.356);
  }else if(id==2){
    flank=vec3(.842,.761,.806);
    fin=vec3(.648,.42,.312);
    back=vec3(.199,.348,.351);
  }else{
    flank=vec3(.823,.886,.982);
    back=vec3(.117,.211,.258);
    fin=vec3(.71,.813,.812);
  }
  vec3 body=vec3(.1);
  float gloss=.18,translucence=.052;
  int area=int(mark.x+.5);
  if(area==0){
    float h=st.y;
    float bars=sin(57.*x+3.*h*h+1.38*light);
    body=mix(belly,flank,smoothstep(-.86,.061,h));
    body=mix(body,back,smoothstep(.131,.958,h));
    vec2 q=vec2(x*55.,(y+.136*x*x)*58.);
    q.y+=fract(floor(q.x)*.5);
    float cell=length(fract(q)-.5);
    float detail=1.-smoothstep(.3,1.2,max(fwidth(q.x),fwidth(q.y)));
    float rim=smoothstep(.295,.663,cell);
    vec2 fleck=(floor(q)+.5)*.031+light;
    float speck=texture2D(ripples,fleck).b;
    float sheen=detail*(.897-rim)*.195;
    if(id==0){
      body=mix(body,vec3(.214,.631,.567),smoothstep(-.02,.96,bars)*smoothstep(-.721,.64,h)*.96);
      body=mix(body,vec3(.138,.473,.469),smoothstep(.242,.317,x)*.821);
      float brow=length((profile.xy-vec2(.248,.023))*vec2(1.,1.385));
      body=mix(body,vec3(.062,.084,.103),banding(brow,.037));
      body=mix(body,vec3(.999,.392,.118),banding(brow-.04,.007));
      body+=vec3(.051,.198,.177)*smoothstep(.3,.91,speck)*detail;
    }else if(id==1){
      float stripe=smoothstep(-.1,.726,bars)*smoothstep(-.6,.449,h)*.773;
      body=mix(body,vec3(.069,.151,.138),stripe);
    }else if(id==2){
      body=mix(body,vec3(.952,.353,.376),.648*banding(h,.188));
      float spot=smoothstep(.862,.93,speck)*(1.-smoothstep(.124,.349,cell))*smoothstep(-.38,.298,h)*detail;
      body*=1.-.863*spot;
    }else{
      body*=1.-.691*banding(h,.124);
      gloss=.682;
    }
    body*=.928+.164*light+sheen;
    body*=1.-.377*banding(x-.276-.037*h*h,.006);
    n.z+=.136*detail*(rim-.4);
    gloss+=sheen;
  }else if(area<5){
    float fan=st.x/max(.137,st.y);
    float colour=.83+.163*sin(69.41*fan);
    float blend=area==2?.68:area==4?.398:.149;
    body=mix(fin,back,blend)*colour;
    translucence=.964;
    gloss=.089;
  }else{
    body=area==6?vec3(.925,.823,.33):area==8?vec3(1.31):vec3(.025,.033,.037);
    gloss=area==7?.684:.242;
  }
  submerged(body,n,gloss,translucence,vec3(.0));
}
`
export function fish(group) {
  const bank = []
  for (let id = 0; id < 4; id++)
    for (let far of [false, true]) {
      bank.push(group(fishBody(id, far), pulse, scales, far ? 412 : 187))
    }
  return (p, t, fast) => {
    shoals(p, t, fast, (x, y, z, length, yaw, pitch, roll, id, cycle, seed, shock, d) => {
      if (length < 0.02) return
      const far = d > length * (fast ? 17.8 : 44.9)
      bank[2 * id + Number(far)].add(x, y, z, length, yaw, pitch, roll, id, cycle, seed, shock)
    })
    for (let b of bank) b.send()
  }
}
