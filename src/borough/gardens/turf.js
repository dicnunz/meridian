// Patch centres are on the same paved triangle mesh as the walker.
// The exact distance at the ROOT, rather than the tip, clips a blade
// to the kerb. A long blade can arch over the edge.
import { hash, rng } from '../../land.js'
import { geo } from '../../batch.js'
import { placement } from '../placements.js'
import { bankAt, townPoint } from './grove.js'
import { texel, pitch, side } from './plate.js'
import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
import { stemContact } from '../../footfall.js'

const { PI, cos, sin, min, max, abs } = Math
const size = 2.728
const half = size * 0.5
const span = half
export function lawnPieces({ mask, get, plots }) {
  const rows = []
  for (let { p } of plots) {
    const k = p.id
    if (k === 15 || k === 31) continue
    const long = k === 23 || k === 24 || k === 145 || k === 149 || k === 59
    for (let x = p.a + half; x < p.c; x += size)
      for (let z = p.b + half; z < p.d; z += size) {
        const bank = bankAt(mask, p, x, z)
        if (bank < -1.928 || !p.fits(x, z, 1.963)) continue
        let [u, v] = townPoint(p, x, z)
        const [i, j] = texel(p, x, z)
        const h = get(u, v)
        // A long strip occasionally straddles a bevel in the slab.
        // Keep roots below the lower of the two local planes.
        const L = get(u - span, v, h - 0.365),
          R = get(u + span, v, h - 0.365)
        const B = get(u, v - span, h - 0.365),
          T = get(u, v + span, h - 0.365)
        const dx = (R - L) / (2 * span),
          dz = (T - B) / (2 * span)
        let bottom = min(h, (R + L) * 0.5, (T + B) * 0.5)
        if (abs(dx) + abs(dz) > 0.0001 || abs(h - bottom) > 0.0001) {
          for (let i of [-span, span])
            for (let j of [-span, span])
              bottom = min(bottom, get(u + i, v + j, h - 0.365) - i * dx - j * dz)
        }
        const bed = min(h, bottom + 0.003)
        if (max(abs(dx), abs(dz)) > 0.088) continue
        const f = hash(u * 73, v * 89, 48)
        let m = long ? 0.126 + 0.094 * f : 0.086 + 0.056 * f
        rows.push(placement(u, bed, v, f, m, dx, dz, i / side, j / side))
      }
  }
  return rows
}
// A square metre of formal lawn has roughly 160 individual blades in
// the near mesh. Blade groups become smaller until only the irregular
// seed tips of the tallest clumps remain at a distance.
export function bunch(tier) {
  let points = [],
    seeds = [],
    crop = [],
    order = []
  function point(x, z, u, v, g, dir, h, w, t, m) {
    const d = t * t * h * 0.0781
    points.push(x * w * cos(dir) + d * sin(dir), t * h - 0.054, -x * w * sin(dir) + d * cos(dir))
    seeds.push(u, v)
    crop.push(t, g, m)
  }
  const n = tier === 2 ? 393 : tier ? 109 : 24
  for (let j = 0; j < n; j++) {
    const r = rng(817 + j * 41)
    const u = r(),
      v = r(),
      g = r()
    const h = 0.449 + r() * 0.735
    const alpha = r() * PI * 2
    const count = tier >= 1 ? 3 : 2
    for (let i = 0; i < count; i++) {
      const a = alpha + i * 2.39
      const t = h * (0.789 + 0.337 * r())
      const w = (0.00289 + 0.0051 * r()) * (tier === 0 ? 2.43 : tier === 1 ? 1.323 : 1)
      const m = j < 24 ? 0 : j < 109 ? 1 : 2
      let start = points.length / 3
      point(-1, 0, u, v, g, a, t, w, 0, m)
      point(1, 0, u, v, g, a, t, w, 0, m)
      if (tier === 2) {
        point(-0.67, 0, u, v, g, a, t, w, 0.52, m)
        point(0.67, 0, u, v, g, a, t, w, 0.52, m)
        order.push(start, start + 1, start + 2, start + 2, start + 1, start + 3)
        start += 2
      }
      point(0.0, 0, u, v, g, a, t, w, 1, m)
      order.push(start, start + 1, start + 2)
    }
  }
  return geo({ position: [points, 3], rake: [seeds, 2], growth: [crop, 3] }, order)
}

const grass = `
varying vec3 blade;
varying vec2 lawn;
`
export const turfVertex =
  streetProjection +
  grass +
  'vec3 rooted;\n' +
  stemContact +
  `
attribute vec4 siting,stretch,detail;
attribute vec3 growth;
attribute vec2 rake;
uniform sampler2D parkGround;
void main(){
   vec2 plot=siting.xz;
   vec2 translation=vec2(siting.w,siting.w*8.217);
   vec2 relative=(fract(rake+translation)-.5)*${size.toFixed(6)};
   vec2 uv0=detail.zw+relative*(1./${(pitch * side).toFixed(6)});
   vec2 edge=texture2D(parkGround,uv0).rg;
   float exposure=smoothstep(.497,.583,min(edge.x,edge.y));
   vec3 centre=siting.xyz+vec3(relative.x,dot(relative,detail.xy),relative.y);
   rooted=modelMatrix[3].xyz+centre;
   float d=length(rooted-eye);
   float t=growth.x;
   float fine=fast?.517:1.;
   float height=stretch.w;
   float grain=growth.y;
   float a=growth.z<.5?1.-smoothstep(9.,23.,d/fine):growth.z<1.5?1.-smoothstep(5.1,11.41,d/fine):1.-smoothstep(2.9,6.1,d/fine);
   a*=exposure;
   float f=plot.x*.637+plot.y*.741+clock*2.383+relative.y*.31;
   vec3 offset=position;
   offset.xz*=mix(.891,height*6.731,t)*(.783+.217*a);
   offset.x+=sin(f)*height*t*t*(.071+.213*storm);
   offset.y=(offset.y+.054)*height-.011;
   offset.y*=a;
   if(a<.006){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec3 world=rooted+offset;
   brushAside(world,grain);
   blade=vec3(grain,t,a);
   lawn=centre.xz;
   streetscape(world-eye);
}
`
export const turfSurface =
  grass +
  lux +
  `
void main(){
   float d=length(vPos);
   vec3 base=mix(vec3(.214,.308,.119),vec3(.529,.574,.213),blade.x);
   float h=blade.y;
   vec4 b=districtLight(lawn);
   float shade=streetShade(streetPoint(lawn),vec3(.0,1.,.0),d);
   float rim=pow(max(.0,dot(normalize(vPos),sun)),6.);
   base*=.54+.591*h;
   base*=1.-.311*b.g;
   vec3 c=lit(base*(.713+.489*max(.0,sun.y)))*shade;
   c+=base*day*rim*h*vec3(.57,.49,.16)*shade;
   if(day<.874)c+=lampColour(b,base,.57);
   finish(atmos(c,vPos),1.);
}
`
