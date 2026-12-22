import * as T from 'three'
import { cutCell } from './lanes/clippings.js'
import { camera, mesh, shader } from './render.js'
import { ground } from './land.js'
import { grassCell, meadowWidth as w } from './meadow.js'
import { bendStems } from './footfall.js'
const capacity = 13000
// Near the eye, grow two curved sweeps with a different reach and
// rake on each side. Blend back to the four distant edges before the
// extra subdivisions disappear.
function fan(n) {
  const g = new T.InstancedBufferGeometry(),
    verts = [],
    uv = [],
    idx = [],
    arc = []
  for (let side = 0; side < 2; side++)
    for (let j = 0; j <= 2; j++) {
      let t = j * 0.5
      for (let k = 0; k <= n; k++) {
        let d = k / n - 0.5
        const a = d * (0.981 + 0.019 * t)
        const bend = side ? 0.049 : 0.74
        const radius = 0.243 + 0.073 * t
        const tx = side ? a : 0.068 * t * t,
          tz = side ? -0.088 * t * t : a
        verts.push(tx, t, tz)
        const u = side ? d + 0.04 * t : 0.172 * Math.sin(7.82 * d + bend) - 0.112 - 0.065 * t
        const v = side ? radius * Math.cos(5.27 * d + 0.19) + 0.063 - 0.071 * t : d * 0.849 - 0.078 * t
        arc.push(u - tx, t * (0.092 * Math.cos(11.7 * d + 1.853 * side) + 0.094 * (side - 0.5)), v - tz)
        uv.push(side ? 0.5 + d : 0.5 - d, t)
        if (j < 2 && k < n) {
          const i = verts.length / 3 - 1,
            h = i + n + 1
          idx.push(i, i + 1, h, i + 1, h + 1, h)
        }
      }
    }
  g.setIndex(idx)
  g.setAttribute('arc', new T.Float32BufferAttribute(arc, 3))
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  for (const [name, count] of [
    ['rooted', 3],
    ['span', 4],
    ['bank', 4],
  ])
    g.setAttribute(
      name,
      new T.InstancedBufferAttribute(new Float32Array((n === 1 ? capacity : 2304) * count), count).setUsage(
        T.DynamicDrawUsage,
      ),
    )
  g.instanceCount = 0
  return g
}
function pastureMaterial() {
  return shader(
    bendStems +
      `
 attribute vec4 span,bank;
 attribute vec3 arc;
 varying vec4 field;
 varying vec3 tint;
 void main(){
   vec2 delta=rooted.xz-eye.xz;
   delta.x-=C*round(delta.x/C);
   float d=sqrt(dot(delta,delta)+pow(abs(rooted.y-eye.y),2.));
   bool trimmed=span.w>=8.;
   float growth=trimmed?1.-smoothstep(6.8,12.6,d):1.-smoothstep(fast?17.23:31.83,fast?27.98:57.03,d);
   mat2 turn=mat2(span.x,span.y,-span.y,span.x);
   float near=1.-smoothstep(4.47,10.97,d);
   vec3 leaf=position+near*arc;
   vec2 spread=turn*leaf.xz;
   float level=leaf.y;
   float tip=span.z*level;
   vec3 p=rooted;
   float gradient=dot(bank.xy,spread);
   p.y+=gradient*(1.-level*.72)+tip*growth-.038*(1.-growth);
   vec2 wind=vec2(sin(rooted.x*.496+rooted.z*.391+clock*1.489),cos(rooted.x*.39+rooted.z*.67-clock*2.121));
   float wave=.068+.148*storm;
   p.xz+=spread+level*tip*(wave*(wind+vec2(1.,.19)));
   if(d<8.5)brushAside(p,.31);
   float tile=trimmed?span.w-8.:span.w;
   vec2 coord=mix(vec2(.005,.002),vec2(.995,.998),uv);
   vec2 layer=vec2(mod(tile,4.),floor(tile*.25));
   field=vec4((layer+coord)*vec2(.25,.5),d,uv.y);
   vec3 hue=mix(vec3(.913,1.04,.936),vec3(1.213,1.076,.837),bank.z);
   hue=trimmed?mix(hue,foliage(hue,p),.423):foliage(hue,p);
   vec3 view=bend(rooted);
   float scatter=max(0.,dot(view,sun)/max(.001,length(view)));
   tint=hue*(.974+.148*level)*bank.w*(1.+.212*scatter*scatter*level*day*(1.-storm));
   project(p);
 }`,
    `
 varying vec4 field;
 varying vec3 tint;
 uniform sampler2D prairie;
 void main(){
   vec4 leaf=texture2D(prairie,field.xy);
   float level=mix(.387,.176,smoothstep(1.731,19.83,field.z));
   level+=(fast?.443:.687)*(1.-smoothstep(.043,.377,field.w))*(1.-smoothstep(3.891,7.312,field.z));
   if(leaf.a<level-.066)discard;
   float alpha=smoothstep(level-.066,level+.231,leaf.a);
   #ifdef ECONOMY
   if(leaf.a<level)discard;
   #endif
   vec3 blade=leaf.rgb/max(.143,leaf.a);
   vec3 albedo=blade*tint;
   float glare=smoothstep(.34,.96,max(albedo.g,albedo.r));
   vec3 c=mix(albedo*(1.-.291*glare),blade*1.05,smoothstep(.42,.71,blade.b));
   finish(atmos(lit(c)*min(direct(vPos),linenShade(vPos)),vPos),alpha);
 }`,
    { alphaToCoverage: true },
  )
}

export function sward() {
  const mat = pastureMaterial()
  const layers = [6, 1].map((n) => {
    const g = fan(n),
      model = mesh(g, mat, 3)
    Object.assign(model.userData, { always: true, kind: 'pasture' })
    return { g, model, count: 0, ...g.attributes }
  })
  let cells = new Map(),
    saved = ''
  return (p, fast) => {
    const height = p.y - ground(p.x, p.z)
    if (Math.abs(p.v) > 51 || height > 52 || p.y > 463 || p.wet || p.deck || p.sheltered) {
      saved = ''
      for (const { model } of layers) model.visible = false
      return
    }
    const orientation = Math.round(p.yaw * 12) / 12
    const lateral = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)
    const key = [
      Math.floor(p.x / 2),
      Math.floor(p.z / 2),
      orientation,
      Math.round(p.pitch * 5),
      Math.round(lateral * 14),
      fast,
    ].join(':')
    if (saved === key) return
    saved = key
    const limit = fast ? 31 : 60
    const tiles = Math.ceil((limit + 3) / w)
    const x = Math.floor(p.x / w),
      z = Math.floor(p.z / w)
    const dx = Math.sin(orientation),
      dz = -Math.cos(orientation)
    const bound = Math.cos(Math.min(Math.PI * 0.996, lateral + 0.209 + Math.abs(p.pitch) * 1.154))
    const next = new Map(),
      visible = []
    for (let i = x - tiles; i <= x + tiles; i++)
      for (let j = z - tiles; j <= z + tiles; j++) {
        const u = (i + 0.5) * w - p.x,
          v = (j + 0.5) * w - p.z,
          d = Math.hypot(u, v)
        if (d > limit + 5) continue
        const id = i + ':' + j
        let plants = cells.get(id)
        if (dx * u + dz * v >= d * bound - 5.61) {
          if (plants === undefined) plants = grassCell(i, j)
          if (plants.length) visible.push({ plants, d })
          if (d < 19.31) {
            const tufts = plants.tufts ?? (plants.tufts = cutCell(i, j, w))
            if (tufts.length) visible.push({ plants: tufts, d })
          }
        }
        if (plants) next.set(id, plants)
      }
    cells = next
    visible.sort((a, b) => a.d - b.d)
    for (const part of layers) part.count = 0
    outer: for (const { plants } of visible)
      for (let i = 0; i < plants.length; i++) {
        const a = plants[i],
          u = a[0] - p.x,
          v = a[2] - p.z
        if (u * u + v * v > limit * limit || dx * u + dz * v < Math.hypot(u, v) * bound - 3.65) continue
        const garden = a[6] >= 8
        if (garden && u * u + v * v > 14.75 ** 2) continue
        const part = layers[u * u + v * v < (garden ? 4.13 : 14.36) ** 2 ? 0 : 1]
        const { rooted, span, bank, count } = part
        if (count >= rooted.count) break outer
        rooted.setXYZ(count, a[0], a[1], a[2])
        span.setXYZW(count, a[3], a[4], a[5], a[6])
        bank.setXYZW(count, a[7], a[8], a[9], a[10])
        part.count++
      }
    for (const { rooted, span, bank, count, model, g } of layers) {
      for (const attr of [rooted, span, bank]) {
        attr.clearUpdateRanges()
        if (count) attr.addUpdateRange(0, count * attr.itemSize)
        attr.needsUpdate = count > 0
      }
      g.instanceCount = count
      model.visible = count > 0
    }
  }
}
