import { profiles, steps } from './azimuth.js'
import { measures } from './measures.js'
import { library } from '../../archive.js'
// Cover the space between two rings with unequal vertex counts.
// Advance around both in the same direction and spend a single
// triangle whenever either ring reaches its next vertex.
function strip(B, left, n, right, m) {
  let i = 0,
    j = 0
  while (i < n || j < m) {
    const a = left + (i % n),
      b = right + (j % m)
    if ((i + 1) * m <= (j + 1) * n || m === 1) {
      B.index.push(a, left + ((i + 1) % n), b)
      i++
      if (i === n && m === 1) break
    } else {
      B.index.push(a, right + ((j + 1) % m), b)
      j++
    }
  }
}
let radii
export function sphere(B, id, skin) {
  radii ??= library(measures)
  const start = B.nodes.length
  let prev, count
  const ring = (n, make) => {
    const base = B.nodes.length
    for (let i = 0; i < n; i++) make(i)
    if (count) strip(B, prev, count, base, n)
    prev = base
    count = n
  }
  if (B.garments) {
    for (let [h, w, d, c, t] of [
      [-0.218, 0.045, 0.036, 0.012, 1],
      [-0.127, 0.073, 0.063, 0.002, 1],
      [-0.062, 0.055, 0.054, -0.009, 0.744],
    ]) {
      ring(8, (i) => {
        const v = i * Math.PI * 0.25
        B.vertex(w * Math.sin(v), h, c + d * Math.cos(v), skin, 9 + 0.431 * t)
      })
    }
  }
  let size = steps * (id % 24)
  for (let row of profiles)
    ring(row.length, (i) => {
      const [, , x, y, z] = row[i]
      const r = 0.041 + 0.0006 * radii[size++]
      const scale = 1.009 * r
      const h = 0.124 + scale * y
      const collar = Math.min(0.3, Math.max(0, (0.007 - h) * 6))
      B.vertex(scale * x, h, scale * z - 0.01, skin, 9 + 0.431 * collar)
    })
  const n = B.nodes.length - start
  // U zero is used for untextured skin. The lower half of V carries
  // the atlas cell. The lining and inside of the mouth own .5 and 1.
  B.motion = {
    begin: start,
    tile: 0,
    coord: new Uint16Array(2 * n),
    lining: new Uint16Array(n).fill((1 + (id % 24)) * 1024),
  }
}
// The relief is sampled in its own local direction, including at the
// rear meridian. Limit the reconstructed mip footprint inside a cell.
export const streetPortrait = `
uniform sampler2D bystanders;
vec3 fromPolar(vec3 pt,float cell,vec3 tint) {
  vec3 q=pt-vec3(.0,.124,-.01);
  vec3 a=normalize(q);
  float theta=atan(a.x,a.z+1.e-8);
  float lat=asin(clamp(a.y,-.99999,.99999));
  vec2 local=vec2(.5)+vec2((theta+.58*sin(theta))*.159154943,lat*.318309886);
  float index=floor(cell*64.+.5)-1.;
  vec2 base=vec2(mod(index,4.),floor(index*.25));
  vec2 extent=vec2(256.,128.);
  float size=max(length(dFdx(a)),length(dFdy(a)))*45.2;
  float mip=clamp(log2(max(.01,size)),.0,4.);
  vec2 guard=.819*exp2(ceil(mip))/extent;
  vec2 chart=clamp(local,guard,1.-guard);
  vec3 dye=textureLod(bystanders,(base+chart)/vec2(4.,6.),mip).rgb;
  float amount=smoothstep(.118,.161,local.y)*smoothstep(-.045,.003,pt.y);
  return mix(tint*.81,dye,amount);
}
`
