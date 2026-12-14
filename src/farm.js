import { postOffset, gateAngle } from './post.js'
import { ground, homeZ, shift, rng } from './land.js'

const ivory = 0xf1e8d4,
  wood = 0x845739,
  pine = 0xb78b63,
  walnut = 0x583825,
  green = 0x304d49
const black = 0x24252a,
  zinc = 0x747d83,
  copper = 0xad6928,
  warm = 0xffce71,
  cream = 0xd7c196
const signs = [-1, 1]
const tau = 2 * Math.PI

// Curved edges and the piping on the seats are swept around a rounded
// rectangle. The narrower layers roll the upholstery beneath its frame.
function cushion(B, x, y, z, w, h, d, r, c, m = 54) {
  const edge = (i, g) => {
    const corner = Math.floor(i / 5)
    const a = (corner * Math.PI) / 2 + ((i % 5) * Math.PI) / 8
    const dx = corner === 0 || corner === 3 ? 1 : -1,
      dz = corner < 2 ? 1 : -1
    return [
      x + dx * (w / 2 - r) + Math.cos(a) * r * g[0],
      y + h * g[1],
      z + dz * (d / 2 - r) + Math.sin(a) * r * g[0],
    ]
  }
  const layers = [
    [0.44, -0.5],
    [0.87, -0.38],
    [1, 0],
    [0.89, 0.34],
    [0.56, 0.46],
  ]
  for (let i = 0; i < 20; i++) {
    let j = (i + 1) % 20
    for (let a = 0; a < layers.length - 1; a++) {
      let g = layers[a],
        t = layers[a + 1]
      const A = edge(i, g),
        D = edge(j, g)
      B.quad(
        A,
        D,
        edge(j, t),
        edge(i, t),
        c,
        m,
        Math.hypot(A[0] - D[0], A[2] - D[2]),
        h * (t[1] - g[1]),
        0.71 + a * 0.11,
      )
    }
    for (let s of signs) {
      const g = layers[s < 0 ? 0 : 4],
        p = [x, y + h * 0.528 * s, z]
      const a = edge(i, g),
        b = edge(j, g)
      B.quad(a, b, p, p, c, m, 0.5, d / 2, s < 0 ? 0.62 : 1.11)
      const k = B.st.length - 8
      for (let [f, u] of [a, b, p, p].entries()) {
        B.st[k + f * 2] = u[0] - x
        B.st[k + f * 2 + 1] = u[2] - z
      }
    }
  }
}

function rotated(B, x, y, z, angle, action) {
  const center = [B.x, B.y, B.z, Math.atan2(B.b, B.a)]
  B.origin(...B.point(x, y, z), center[3] + angle)
  action()
  B.origin(...center)
}

// Local +Z looks out of each wall. Keep the line of sight open across
// the actual room so the light and moving objects match both sides.
export function openWindow(B, k, h, col, barn) {
  const width = barn ? 21 : 9
  const low = barn ? 3.31 : 0.884,
    high = barn ? 5.16 : 2.47
  const half = barn ? 1.146 : 0.774
  const panel = barn ? 9 : 4,
    paint = barn ? cream : ivory
  const centers = barn ? [-8, -4, 0, 4, 8] : k > 0 ? [-2.44] : [-2.44, 2.44]
  rotated(B, k * (barn ? 7.4 : 5.4), 0, 0, (k * Math.PI) / 2, () => {
    B.box(0, low * 0.5, 0, width, low, 0.2, col, panel)
    B.box(0, (h + high) * 0.5, 0, width, h - high, 0.2, col, panel)
    let prev = -width * 0.5
    const fill = (end) => {
      B.box((prev + end) * 0.5, (low + high) * 0.5, 0, end - prev, high - low, 0.2, col, panel)
    }
    for (let x of centers) {
      fill(x - half)
      const H = high - low,
        y = (low + high) * 0.5
      B.box(x, low, 0, 2 * half + 0.31, 0.13, 0.398, paint)
      B.box(x, high, 0, 2 * half + 0.31, 0.14, 0.329, paint)
      B.box(x, high + 0.09, 0.133, 2 * half + 0.427, 0.052, 0.114, paint)
      B.box(x, y, 0, 2 * half, 0.059, 0.127, paint)
      if (barn) {
        for (let side of signs) B.box(x + side * 0.389, y, 0, 0.079, H, 0.106, paint)
      } else {
        B.box(x, y, 0, 0.054, H, 0.132, paint)
        for (let side of signs) B.box(x + side * 0.385, y, 0, 0.027, H, 0.079, paint)
      }
      for (let s of signs) {
        B.box(x + half * s, y, 0, 0.126, H, 0.304, paint)
        if (!barn) {
          const a = x + s * (half + 0.357)
          B.box(a, y, 0.16, 0.493, H + 0.17, 0.091, green, 50)
          for (let dy of [-0.765, -0.051, 0.765]) B.box(a, y + dy, 0.222, 0.46, 0.099, 0.05, 0x52706a)
          for (let t of signs) {
            B.box(a + 0.213 * t, y, 0.218, 0.056, H + 0.124, 0.047, green)
            B.box(a + t * 0.132, y - 0.756, 0.256, 0.027, 0.027, 0.027, black)
          }
        }
      }
      prev = x + half
    }
    fill(width * 0.5)
  })
}

export const homeLight = `
float fireIntensity(){
  return .76+.14*sin(clock*9.62)+.082*sin(clock*24.7)+.036*cos(clock*18.5);
}
vec3 hearth(vec2 st){
  vec2 uv=vec2(st.x,st.y);
  vec2 flow=vec2(uv.x*8.,uv.y*3.-clock*1.91);
  float wave=noise(flow)+.45*noise(flow*2.1+clock*.51);
  float feet=smoothstep(.04,.21,uv.y)*(1.-smoothstep(.32,.54,abs(uv.x-.5)));
  float level=clamp(.71*wave+.18-.97*uv.y,0.,1.);
  vec3 fire=vec3(1.99,.46,.042)*smoothstep(.0,.41,level)+vec3(.84,.68,.277)*smoothstep(.33,.61,level);
  return feet*fire*fireIntensity();
}
float roomRadius(vec3 p,float falloff){return 1./(1.+dot(p,p)*falloff);}
float edgeShadow(vec2 p,vec2 halfWidth){
  return .41+.59*smoothstep(.03,.51,length(max(vec2(.0),abs(p)-halfWidth)));
}
void homestead(vec3 world,inout vec3 c,inout vec3 glow,inout float shade,float m){
  vec3 p=world-vec3(32.,135.785,home-37.);
  float night=1.-day;
  if(abs(p.x)<5.65&&abs(p.z)<7.4&&p.y>-.49&&p.y<4.21){
    bool indoor=abs(p.x)<5.332&&abs(p.z)<4.337&&p.y>-.025&&p.y<3.367;
    if(indoor){
      if(m==4.){
        float timber=step(p.y,.886);
        c=mix(vec3(.847,.797,.676),vec3(.263,.36,.321),timber);
        c*=.967+.07*noise(world.xz*2.+p.y*8.);
      }
      float edge=min(5.34-abs(p.x),4.34-abs(p.z));
      float corner=.57+.43*smoothstep(.0,1.26,min(p.y+.07,edge+.27));
      float local=.607+.22*smoothstep(.0,1.61,max(.0,edge));
      if(p.y<.119){
        corner*=edgeShadow(p.xz-vec2(3.,2.),vec2(1.77,.599));
        corner*=edgeShadow(p.xz-vec2(-3.54,-3.872),vec2(1.665,.392));
        corner*=.68+.32*edgeShadow(p.xz-vec2(-2.27,.17),vec2(.7,.88));
        corner*=.34+.66*edgeShadow(p.xz-vec2(2.75,-.11),vec2(1.06,.51));
      }
      float fire=roomRadius((p-vec3(-4.,.49,0.))*vec3(.68,1.,.74),1.62);
      float lamp=roomRadius(p-vec3(0.,2.87,0.),.267);
      float dining=roomRadius(p-vec3(-2.27,2.16,.17),.7);
      float book=roomRadius(p-vec3(4.17,1.6,-1.18),.74);
      float kitchen=roomRadius(p-vec3(-3.64,1.74,-3.43),1.17);
      float front=roomRadius(vec3((abs(p.x)-3.36)*1.51,p.y-1.81,4.27-abs(p.z)),.57);
      float side=roomRadius(vec3(abs(p.x)-5.25,p.y-1.77,(abs(p.z)-2.42)*1.45),.58);
      vec3 amber=vec3(1.,.728,.421);
      shade=mix(local,shade,.374)*corner;
      c*=vec3(1.036,.993,.917);
      glow+=c*corner*(amber*(.119+.19*lamp+.216*dining+.066*book+.13*kitchen)+
        amber*night*(.188+.67*lamp+.58*dining+.95*book+.74*kitchen)+
        vec3(.81,.92,1.)*day*(front+side)*.42+
        vec3(1.,.39,.1)*fire*fireIntensity()*(.74+.88*night));
    }else if(p.z>4.23){
      vec3 u=vec3(abs(p.x)-1.33,p.y-2.08,p.z-4.74);
      float entry=roomRadius(u,1.22);
      vec3 v=vec3(abs(p.x)-3.38,p.y-1.57,p.z-4.56);
      float window=roomRadius(v,.79);
      glow+=vec3(1.,.676,.289)*c*(.034+night)*(.057+1.69*entry+.46*window);
    }
  }
  vec3 b=world-vec3(40.,132.133,home-76.);
  if(abs(b.x)<7.32&&abs(b.z)<10.44&&b.y>-.018&&b.y<11.73){
    float edge=min(7.4-abs(b.x),10.55-abs(b.z));
    float ao=.515+.485*smoothstep(.01,.94,min(b.y+.43,edge+.21));
    if(b.y<.062&&m==64.){
      c*=tractorAO(world.xz);
      c*=edgeShadow(b.xz-vec2(-3.26,-9.14),vec2(3.41,1.497));
      c*=edgeShadow(b.xz-vec2(3.977,-9.14),vec2(2.42,.57));
      c*=edgeShadow(b.xz-vec2(-4.22,-4.42),vec2(1.51,.62));
      c*=edgeShadow(b.xz-vec2(-5.72,6.58),vec2(.665,.51));
      c*=edgeShadow(b.xz-vec2(-5.47,4.42),vec2(.393,.33));
      c*=edgeShadow(b.xz-vec2(2.67,-7.44),vec2(.17,.17));
      c*=edgeShadow(b.xz-vec2(-4.68,8.61),vec2(.78,.27));
      c*=edgeShadow(b.xz-vec2(4.41,7.47),vec2(.865,.369));
      c*=edgeShadow(b.xz-vec2(3.64,8.06),vec2(.292,.16));
    }
    float doorway=roomRadius((b-vec3(0.,2.,10.75))*vec3(1.14,1.,.74),.054);
    float window=roomRadius(vec3(abs(b.x)-7.29,b.y-4.37,mod(b.z+2.,4.)-2.),.343);
    float lamp=roomRadius(vec3(b.x,b.y-5.1,b.z-clamp(round(b.z/6.),-1.,1.)*6.),.119);
    float overhead=roomRadius(b-vec3(-5.82,2.18,-6.52),.28);
    shade=mix(.35+.59*doorway+.33*window,shade,.214)*ao;
    glow+=vec3(.78,.881,1.)*day*c*(window*.497+.21*doorway);
    glow+=vec3(1.,.677,.386)*c*(.088+night*.94)*(.22+1.02*lamp+overhead);
  }else if(abs(b.x)<8.&&abs(b.z-10.95)<3.91){
    glow+=vec3(1.,.674,.291)*c*night*roomRadius(b-vec3(0.,5.78,11.28),.25)*1.91;
  }
}
`

function sconce(B, x, y, z, scale = 1) {
  const t = scale
  B.box(x, y + 0.072 * t, z, 0.151 * t, 0.431 * t, 0.091 * t, black)
  B.box(x, y + 0.211 * t, z + 0.15 * t, 0.048 * t, 0.052 * t, 0.27 * t, black)
  B.tube(x, y + 0.149 * t, z + 0.249 * t, 0.171 * t, 0.108 * t, green, 0, 8, 0.038 * t)
  B.tube(x, y - 0.14 * t, z + 0.249 * t, 0.111 * t, 0.292 * t, warm, 68, 8, 0.139 * t)
  B.tube(x, y - 0.173 * t, z + 0.249 * t, 0.117 * t, 0.052 * t, black, 0, 8)
  for (let a of signs)
    for (let b of signs) {
      B.beam(
        [x + a * 0.079 * t, y - 0.145 * t, z + (0.249 + b * 0.079) * t],
        [x + a * 0.098 * t, y + 0.157 * t, z + (0.249 + b * 0.098) * t],
        0.016 * t,
        black,
      )
    }
}
function outdoorChair(B, x, z, a) {
  rotated(B, x, 0.03, z, a, () => {
    const paint = 0x507168
    for (let t of signs) {
      B.box(t * 0.329, 0.356, 0.237, 0.073, 0.71, 0.072, paint, 50)
      B.beam([t * 0.313, 0.018, -0.46], [t * 0.313, 0.49, 0.37], 0.081, paint, 50)
      B.box(t * 0.341, 0.69, -0.037, 0.113, 0.079, 0.783, paint, 50)
      B.beam([t * 0.318, 0.37, -0.224], [t * 0.318, 1.12, -0.431], 0.067, paint, 50)
    }
    for (let i = -2; i <= 2; i++) {
      B.beam(
        [i * 0.122, 0.296, -0.2],
        [i * 0.122, 1.261 - 0.021 * i * i, -0.49 + 0.019 * i * i],
        0.104,
        paint,
        50,
      )
      B.beam([i * 0.12, 0.32, -0.2], [i * 0.12, 0.463, 0.389], 0.104, paint, 50)
    }
    B.box(0, 0.432, 0.331, 0.768, 0.072, 0.077, green, 50)
    B.box(0, 1.04, -0.442, 0.767, 0.07, 0.065, green, 50)
    B.block(0, 0.574, 0, 0.783, 1.16, 0.851)
  })
}
export function porch(B, h) {
  // Glazed gable and a narrow louvred vent above the covered porch.
  for (let t of signs) {
    B.box(0, 4.694, t * 4.519, 1.493, 1.154, 0.113, ivory)
    B.box(0, 4.694, t * 4.597, 1.302, 0.917, 0.094, 0x18292c)
    for (let i = -4; i <= 4; i++) B.box(0, 4.679 + i * 0.096, t * 4.681, 1.334, 0.063, 0.102, green)
    B.box(0, 5.283, t * 4.604, 1.661, 0.09, 0.214, ivory)
    B.box(0, 4.119, t * 4.604, 1.598, 0.096, 0.279, ivory)
    B.box(t * 5.96, h - 0.132, 0, 0.134, 0.136, 10.15, zinc)
    for (let s of signs) {
      B.tube(t * 5.684, -0.44, s * 4.06, 0.055, h - 0.01, zinc, 0, 9)
      B.beam([t * 5.684, h - 0.47, s * 4.06], [t * 5.96, h - 0.188, s * 4.06], 0.097, zinc)
      for (let y of [0.35, 1.416, 2.861]) B.tube(t * 5.684, y, s * 4.06, 0.063, 0.033, green, 0, 9)
      B.beam([t * 5.689, -0.37, s * 4.06], [t * 5.94, -0.39, s * 4.06], 0.112, zinc)
    }
    const u = t * 4.45
    for (let y of [0.114, 0.292, 2.61, 2.754]) {
      B.box(u, y, 6.43, 0.323, 0.079, 0.329, ivory)
    }
    B.box(u, 0.193, 6.43, 0.269, 0.186, 0.271, ivory)
    for (let y of [0.174, 0.899]) {
      B.box(t * 2.957, y, 6.477, 3.01, 0.106, 0.123, ivory)
      B.box(u, y, 5.497, 0.123, 0.106, 1.921, ivory)
    }
    B.box(t * 1.493, 0.531, 6.477, 0.183, 1.122, 0.182, ivory)
    B.box(t * 1.493, 1.094, 6.477, 0.231, 0.071, 0.229, ivory)
    for (let i = 1; i < 15; i++) B.box(t * (1.495 + i * 0.198), 0.511, 6.477, 0.053, 0.721, 0.066, ivory)
    for (let i = 1; i < 10; i++) B.box(u, 0.511, 4.54 + i * 0.19, 0.053, 0.721, 0.063, ivory)
    B.block(t * 2.96, 0.469, 6.477, 3.149, 0.94, 0.14)
    B.block(u, 1.405, 6.43, 0.234, 2.85, 0.234)
    B.beam([u, 2.195, 6.43], [t * 3.81, 2.818, 6.43], 0.123, ivory)
    B.beam([u, 2.195, 6.43], [u, 2.818, 5.79], 0.123, ivory)
    sconce(B, t * 1.33, 2.086, 4.547)
    outdoorChair(B, 3.7 * t, 5.335, -0.37 * t)
    B.box(t * 5.487, h - 0.333, 0, 0.054, 0.138, 9.16, green)
  }
  B.box(0, 2.864, 6.47, 9.433, 0.192, 0.188, ivory)
  B.box(0, 2.984, 7.018, 9.938, 0.238, 0.102, green)
  B.box(0, 2.882, 7.069, 9.969, 0.107, 0.061, ivory)
  for (let i = -7; i <= 7; i++) B.box(i * 0.648, 2.83, 5.719, 0.085, 0.134, 2.48, wood, 50)
  B.box(-4.82, h + 3.179, 0, 1.054, 0.172, 1.335, 0x796959, 64)
  for (let i of signs) B.tube(-4.82, h + 3.271, i * 0.314, 0.216, 0.368, 0x9d6749, 0, 12, 0.194)
  B.box(0, 0.031, 5.003, 1.31, 0.044, 0.739, 0x986438, 54)
  B.box(0, -0.284, 6.715, 9.427, 0.163, 0.059, ivory)
  for (let z of [4.72, 6.24])
    for (let i = -3; i <= 3; i++) {
      B.box(i * 1.437, -0.411, z, 0.208, 0.36, 0.219, 0x77624e, 50)
    }
}

function pendant(B, x, z, base, r) {
  B.tube(x, base + 0.252, z, 0.012, 3.29 - base - 0.246, black, 0, 7)
  B.tube(x, base + 0.176, z, r * 0.472, 0.178, copper, 0, 18, 0.041)
  B.tube(x, base, z, r, 0.198, green, 0, 18, r * 0.52)
  B.tube(x, base - 0.012, z, r * 1.006, 0.028, copper, 0, 18)
  B.tube(x, base - 0.039, z, r * 0.91, 0.028, 0xffe6b5, 68, 18)
  B.tube(x, base - 0.088, z, 0.081, 0.101, 0xfff4c2, 68, 12, 0.071)
}

function range(B) {
  const x = -1.326,
    z = -3.859,
    steel = 0x596062
  B.box(x, 0.502, z, 0.881, 0.891, 0.794, 0x425953)
  B.block(x, 0.507, z, 0.884, 0.911, 0.818)
  B.box(x, 0.462, z + 0.397, 0.754, 0.54, 0.05, steel)
  B.box(x, 0.462, z + 0.428, 0.622, 0.399, 0.041, 0x192531)
  B.box(x, 0.772, z + 0.47, 0.743, 0.061, 0.11, pine, 53)
  B.box(x, 0.876, z + 0.405, 0.877, 0.12, 0.057, black)
  B.box(x, 0.966, z, 0.883, 0.052, 0.796, black)
  for (let i = 0; i < 4; i++) {
    const u = x - 0.336 + i * 0.224
    B.box(u, 0.889, z + 0.443, 0.079, 0.074, 0.066, zinc)
    B.box(u, 0.902, z + 0.481, 0.029, 0.047, 0.012, cream)
    const a = x + ((i % 2) - 0.5) * 0.429,
      b = z + ((i >> 1) - 0.5) * 0.372
    B.tube(a, 0.992, b, 0.16, 0.017, 0x494749, 0, 15)
    B.tube(a, 1.009, b, 0.139, 0.004, 0x171a1b, 0, 15)
  }
  const a = x - 0.199,
    b = z + 0.132
  B.tube(a, 1.02, b, 0.137, 0.179, 0xbd5a33, 0, 16, 0.149)
  B.tube(a, 1.198, b, 0.153, 0.064, 0xc0754f, 0, 16, 0.068)
  B.tube(a, 1.256, b, 0.043, 0.041, black, 0, 10)
  for (let k of signs) {
    B.box(a + k * 0.143, 1.153, b, 0.131, 0.034, 0.044, black)
    B.box(x + k * 0.317, 2.482, -4.038, 0.038, 0.085, 0.449, black)
  }
  B.box(x, 2.38, -4.036, 0.941, 0.134, 0.492, steel)
  B.box(x, 2.269, -4.047, 0.993, 0.091, 0.552, green)
  B.box(x, 2.222, -3.868, 0.531, 0.033, 0.053, warm, 68)
  B.box(x, 2.87, -4.145, 0.51, 0.871, 0.257, steel)
  B.box(-3.065, 1.058, -3.581, 0.41, 0.111, 0.037, 0xd0ad71)
  for (let j = 0; j < 4; j++) {
    let a = -4.91 + j * 0.234,
      H = [0.418, 0.267, 0.356, 0.395][j]
    B.tube(a, 0.984, -3.97, 0.091, H, [0x485f42, 0x79583d, 0x976337, 0xd9c8aa][j], 0, 9)
    B.tube(a, 0.984 + H, -3.97, 0.097, 0.048, copper, 0, 10)
    B.box(a, 0.994 + H * 0.5, -3.889, 0.119, 0.111, 0.018, ivory)
  }
  // The cupboard is clear of the kitchen window.
  B.box(-4.792, 2.141, -4.057, 0.842, 1.364, 0.45, wood, 53)
  for (let k of signs) {
    B.box(-4.788 + k * 0.201, 2.147, -3.813, 0.361, 1.241, 0.074, green)
    B.box(-4.788 + k * 0.201, 2.147, -3.765, 0.28, 1.168, 0.041, 0x51675f)
    B.box(-4.788 + k * 0.082, 1.712, -3.731, 0.04, 0.052, 0.065, copper)
  }
}

export function estateRoom(B) {
  range(B)
  B.block(-3.54, 0.513, -3.88, 3.386, 1.004, 0.766)
  B.block(4.97, 1.31, -2.37, 0.577, 2.61, 2.647)
  B.block(-2.272, 0.479, 0.17, 1.37, 0.897, 2.047)
  B.block(3, 0.64, 1.996, 3.714, 1.132, 1.203)
  B.block(-4.82, 1.69, 0, 0.921, 3.428, 1.156)
  B.block(-4.72, 0.725, 0, 1.263, 1.441, 1.971)
  for (let s of signs)
    for (let t of signs) B.block(-2.27 + s * 1.18, 0.907, 0.17 + t * 0.56, 0.077, 0.882, 0.478)
  B.block(-0.85, 1.247, 3.58, 0.091, 2.423, 1.509)
  // Exposed ceiling beams and an ogee trim below the window sills.
  for (let i = -2; i <= 2; i++) B.box(i * 2.246 + 0.42, 3.225, 0, 0.201, 0.204, 8.62, wood, 50)
  for (let k of signs) {
    B.box(k * 5.271, 0.864, 0, 0.074, 0.071, 8.73, ivory)
    B.box(k * 5.272, 0.782, 0, 0.062, 0.061, 8.73, green)
    for (let t of signs) {
      B.box(t * 3.093, 0.854, k * 4.276, 4.559, 0.085, 0.069, ivory)
      if (k === -1) B.box(t * 0.566, 0.854, k * 4.276, 1.126, 0.083, 0.068, ivory)
    }
  }
  for (let i = 0; i < 3; i++) {
    cushion(B, 1.92 + i * 1.08, 0.639, 1.931, 1.067, 0.193, 0.951, 0.106, 0x87947c)
    cushion(B, 1.92 + i * 1.08, 0.963, 2.292, 1.071, 0.497, 0.222, 0.106, 0x7f8e74)
  }
  for (let k of signs) {
    cushion(B, 3 + k * 1.692, 0.991, 1.969, 0.316, 0.107, 1.261, 0.112, 0x6e775d)
    rotated(B, 3 + k * 1.431, 0.964, 2.022, -k * 0.231, () => {
      cushion(B, 0, 0, 0, 0.496, 0.482, 0.252, 0.117, k > 0 ? 0xc57944 : 0xe6c598, k > 0 ? 56 : 55)
    })
  }
  pendant(B, -2.275, 0.177, 2.216, 0.361)
  B.tube(4.27, 0.08, -1.087, 0.24, 0.057, zinc, 0, 12)
  B.tube(4.27, 0.133, -1.087, 0.025, 1.529, copper, 0, 10)
  B.tube(4.27, 1.47, -1.087, 0.299, 0.41, 0xffd39b, 68, 22, 0.208)
  B.tube(4.27, 1.455, -1.087, 0.305, 0.027, copper, 0, 22)
  B.tube(4.27, 1.883, -1.087, 0.212, 0.018, copper, 0, 22)
  B.box(-2.271, 0.889, 0.174, 0.439, 0.016, 2.032, 0xc3a67d, 55)
  for (let s of signs) {
    // Tea service on the tray, tumblers and cutlery at four settings.
    for (let k of signs) {
      const x = -2.27 + k * 0.416,
        z = 0.17 + s * 0.557
      B.tube(x, 0.916, z, 0.133, 0.005, 0xd2c9ac, 0, 14)
      for (let i of signs) {
        const a = z + i * 0.211
        B.box(x, 0.896, a, 0.263, 0.009, 0.019, zinc)
        B.box(x + k * 0.078, 0.899, a, 0.113, 0.017, 0.032, walnut)
        B.box(x - k * 0.1, 0.9, a, 0.071, 0.012, 0.043, zinc)
      }
    }
  }
  B.box(3.466, 0.509, -0.188, 0.386, 0.017, 0.352, pine, 53)
  for (let i = 0; i < 10; i++) {
    let a = (i / 10) * tau,
      b = ((i + 1) / 10) * tau
    B.beam(
      [3.532 + 0.086 * Math.sin(a), 0.627 + 0.079 * Math.cos(a), -0.19],
      [3.532 + 0.086 * Math.sin(b), 0.627 + 0.079 * Math.cos(b), -0.19],
      0.021,
      cream,
    )
  }
  B.box(2.311, 0.577, -0.141, 0.464, 0.026, 0.591, 0x3c6260, 57)
  B.box(2.257, 0.591, -0.159, 0.181, 0.009, 0.043, cream)
  // Logs and a shallow ember bed sit in front of the brick chimney.
  B.quad(
    [-4.219, 0.173, 0.612],
    [-4.219, 0.173, -0.612],
    [-4.219, 1.043, -0.612],
    [-4.219, 1.043, 0.612],
    0x0d0e0b,
    66,
  )
  B.box(-4.22, 0.254, 0, 0.552, 0.123, 1.262, 0x312722)
  for (let i = -3; i <= 3; i++) B.box(-4.049, 0.358, i * 0.17, 0.501, 0.045, 0.051, black)
  for (let s of signs) {
    B.beam([-4.15, 0.337, s * 0.43], [-4.03, 0.523, -s * 0.416], 0.099, walnut, 52)
    B.tube(-4.293, 1.474, s * 0.79, 0.107, 0.044, copper, 0, 12)
    B.tube(-4.293, 1.519, s * 0.79, 0.028, 0.204, copper, 0, 12)
    B.tube(-4.293, 1.723, s * 0.79, 0.062, 0.219, ivory, 0, 12)
  }
  B.box(-4.289, 1.78, 0, 0.212, 0.564, 0.763, walnut, 53)
  B.box(-4.173, 1.784, 0, 0.038, 0.491, 0.672, ivory)
  B.quad(
    [-4.146, 1.571, 0.304],
    [-4.146, 1.571, -0.304],
    [-4.146, 1.987, -0.304],
    [-4.146, 1.987, 0.304],
    ivory,
    42,
  )
}

function gateLamp(B) {
  const coat = 0x294338,
    trim = 0xa9793b,
    iron = 0x21322e,
    n = 8
  B.tube(0, 1.591, 0, 0.152, 0.039, iron, 0, 16)
  B.tube(0, 1.626, 0, 0.151, 0.026, coat, 0, 16, 0.088)
  B.tube(0, 1.653, 0, 0.087, 0.028, trim, 0, 16, 0.104)
  B.tube(0, 1.677, 0, 0.121, 0.034, coat, 0, n, 0.113)
  const at = (t, y, r) => [Math.sin(t) * r, y, Math.cos(t) * r]
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * tau) / n,
      b = a + tau / n
    B.quad(at(a, 1.704, 0.103), at(b, 1.704, 0.103), at(b, 1.906, 0.147), at(a, 1.906, 0.147), warm, 219)
    B.beam(at(a, 1.695, 0.111), at(a, 1.918, 0.153), 0.014, iron)
    B.beam(at(a, 1.713, 0.108), at(b, 1.713, 0.108), 0.009, trim)
    B.beam(at(a, 1.872, 0.146), at(b, 1.872, 0.146), 0.007, trim)
    B.beam(at(a, 1.914, 0.174), at(a, 1.998, 0.054), 0.012, iron)
  }
  B.tube(0, 1.891, 0, 0.159, 0.017, iron, 0, 16, 0.176)
  B.tube(0, 1.908, 0, 0.18, 0.014, trim, 0, 16)
  B.tube(0, 1.922, 0, 0.192, 0.013, coat, 0, 16, 0.167)
  B.tube(0, 1.935, 0, 0.172, 0.073, coat, 0, 16, 0.049)
  B.tube(0, 2.008, 0, 0.048, 0.027, iron, 0, 12, 0.027)
  B.tube(0, 2.035, 0, 0.022, 0.021, trim, 0, 12, 0.003)
  for (let s of signs) {
    const light = 0.12 * s
    B.tube(light, 1.594, 0.061, 0.011, 0.018, trim, 0, 6)
  }
}
function pierStone(B) {
  const base = 0x947c61
  B.box(0, 0.509, 0, 0.503, 1.713, 0.503, 0x594f45, 61)
  const face = [0x95836d, 0x96816a, 0xa48e72, base, 0x978570, 0xaa9475]
  for (let i = 0; i <= 5; i++) {
    const w = 0.542 + 0.012 * Math.sin(i * 19.72),
      h = 0.276,
      y = -0.213 + i * 0.285
    B.box(0, y, 0, w, h - 0.019, w, face[i], 61)
    for (let s of signs) {
      for (let t of signs) {
        const a = w * 0.5 - 0.001
        const point = (k, h, r) => [k * r, y + h * s, r]
        for (let j = 0; j < 2; j++) {
          const sc = s > 0 ? 1.126 : 0.761
          const step = (k, g, h) => {
            let p = point(k, g, h)
            return j === 1 ? [t * p[2], p[1], p[0]] : [p[0], p[1], p[2] * t]
          }
          B.quad(
            step(-1, 0.128, a),
            step(1, 0.128, a),
            step(1, 0.135, a - 0.014),
            step(-1, 0.135, a - 0.014),
            face[i],
            61,
            w,
            0.024,
            sc,
          )
        }
      }
    }
  }
  B.box(0, 1.379, 0, 0.569, 0.064, 0.569, 0x86745e, 64)
  B.box(0, 1.438, 0, 0.632, 0.092, 0.637, 0xb9aa96, 64)
  B.box(0, 1.535, 0, 0.521, 0.11, 0.524, 0xc1b397, 64)
  B.box(0, 1.593, 0, 0.438, 0.032, 0.437, 0x9f8d76, 64)
}

export function gate(B) {
  for (let z of [-12, -4]) {
    const b = homeZ + z,
      a = shift(b) + 9.6,
      y = ground(a, b)
    B.origin(a, y, b, gateAngle)
    pierStone(B)
    B.block(0, 0.779, 0, 0.54, 1.528, 0.54)
    gateLamp(B)
    if (z === -4) {
      rotated(B, postOffset[0], 0, postOffset[1], 0, () => {
        B.box(0, 0.398, 0, 0.129, 1.391, 0.134, wood, 50)
        B.box(0, 1.086, 0.148, 0.253, 0.069, 0.52, pine, 52)
        B.beam([0, 0.719, 0.041], [0, 1.069, 0.353], 0.086, wood, 50)
        B.box(0, 0.079, 0, 0.148, 0.222, 0.146, green, 65)
        for (let t of signs) {
          B.box(0.069 * t, 0.81, 0.008, 0.013, 0.081, 0.092, zinc, 65)
          B.box(0.078 * t, 0.81, 0.008, 0.012, 0.028, 0.028, copper)
        }
        B.block(0, 0.506, 0.021, 0.133, 1.246, 0.148)
        B.block(0, 1.233, 0.169, 0.291, 0.361, 0.573)
      })
    } else {
      // Orient the sign to people arriving on the bend in the road.
      rotated(B, 0.022, 0.0, 0.914, 0.62, () => {
        B.box(0, 0.927, 0, 1.91, 0.574, 0.071, walnut, 52)
        B.quad(
          [-0.916, 0.705, 0.044],
          [0.916, 0.705, 0.044],
          [0.916, 1.15, 0.044],
          [-0.916, 1.15, 0.044],
          cream,
          32,
        )
      })
    }
  }
}

export function loft(B) {
  for (let z of [-10.16, -6, -2, 2, 6, 10.16]) {
    const lower = 6.073
    B.box(0, lower, z, 14.611, 0.282, 0.223, wood, 50)
    B.box(0, 8.742, z, 0.179, 5.4, 0.201, wood, 50)
    for (let s of signs) {
      const v = s * 7.131
      B.box(v, 3.381, z, 0.218, 6.824, 0.24, wood, 50)
      B.beam([v, 6.82, z], [0, 11.39, z], 0.264, pine, 50)
      if (z !== -6 || s < 0) B.beam([v, 4.756, z], [s * 5.556, lower, z], 0.22, wood, 50)
      else B.beam([v, 5.384, z], [6.829, lower, z], 0.18, wood, 50)
      B.beam([0, lower, z], [s * 4.951, 8.212, z], 0.21, wood, 50)
      B.box(s * 4.867, 7.173, z, 0.156, 2.218, 0.192, pine, 50)
      B.box(s * 4.867, lower, z, 0.385, 0.37, 0.258, zinc)
      B.box(s * 7.13, 0.156, z, 0.344, 0.327, 0.374, zinc)
    }
  }
  B.box(0, 11.358, 0, 0.218, 0.267, 20.756, wood, 50)
  for (let s of signs) {
    for (let i = 1; i <= 5; i++) {
      const x = i * 1.296
      B.box(s * x, 11.411 - 0.604 * x, 0, 0.177, 0.253, 20.748, walnut, 50)
    }
    B.box(s * 7.169, 3.113, 0, 0.183, 0.174, 20.651, wood, 50)
    B.box(s * 7.169, 5.287, 0, 0.183, 0.174, 20.651, wood, 50)
    B.box(s * 6.416, 2.533, 10.875, 0.139, 4.812, 0.067, cream)
    B.box(s * 2.809, 2.536, 10.875, 0.139, 4.775, 0.081, cream)
    for (let y of [0.161, 4.861]) B.box(s * 4.61, y, 10.876, 3.827, 0.149, 0.078, cream)
    B.box(s * 3.021, 1.339, 10.943, 0.075, 0.427, 0.084, zinc)
    for (let dy of [-0.205, 0.205]) B.box(s * 3.021, 1.339 + dy, 10.911, 0.076, 0.049, 0.111, black)
    B.box(4.63 * s, 5.29, 10.934, 3.883, 0.088, 0.164, zinc)
    for (let t of signs) {
      B.box(4.63 * s + 1.36 * t, 5.099, 10.956, 0.116, 0.434, 0.097, black)
    }
  }
  // Upper deck over the hay store, open centre aisle and wall ladder.
  B.box(0, 3.781, -8.36, 14.481, 0.189, 3.902, pine, 50)
  B.box(0, 3.639, -6.458, 14.646, 0.255, 0.236, wood, 50)
  B.block(-0.59, 4.31, -6.553, 13.019, 0.922, 0.1)
  B.block(-3.19, 4.144, -9.164, 6.762, 0.574, 1.811)
  B.block(2.874, 4.251, -8.88, 1.931, 0.734, 0.721)
  for (let i of [-6, -4, -2, 0, 2, 4, 6]) {
    B.box(i, 4.338, -6.576, 0.098, 1.039, 0.118, wood, 50)
    if (Math.abs(i) === 4) {
      B.box(i, 1.833, -6.473, 0.22, 3.649, 0.231, wood, 50)
      B.block(i, 1.833, -6.473, 0.226, 3.644, 0.236)
    }
  }
  for (let y of [4.31, 4.786]) B.box(-0.59, y, -6.553, 13.019, 0.119, 0.1, pine, 50)
  for (let x of [6.35, 6.897]) B.beam([x, 0.012, -5.664], [x, 4.343, -6.469], 0.076, wood, 50)
  for (let i = 1; i < 13; i++) B.box(6.617, i * 0.313, -5.65 - i * 0.058, 0.596, 0.068, 0.085, wood, 50)
  // Three enamel work lights between roof trusses.
  for (let z of [-6, 0, 6]) {
    B.tube(0, 5.319, z, 0.028, z === 0 ? 6.16 : 0.73, black, 0, 8)
    B.tube(0, 5.206, z, 0.18, 0.306, zinc, 0, 10, 0.073)
    B.tube(0, 4.992, z, 0.531, 0.283, green, 0, 16, 0.169)
    B.tube(0, 4.981, z, 0.553, 0.031, zinc, 0, 16)
    B.tube(0, 4.948, z, 0.491, 0.033, warm, 68, 16)
  }
  sconce(B, 0, 5.841, 10.692, 1.74)
}

function bale(B, x, y, z, a, color = 0xc9a458) {
  rotated(B, x, y, z, a, () => {
    B.box(0, 0.289, 0, 1.326, 0.574, 0.793, color, 63)
    for (let s of signs) B.box(s * 0.372, 0.289, 0, 0.016, 0.581, 0.804, 0x90743d)
  })
}

export function equipment(B) {
  B.origin(40, ground(40, homeZ - 76) + 0.58, homeZ - 76)
  const r = rng(231)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      const x = i * 1.379 - 5.998
      const z = -9.748 + j * 0.862
      const n = (j === 2 ? 2 : 3) + Math.floor(3 * r())
      for (let k = 0; k < n; k++) {
        const y = k * 0.588
        bale(B, x + 0.097 * r(), y, z, (r() - 0.5) * 0.095, k % 2 === 0 ? 0xd7b368 : 0xbd9951)
      }
      if (i % 2 === 0 && j < 2) bale(B, x, 3.906, z, 0.012)
      B.block(x, n * 0.295, z, 1.35, n * 0.59, 0.872)
    }
  for (let t of [2.63, 5.27]) {
    for (let i of signs)
      for (let j of signs) B.box(t + i * 1.17, 0.522, -9.159 + j * 0.628, 0.096, 1.047, 0.096, green)
    B.box(t, 1.077, -9.154, 2.621, 0.141, 1.408, pine, 52)
    B.block(t, 0.574, -9.154, 2.621, 1.149, 1.408)
  }
  for (let j = 0; j < 5; j++) {
    B.tube(1.49 + j * 0.27, 1.15, -9.31, 0.112, 0.311, j % 2 ? green : copper, 0, 12)
    B.tube(1.49 + j * 0.27, 1.456, -9.31, 0.121, 0.047, zinc, 0, 12)
  }
  for (let s of signs) {
    B.box(s * 5.164, 1.242, -10.17, 0.101, 2.461, 0.103, wood, 50)
    B.box(s * 5.164, 2.48, -10.067, 3.399, 0.096, 0.582, wood, 50)
  }
}
