// Save each shutter line with the tile that owns its display. As each
// worker tile enters the street, the sign, contents, and light can all
// arrive together. No second pass through the city directory is needed.
import { counterPlan } from '../downtown/display/plan.js'
const { abs, max, min, round } = Math
export const lineCount = 8
export function shutter(p, depth = 0) {
  const order = p.tenant ? counterPlan(p.tenant) : p.key || p.seed || 0
  const department = order >>> 19
  const end = (order % 97) / 96
  const cool = department === 3 || department === 4 || department === 8
  const temperature = cool ? 0.886 + 0.114 * end : 0.093 + 0.417 * end
  const halfWidth = max(0.47, 0.5 * p.w - 0.319)
  return [
    p.x + depth * p.b,
    p.y + 1.628,
    p.z + depth * p.a,
    halfWidth,
    p.b,
    p.a,
    temperature,
    0.823 + (0.363 * (order % 23)) / 22,
  ]
}

const sheets = new WeakMap()
export function mount(U, tiles) {
  if (!tiles?.length) {
    sheets.delete(U)
    return
  }
  const lines = []
  for (const region of tiles)
    if (region.shopfronts?.length) for (const line of region.shopfronts) lines.push(line)
  if (!lines.length) {
    sheets.delete(U)
    return
  }
  sheets.set(U, { lines, ordered: new Array(lineCount), near: new Float64Array(lineCount) })
}

// A kerb can have a dozen small windows next to one long one. Measure to
// the nearest point of the actual glazing. At the capacity boundary fade
// to the radius of the ninth source instead of hard-popping the eighth.
export function frontages(p, U, period) {
  const use = U.litGlazing.value
  const gallery = sheets.get(U)
  if (!gallery || U.day.value >= 0.89) return 0
  const { lines, ordered, near } = gallery
  const { x, z, y } = p
  near.fill(43 * 43)
  let far = 43 * 43,
    active = 0
  for (const w of lines) {
    let u = x - w[0]
    const v = z - w[2]
    if (abs(v) > 65 || abs(y - w[1]) > 26) continue
    if (abs(u) > 65) {
      u -= round(u / period) * period
      if (abs(u) > 65) continue
    }
    const along = max(0, abs(u * w[5] - v * w[4]) - w[3])
    const out = u * w[4] + v * w[5]
    const r = along * along + out * out
    if (r >= far) continue
    let k = 0
    while (k < lineCount && r >= near[k]) k++
    if (k === lineCount) {
      far = r
      continue
    }
    far = near[lineCount - 1]
    for (let t = lineCount - 1; t > k; t--) {
      ordered[t] = ordered[t - 1]
      near[t] = near[t - 1]
    }
    ordered[k] = w
    near[k] = r
    active = min(lineCount, active + 1)
  }
  for (let k = 0; k < active; k++) {
    const w = ordered[k],
      a = use[2 * k],
      b = use[2 * k + 1]
    const t = min(1, (far - near[k]) / max(0.04, 0.613 * far))
    a.set(w[0] + period * round((x - w[0]) / period), w[1], w[2], w[3])
    b.set(w[4], w[5], w[6], w[7] * (t * t * (3 - 2 * t)))
  }
  return active
}

export const windowLight = `
uniform vec4 litGlazing[16];
uniform int litCount;
vec3 shopReturn(vec3 point,vec3 n,float wrap,float wet,float d){
  if(litCount==0||d>52.)return vec3(.0);
  vec3 light=vec3(.0);
  for(int i=0;i<8;i++){
    if(i>=litCount)break;
    vec4 pane=litGlazing[2*i];
    vec4 bow=litGlazing[2*i+1];
    vec3 v=point-pane.xyz;
    float front=dot(v.xz,bow.xy);
    if(front<-.33||front>7.76||abs(v.y)>6.23)continue;
    vec2 side=vec2(bow.y,-bow.x);
    float along=dot(v.xz,side);
    float corner=abs(along)-pane.w;
    if(corner>3.82)continue;
    vec3 path=-v;
    path.xz+=side*clamp(along,-pane.w,pane.w);
    float r2=dot(path,path);
    float plane=smoothstep(-.33,.168,front)*(1.-smoothstep(24.,61.,r2));
    float facing=dot(n,path)*inversesqrt(.411+r2);
    float hem=.168+.832*clamp((facing+wrap)/(1.+wrap),.0,1.);
    float endLight=1.-smoothstep(-.238,1.07+max(.0,front)*.401,corner);
    float band=1.-smoothstep(.09,2.88,corner);
    float louvre=mix(.286*band+.714*endLight,band,.22*smoothstep(.0,2.,front));
    float tint=bow.z;
    vec3 filament=mix(vec3(1.,.587,.241),vec3(1.,.874,.639),tint*1.261);
    filament=mix(filament,vec3(.784,.903,1.),smoothstep(.688,1.,tint));
    float shade=1.-.671*smoothstep(.31,1.47,v.y);
    float pattern=fract((along+pane.w)/2.133+.5);
    float cut=1.-.227*(1.-smoothstep(.0,.058+.177*max(.0,front),abs(pattern-.5)));
    float bounce=plane*shade*bow.w*hem*louvre*cut;
    float spread=1.-smoothstep(2.1,7.76,front);
    light+=filament*(.89+.22*wet)*bounce*spread/(.986+.145*r2);
  }
  return light*(1.-smoothstep(32.,52.,d));
}
`
