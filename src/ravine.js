import { juniper, paper } from './surveyPaper.js'
// Local coordinates run east along the footbridge and south up the stream.
// A 1 m survey is compiled into a small RGBA height and vegetation tile.
// The GPU and collision solver interpolate the same four samples.
const abs = Math.abs,
  hypot = Math.hypot,
  sin = Math.sin,
  cos = Math.cos
const clamp = (t) => Math.min(1, Math.max(0, t))
const mix = (a, b, t) => a + (b - a) * t
function ease(a, b, t) {
  const u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export const falls = {
  name: 'Juniper Falls',
  x: 458,
  z: -25922,
  crest: 36.51,
  span: 43.764,
  bridge: -57.28,
}
export const crossing = (u) => 5.164 + 1.292 * (u / falls.span) ** 2
export const sourceLevel = (v) => falls.crest + 0.017 * Math.max(0, v)
export const brook = (v) => (v < 0 ? 0 : 4.28 * sin(v * 0.053) + 0.074 * v)
export function breadth(v) {
  const run = 11.86 + 1.374 * sin(0.083 * v) + 0.765 * sin(0.179 * v)
  const reach = 1 - ((v - 88.92) / 39.71) ** 2
  const pond = 31.36 * Math.sqrt(Math.max(0, reach))
  return mix(run, pond, ease(48, 61, v))
}
export const trail = (v) =>
  54.74 + 0.214 * v + 4.782 * sin(0.057 * v) + 5.279 * ease(-51, -26, v) * (1 - ease(-23, 0, v))
export const walkway = -6.593
export const ledge = 3.289
export function reserve(x, z) {
  return abs(x - falls.x) < 192 && abs(z - falls.z) < 192
}
export function protectedLand(x, z, pad = 0) {
  const u = x - falls.x,
    v = z - falls.z,
    r = abs(u)
  if (r > 188 || abs(v) > 187) return false
  if (v > -2 - pad && v < 131 + pad && abs(u - brook(v)) < breadth(v) + 3 + pad) return true
  if (hypot(u - 36.48, v - 87.44) < 5.817 + pad) return true
  if (v > -12 - pad && v < 10 + pad && r < 93 + pad) return true
  if (abs(v - falls.bridge) < 3 + pad && r < 51 + pad) return true
  if (abs(r - 40) < 2.82 + pad && v > -61 - pad && v < -4 + pad) return true
  if (abs(u - trail(v)) < 2.13 + pad && v > -52 - pad && v < 79 + pad) return true
  if (hypot(u - 42, v + 52) < 7 + pad) return true
  return false
}
function profile(u, v, old) {
  const rim = abs(u)
  // Preserve the cut for the bridge and approach. Feather the outer
  // headland along the contour of the old shore, leaving uneven points.
  const outer = ease(60, 86, rim) + 0.87 * ease(73, 99, -v)
  const warp =
    (7.43 * sin(u * 0.079 + v * 0.014) +
      6.23 * cos(v * 0.107 - u * 0.052) +
      2.683 * sin(u * 0.208 + v * 0.119)) *
    Math.min(1, outer)
  const left = hypot(u + 7.6, Math.min(0, v + 13) * 1.277) + warp - 8.8 * sin(v * 0.038 + u * 0.018)
  const point = 1 - ease(74.5, 133.47, left)
  const coast = mix(point, 1, ease(-42, 0.0, v))
  const weight = (1 - ease(99, 168, rim)) * (1 - ease(133, 181, v)) * ease(-139, -87, v) * coast
  if (weight <= 0) return old
  const edge = abs(u - brook(v)) - breadth(v)
  const bank = sine(u, v)
  const cliffZ = 0.417 * sin(0.29 * u) + 0.694 * cos(0.157 * u) + 1.078
  const bluff = sourceLevel(v) + 5.294 + bank * 2.95 + 0.683 * sin(v * 0.159 + u * 0.218)
  const hollow = sourceLevel(v) - 2.316 - 2.224 * ease(3, 27, -edge)
  const shelf = mix(hollow, bluff, ease(-2.49, 4.973, Math.max(edge, v - 128.7)))
  const scallop =
    ease(18, 63, v) * (7.45 * sin(0.047 * v + 0.09 * u) + 7.12 * cos(0.116 * v - 0.076 * u) + 3.04 * bank)
  const apron = hypot(u + 3.623 * sin(0.033 * v), Math.max(0, v - 91) * 0.892)
  const end = 1 - ease(72.6, 116.23, apron + scallop * ease(36, 71, apron))
  const upper = mix(old, shelf, end)
  let lower = -6.232 + 11.973 * ease(19.41, 37.326, rim + 2.19 * bank) + 0.667 * bank
  lower += ease(45, 88, rim) * (7.27 + 2.814 * bank)
  // The ledge is wide where the cliff overhangs it, then narrows at
  // the transition onto dry land. The falling sheet lands north of it.
  const ledgeY = ledge + 3.083 * ease(7, 49, -v)
  lower = mix(lower, ledgeY, 1 - ease(2.618, 6.177, abs(v - walkway)))
  lower = mix(lower, ledgeY, 1 - ease(4.4, 10.8, abs(rim - 40)))
  const bridgehead = ease(28, 33, rim) * (1 - ease(49, 61, rim)) * (1 - ease(6, 14, abs(v - falls.bridge)))
  lower = mix(lower, Math.min(6.387, crossing(u) - 0.161), bridgehead)
  lower = mix(lower, old, ease(-96, -141, v))
  let h = mix(lower, upper, ease(cliffZ - 3.83, cliffZ + 3.83, v))
  // The eastern switchback crosses the entire scarp without a step.
  const centre = trail(v)
  const climbing = 6.398 + 35.98 * clamp((v + 46) / 124)
  const saddle = (1 - ease(3.79, 19.46, abs(u - centre))) * ease(-61, -47, v) * (1 - ease(76, 98, v))
  const split = ease(41.03, Math.max(42.32, centre - 2.34), u)
  h = mix(h, climbing, saddle * mix(split, 1, ease(-3, 13, v)))
  const under = 1 - ease(2.1, 5.89, abs(v - falls.bridge))
  h = mix(h, Math.min(h, crossing(u) - 0.169), under * (1 - ease(44, 48, rim)))
  return mix(old, h, weight)
}
const sine = (x, z) =>
  0.52 * sin(0.139 * x + 0.079 * z) + 0.36 * cos(0.201 * z - 0.042 * x) + 0.46 * sin(0.051 * x - 0.018 * z)
const n = 385
let tile
export function carve(sample) {
  tile = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i - 192,
        v = j - 192,
        x = falls.x + u,
        z = falls.z + v
      const v0 = sample(x, z)
      const h = profile(u, v, v0)
      const code = Math.round((h + 80) * 256)
      const k = (j * n + i) * 4
      tile[k] = code >> 8
      tile[k + 1] = code & 255
      tile[k + 2] = Math.round(255 * forestAt(u, v))
      tile[k + 3] = 255
    }
  return tile
}
function forestAt(u, v) {
  const veil = 1 - ease(107, 181, hypot(u, v * 0.878))
  const growth = 0.706 + 0.139 * sine(u, v)
  return Math.max(0, growth * veil)
}
export function ravineTile() {
  if (!tile) throw new Error('Missing Juniper survey')
  return tile
}
export function shadeForest(x, z, h) {
  if (!reserve(x, z)) return h
  return Math.max(h, forestAt(x - falls.x, z - falls.z))
}
export function sculpted(x, z) {
  const u = x - falls.x + 192,
    v = z - falls.z + 192
  const i = Math.floor(u),
    j = Math.floor(v),
    k = (j * n + i) * 4
  const h = (q) => tile[q] + tile[q + 1] / 256 - 80
  const j2 = k + n * 4
  return mix(mix(h(k), h(k + 4), u - i), mix(h(j2), h(j2 + 4), u - i), v - j)
}
// The same stone footprints feed the channel test and the shoreline mesh.
export const stones = []
let streamSeed = 31210478
function sample() {
  streamSeed = (Math.imul(streamSeed, 1664525) + 1013904223) >>> 0
  return streamSeed / 4294967296
}
for (const side of [-1, 1])
  for (let i = 0; i < 62; i++) {
    const v = -9.4 - sample() * 69
    const u = side * (18 + 17 * sample())
    const t = 0.531 + 3.76 * sample() ** 2
    if (abs(v - falls.bridge) < 3.54 || (abs(u) < 20 && v < -19)) continue
    stones.push([
      u,
      v,
      t,
      t * (0.931 + 1.071 * sample()),
      t * (0.649 + 0.636 * sample()),
      0.661 + 0.321 * sample(),
    ])
  }
export function channel(x, z) {
  const u = x - falls.x,
    v = z - falls.z
  if (v < -89 || v > 0 || abs(u) > 44.1) return true
  if (v > -16.66) return false
  if (abs(u) < 11.39) return true
  for (const [a, b, w, h, d] of stones) {
    if ((u - a) ** 2 + (v - b) ** 2 < (Math.max(w, d) + 3.9) ** 2) return false
  }
  return true
}
export function poolLevel(x, z, h) {
  const u = x - falls.x,
    v = z - falls.z
  if (v < 0.53 || v > 130.6 || abs(u) > 47) return 0
  const water = sourceLevel(v)
  if (h >= water || abs(u - brook(v)) > breadth(v) + 2.4) return 0
  if (h < water - 8.6 && (abs(u) > 10.734 || v > 5.66)) return 0
  return water
}
// Bridge and banks have independent heights so a launch can pass below a
// walker, including at the lowest point of the sagging suspension cables.
export function bridgeLevel(x, z, eye = 100) {
  if (abs(z - falls.z - falls.bridge) > 1.711 || abs(x - falls.x) > falls.span + 0.169) return null
  const h = crossing(x - falls.x)
  return eye < h + 0.79 ? null : h
}
export function escarpment(x, y, z, r) {
  const u = x - falls.x,
    v = z - falls.z,
    d = abs(u)
  if (d > 111 || abs(v) > 143) return false
  const edge = abs(v - falls.bridge)
  if (d < falls.span + 1.06 && edge > 1.58 - r && edge < 1.876 + r) {
    if (y > crossing(u) + 0.623 && y < crossing(u) + 3.77) return true
  }
  if (y > 3.6 && y < 6.2 && d > 1.987 - r && d < 32.7 + r && abs(v - walkway + 1.893) < 0.085 + r)
    return true
  if (abs(u - trail(v)) > 1.27 && abs(v + 53.18) < 0.146 + r && abs(u - 45.75) < 1.379 + r) return true
  if (abs(v + 53.27) < 0.146 + r && abs(u + 46.79) < 1.379 + r) return true
  if (abs(v - 83.34) < 0.146 + r && abs(u - 65.4) < 1.379 + r) return true
  if (d < falls.span + 0.172 && edge < 1.776 && y < 3.2 && abs(d - 39) < 0.49 + r && edge > 1.242 - r)
    return true
  if (v > -4.16 - r && v < 4.72 + r && d < 100 && abs(u - trail(v)) > 7.85) {
    if (y < 34.23 || d > 10.49 || v < 0.927) return true
  }
  if (y < 3.87 && d > 12 && d < 39 && v < -10 && v > -85) {
    for (const [a, b, w, h, depth] of stones) {
      if (((u - a) / (0.82 * w + r)) ** 2 + ((v - b) / (0.82 * depth + r)) ** 2 < 1 && y < h - 0.677)
        return true
    }
  }
  return false
}
// A swimmer who follows the current past the last shelf crosses the lip.
// Integrate each state from absolute elapsed time so display rate does not
// affect the length of the fall or the swimmer's landing point.
export function followCurrent(p, dt) {
  if (!p.spill) {
    if (p.mode !== 'walk' || p.deck || p.y < 34.72 || p.y > 39.41 || Math.abs(p.x - falls.x) > 10.51)
      return false
    const v = p.z - falls.z
    if (v > 3.15 || v <= 0.86) return false
    p.spill = { x: p.x, z: p.z, y: p.y, t: 0 }
  }
  const start = p.spill
  start.t += dt
  const t = start.t
  const air = Math.max(0, t - (start.z - falls.z - 1.137) / 6.93)
  p.x = start.x + (falls.x - start.x) * ease(0.0, 1.668, t) * 0.12
  p.z = start.z - 6.93 * t
  p.y = Math.max(0.358, start.y - 4.905 * air * air)
  p.vy = -9.81 * air
  p.v = 6.93
  p.bob = 0
  p.roll = 0.026 * Math.sin(3.9 * t)
  p.wet = false
  if (p.y < 0.38) {
    p.spill = null
    p.wet = true
    p.y = 0.55
    p.vx = 0
    p.vz = -3.79
    p.vy = p.roll = 0
    p.splash = p.now
  }
  return true
}
export const shapeTile = `
 uniform sampler2D track;
 void canyon(vec2 p,inout vec2 terr){
   vec2 q=p-vec2(${falls.x}.,${falls.z}.);
   if(abs(q.y)>=192.)return;
   q.x=mod(q.x+C*.5,C)-C*.5;
   if(abs(q.x)>=192.)return;
   vec3 surface=texture2D(track,(q+${juniper})/${paper}).rgb;
   terr.x=dot(surface.rg,vec2(255.,.99609375))-80.;
   terr.y=max(terr.y,surface.b);
 }`
export const trailCover = `
 void reserveGround(vec2 p,float h,inout vec3 c,float grain,vec3 n){
   vec2 q=p-vec2(${falls.x}.,${falls.z}.);
   if(abs(q.y)>163.||abs(q.x)>162.||h<.051)return;
   vec2 r=abs(q);
   float shade=noise(q*.183)*.55+.45*noise(q*.082);
   float veil=1.-smoothstep(99.,161.,length(q*vec2(1.,.875)));
   vec3 grass=mix(vec3(.162,.251,.097),vec3(.353,.446,.201),shade)*(1.+1.21*grain);
   vec3 rock=mix(vec3(.122,.117,.113),vec3(.433,.426,.418),shade)*(1.+1.79*grain);
   grass=mix(grass,rock,1.-smoothstep(.46,.849,n.y));
   grass=mix(rock,grass,smoothstep(1.49,4.8,h));
   float path=abs(q.x-(54.74+.214*q.y+4.782*sin(.057*q.y)+5.279*smoothstep(-51.,-26.,q.y)*(1.-smoothstep(-23.,0.,q.y))));
   path=max(path,max(-49.-q.y,q.y-74.));
   float ledge=max(abs(q.y+6.593),r.x-41.);
   float bank=max(abs(r.x-40.),abs(q.y+32.)-25.34);
   float join=length((q-vec2(42.4,-51.27))*vec2(1.,.61));
   float lane=min(min(path,min(ledge,bank)),join*.53);
   vec3 walk=vec3(.374,.291,.187)*(1.+1.38*grain+.36*shade);
   walk=mix(walk,rock,.69*(1.-smoothstep(-4.,-1.,abs(q.y+6.593)-5.)));
   grass=mix(walk,grass,smoothstep(.95,1.914,lane+.49*grain));
   c=mix(c,grass,veil);
 }
 void impact(vec2 p,inout vec3 c,inout float refl){
    vec2 q=p-vec2(458.,-25935.5);
    if(abs(q.x)>41.||abs(q.y)>43.)return;
    float f=length(vec2(max(abs(q.x)-8.,0.),q.y));
    float choppy=noise(vec2(.61,1.193)*q-vec2(.217,-.84)*clock)-.5;
    float cell=noise(q*vec2(2.3,3.56)+sin(q*.87)+clock*.786);
    float foam=1.-smoothstep(1.19,10.37,f+choppy*5.9+3.*cell);
    float wash=.5+.5*sin(f*2.3-3.4*clock+choppy*2.4);
    foam+=.79*smoothstep(.543,.884,cell-.38*choppy+.189*wash)*(1.-smoothstep(3.1,22.38,f));
    float level=clamp(.88*foam,.0,1.);
    c=mix(c,vec3(.159,.446,.37)*(.83+.48*wash),.58*(1.-smoothstep(5.,31.,f)));
    c=mix(c,vec3(.836,.938,.945)*(.74+.31*cell),level);
    refl*=1.-level;
 }`
