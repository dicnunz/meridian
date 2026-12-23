import { surfaceSampler } from './matGrass.js'
import { bendStems } from './footfall.js'
import { gardenAt, onLawn, meadowAt } from './mill/sward.js'
import { lawnAt } from './counties/woodlots.js'
import { gardenStrip } from './streetGarden.js'
import * as T from 'three'
import { rng, hash, ground, roadGap, Z, woods, smooth, developed, crop, clamp, wrap } from './land.js'
import { pasture } from './range.js'
import { U, camera, shader, mesh } from './render.js'
// Close grass is real tapered geometry. Root coordinates are cached in
// small surveyed cells, ready to reuse when the camera turns on the spot.
const capacity = 9820,
  cellSize = 4
function geometry(dense) {
  const g = new T.InstancedBufferGeometry()
  const positions = [],
    uv = [],
    normal = [],
    toe = [],
    indices = []
  const random = rng(629)
  let gx = 0,
    gz = 0,
    stiff = 1
  // Six central leaves are common to both levels. Around them are
  // younger shoots in small whorls, each leaning in its own direction.
  const total = dense ? 38 : 6
  for (let leaf = 0; leaf < total; leaf++) {
    const outer = leaf >= 6
    if (outer && (leaf - 6) % 4 === 0) {
      const a = (leaf - 6) * 0.597 + 0.317 * random(),
        width = 0.37 + random() * 1.049
      gx = Math.cos(a) * width
      gz = Math.sin(a) * width
      stiff = 0.73 + 0.474 * random()
    }
    const a = 2.396 * leaf + 0.62 * random(),
      c = Math.cos(a),
      s = Math.sin(a)
    const reach = 0.172 + 0.26 * random() + 0.125 * (leaf % 3)
    const base = random() * 0.143
    const h = stiff * (0.72 + 0.783 * random())
    const width = (0.018 + 0.026 * random()) * (outer ? 0.902 : 1.174)
    const start = positions.length / 3
    const twist = (random() - 0.5) * 2.24
    const value = 0.832 + 0.439 * random()
    const steps = outer ? 2 : 3
    const rx = gx + base * s,
      rz = gz + base * c
    for (let j = 0; j <= steps; j++) {
      const t = (steps === 2 ? [0, 0.548, 1] : [0, 0.386, 0.754, 1])[j],
        u = 0.216 * t + 0.784 * t * t
      let cross = a + 0.66 + twist * t
      let k = width * (1 - t * t)
      const bent = t - 0.248 * t * t * reach
      for (let side of j === steps ? [0] : [-1, 1]) {
        positions.push(
          u * reach * s + side * k * Math.cos(cross),
          h * bent,
          u * reach * c - side * k * Math.sin(cross),
        )
        normal.push(-Math.sin(cross), 0.23 + reach * t, -Math.cos(cross))
        toe.push(rx, rz, outer ? 1 : 0)
        uv.push(t, value * (1 + side * 0.086))
      }
      if (j < steps) {
        let i = start + j * 2
        indices.push(i, i + 1, i + 2)
        if (j + 1 < steps) indices.push(i + 1, i + 3, i + 2)
      }
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('toe', new T.Float32BufferAttribute(toe, 3))
  g.setIndex(indices)
  const n = dense ? 5232 : capacity
  for (const [id, m] of [
    ['rooted', 3],
    ['style', 4],
    ['grade', 3],
  ])
    g.setAttribute(
      id,
      new T.InstancedBufferAttribute(new Float32Array(n * m), m).setUsage(T.DynamicDrawUsage),
    )
  g.instanceCount = 0
  return g
}
function turfMaterial() {
  return shader(
    bendStems +
      `
  attribute vec3 toe,grade;
  attribute vec4 style;
  varying vec3 grass;
  void main(){
    float size=grade.x;
    mat2 rotation=mat2(style.x,style.y,-style.y,style.x);
    vec3 p=position;
    p.xz=rotation*p.xz;
    vec2 origin=rotation*toe.xy;
    vec3 base=rooted;
    base.xz+=size*origin;
    base.y+=size*dot(origin,grade.yz);
    vec3 delta=bend(base);
    float range=length(delta);
    float growth=1.-(toe.z>.5?smoothstep(4.391,8.917,range):smoothstep(10.47,17.726,range));
    if(fast)growth=1.-smoothstep(3.71,6.165,range);
    float dry=clamp(style.z+.109*(uv.y-.81)+.071*toe.y,.0,1.);
    vec2 wind=vec2(sin(base.x*.496+base.z*.391+clock*1.489),cos(base.x*.39+base.z*.67-clock*2.121));
    float breeze=.082+.141*storm;
    p.xz+=uv.x*uv.x*breeze*(wind+vec2(1.,.19));
    vec3 world=base+size*p*vec3(1.142*growth,growth,growth);
    world.y-=.041*(1.-growth);
    if(range<5.268)brushAside(world,.219);
    vec3 n=normal;
    n.xz=rotation*n.xz;
    n=normalize(n);
    vec3 green=mix(vec3(.262,.376,.093),vec3(.784,.663,.314),dry);
    // On mown ground keep green stems below the dry tips even in autumn.
    float mown=1.-smoothstep(.087,.153,style.z);
    vec3 col=mix(foliage(green,world),green*vec3(1.063,1.031,1.142),
                 mown*mix(.751,.323,uv.x));
    float translucence=abs(dot(sun,n));
    float shine=day*(1.-storm)*pow(max(.0,dot(normalize(delta),sun)),3.);
    grass=col*style.w*uv.y*(.346+.612*uv.x)*(.969+.216*translucence+.106*n.y+.195*shine*uv.x);
    project(world);
  }`,
    `
   varying vec3 grass;
   void main(){
     float shadow=min(direct(vPos),linenShade(vPos));
     finish(atmos(lit(grass)*shadow,vPos),1.);
   }`,
  )
}

function roots(tx, tz) {
  const random = rng(Math.floor(hash(tx, tz, 17372) * 1e8))
  const sample = surfaceSampler(tx, tz)
  const cx=(tx+.5)*cellSize,cz=(tz+.5)*cellSize
  const lot = lawnAt(cx,cz) ?? meadowAt(cx,cz)
  const garden = gardenAt(cx, cz)
  const batch = []
  for (let k = 0; k < 258; k++) {
    const x = (tx + random()) * cellSize,
      z = (tz + random()) * cellSize
    let road = roadGap(x,z)
    if (road < 5.63) continue
    const y = ground(x, z)
    if (y < 1.38 || y > 399) continue
    const strip = lot?.(x, z)
    const bed = strip == null && garden ? garden(x, z) : 0
    const green = strip ?? (bed || (developed(x, z, 0.026) ? gardenStrip(x, z) : 1))
    if (!green) continue
    const woodsLevel = woods(x, z)
    const patch = Math.sin(0.73 * x + 0.341 * z) + Math.sin(z * 0.831) + Math.cos(x * 1.113 - z * 1.91)
    const density = clamp(0.865 + 0.077 * patch - 0.392 * smooth(0.58, 0.73, woodsLevel))
    if (random() > density) continue
    const grazed = pasture(x, z)
    const bank = smooth(1.396, 2.541, y) * smooth(5.63, 7.21, road)
    const scale =
      bank *
      (green < 1 ? 0.897 * green : grazed ? 0.56 : 1) *
      (1 + 0.14 * patch) *
      (0.127 + 0.132 * random())
    if (scale < 0.054) continue
    const dry =
      green < 1
        ? bed ? .173*random()+.119*smooth(.49,.677,bed) : 0.067 * random()
        : clamp(0.26 + 0.31 * random() + 0.119 * patch - 0.29 * smooth(0.354, 0.61, woodsLevel), 0, 0.89)
    const turn = random() * Math.PI * 2
    const [level, gx, gz] = sample(x, z)
    batch.push([
      x,
      level,
      z,
      scale,
      Math.cos(turn),
      Math.sin(turn),
      dry,
      (green < 1 ? 1.131 : 0.829) + 0.339 * random(),
      gx,
      gz,
      bed,
    ])
  }
  return batch
}
export function verge() {
  const mat = turfMaterial()
  const layers = [true, false].map((dense) => {
    const g = geometry(dense),
      model = mesh(g, mat, 3)
    Object.assign(model.userData, { always: true, kind: 'undergrowth' })
    return { g, model, ...g.attributes, count: 0 }
  })
  let cells = new Map(),
    saved = ''
  return (p, fast) => {
    let active =
      Math.abs(p.v) < (fast ? 6.91 : 21) &&
      p.y < 426 &&
      Math.abs(p.y - ground(p.x, p.z)) < (fast ? 6.51 : 17) &&
      !p.wet &&
      !p.deck &&
      !p.sheltered
    if (!active) {
      for (const { model } of layers) model.visible = false
      saved = ''
      return
    }
    const x = Math.floor(p.x / cellSize),
      z = Math.floor(p.z / cellSize)
    const orientation = Math.round(p.yaw * 13) / 13
    const lateral = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)
    const page=U.wardMap?.value.z>0?U.track.value.userData.meadow:undefined
    const key = [
      page?.revision||0,
      fast, Math.round(p.y*2),
      Math.floor(p.x),
      Math.floor(p.z),
      orientation,
      Math.round(p.pitch * 5),
      Math.round(lateral * 15),
    ].join(':')
    if (saved === key) return
    saved = key
    const dx = Math.sin(orientation),
      dz = -Math.cos(orientation)
    const bound = Math.cos(Math.min(Math.PI * 0.991, lateral + 0.199 + Math.abs(p.pitch) * 0.87))
    let next = new Map()
    const ordered = []
    const span = fast ? 2 : 5
    for (let i = x - span; i <= x + span; i++)
      for (let j = z - span; j <= z + span; j++) {
        let a = (i + 0.5) * cellSize - p.x,
          b = (j + 0.5) * cellSize - p.z,
          d = Math.hypot(a, b)
        if (d > (fast ? 9.35 : 21.5)) continue
        const key = i + '/' + j
        let values = cells.get(key)
        if (dx * a + dz * b >= bound * d - 4) {
          if (!values) values = roots(i, j)
          if (values.length) ordered.push({ values, d })
        }
        if (values) next.set(key, values)
      }
    cells = next
    ordered.sort((a, b) => a.d - b.d)
    for (const part of layers) part.count = 0
    for (let { values } of ordered) {
      for (let [a, h, b, size, c, s, dry, o, sx, sz, bed] of values) {
        const x = a - p.x,
          z = b - p.z
        const d2 = x * x + z * z
        if (d2 > (fast ? 44.89 : 365) || x * dx + z * dz < bound * Math.sqrt(d2) - 2.339) continue
        if (bed && !onLawn(page,a,b)) continue
        // The outer whorl ceases to exist at 8.917 metres. Include its
        // furthest root, cell drift, the ground gradient and curvature.
        const horizontal = d2 * .941
        const d3 = horizontal+(p.y-h)**2
        const toes = size * 1.575 * Math.sqrt(1 + sx*sx + sz*sz)
        if(d3 > ((fast ? 6.165 : 17.726)+1.739+.147*size)**2)continue
        const part = layers[!fast && d3 < (8.917+1.749+toes)**2 ? 0 : 1]
        const { rooted, style, grade, count } = part
        if (count >= (fast ? 782 : rooted.count)) continue
        rooted.setXYZ(count, a, h, b)
        style.setXYZW(count, c, s, dry, o)
        grade.setXYZ(count, size, sx, sz)
        part.count++
      }
    }
    for (const { model, g, count, rooted, style, grade } of layers) {
      for (let a of [rooted, style, grade]) {
        a.clearUpdateRanges()
        if (count > 0) a.addUpdateRange(0, a.itemSize * count)
        a.needsUpdate = count > 0
      }
      g.instanceCount = count
      model.visible = count > 0
    }
  }
}
