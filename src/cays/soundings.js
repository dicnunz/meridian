// Retaining walls, the narrow arch footings, and the submerged half of
// each moving vessel belong to the diver's separate light pass. Keep
// their contact planes on the survey used by the surface controller.
import { harbour, local, links, outlines, islands, beacon, tau } from './book.js'
import { marina, models } from './moorings.js'
import { floatOn } from './tide.js'
import { Joiner } from './joiner.js'
import { dryDock } from './shipwright.js'
import { lakeVertex, lakeSurface } from '../lakeLight.js'
const { abs, cos, sin, hypot } = Math
export function pilings() {
  const posts = []
  function panel(x, z, c, s, w, d, k = 5) {
    posts.push({ x, z, c, s, w, d, k })
  }
  function wall(x, z, points) {
    for (let i = 0; i < points.length; i++) {
      const [a, b] = points[i],
        [u, v] = points[(i + 1) % points.length]
      const l = hypot(u - a, v - b),
        c = (u - a) / l,
        s = (b - v) / l
      panel(x + (a + u) * 0.5 + s * 0.633, z + (b + v) * 0.5 + c * 0.633, c, s, l * 0.5 + 0.041, 0.633)
      if (l > 33) {
        const n = Math.ceil(l / 17)
        for (let j = 0; j < n; j++) {
          const k = (j + 0.5) / n
          const x0 = x + a + (u - a) * k - 0.147 * s,
            z0 = z + b + (v - b) * k - 0.147 * c
          panel(x0, z0, c, s, 0.158, 0.164, 4)
        }
      }
    }
  }
  for (const o of islands) wall(o.x, o.z, outlines(o))
  wall(
    beacon.x,
    beacon.z,
    Array.from({ length: 48 }, (_, i) => [beacon.r * cos((tau * i) / 48), beacon.r * sin((tau * i) / 48)]),
  )
  for (const b of links) {
    if (!b.long && !b.outer) continue
    for (let k of [-1, 1]) {
      const t = b.size * k * (b.outer ? 0.22 : 0.308)
      panel(
        b.x + (b.along ? t : 0),
        b.z + (b.along ? 0 : t),
        1,
        0,
        b.along ? 1.258 : 7.333,
        b.along ? 7.333 : 1.258,
        6,
      )
    }
  }
  return posts
}
let banks
export function retainingWalls(x, z, posts) {
  if (!local(x, z, 122)) return 0
  let n = 0
  x -= harbour.x
  z -= harbour.z
  for (const o of (banks ??= pilings())) {
    const u = o.x - x,
      v = o.z - z
    if (abs(u) > 98 + o.w + o.d || abs(v) > 98 + o.w + o.d) continue
    const depth = o.k === 4 ? 2.439 : 36.42
    posts.add(u, -depth, v, depth + 0.169, o.c, o.s, o.w, o.d, o.k)
    n++
  }
  return n
}
const underside =
  lakeVertex +
  `
attribute vec4 base,param;
attribute vec4 tint;
void main(){
  vec3 q=position*base.w;
  float c=cos(param.w),s=sin(param.w);
  q.xy=mat2(c,s,-s,c)*q.xy;
  c=cos(param.z);s=sin(param.z);
  q.yz=mat2(c,s,-s,c)*q.yz;
  q.xz=mat2(param.x,-param.y,param.y,param.x)*q.xz;
  mark=tint;
  st=uv;
  send(q+base.xyz,vec3(.0,-1.,.0));
}
`
const antifouling =
  lakeSurface +
  `
void main(){
 vec3 n=normalize(cross(dFdx(point),dFdy(point)));
 if(dot(n,point)>.0)n=-n;
 float t=texture2D(ripples,(eye.xz+point.xz)*.319).b;
 float m=smoothstep(.3,.7,t);
 vec3 body=mix(mark.rgb,vec3(.23,.369,.26),.526*m)*(.827+.173*t);
 body*=.826+.174*cos(st.x*1.5);
 submerged(body,n,.093,.0,vec3(.0));
}
`
export function keels(group) {
  let hulls
  return (p, t, storm) => {
    if (!local(p.x, p.z, 134)) {
      if (hulls) for (const g of hulls) g.send()
      return
    }
    hulls ??= models.map((m) => {
      const f = new Joiner(1)
      dryDock(f, m)
      return group(f.build(), underside, antifouling, 36)
    })
    const rows = marina().groups
    for (let j = 0; j < rows.length; j++) {
      const g = hulls[j]
      for (const o of rows[j]) {
        const x = o.x + harbour.x - p.x,
          z = o.z + harbour.z - p.z
        if (abs(x) > 84 + o.w || abs(z) > 84 + o.d) continue
        floatOn(o, t, storm)
        g.add(x, o.y - p.y - p.bob, z, o.sx, o.c, o.s, o.pitch, o.roll)
      }
      g.send()
    }
  }
}
