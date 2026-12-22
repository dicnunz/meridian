import { leader, splitAt, limbHeight } from './valley/leader.js'
import { ribbonTrees } from './ribbon/stock.js'
import { ribbonClearance, ribbonPaving } from './ribbon/survey.js'
import { fieldHedges, coppice, approachWood } from './valley/belt.js'
import { harbourTrees } from './cays/lots.js'
import { closeField } from './awns.js'
import { orchard as commonOrchard } from './peach/orchard.js'
import { wardTrees, safeOrchard } from './counties/boulevard.js'
import { setback } from './parkway/rightOfWay.js'
import { farBranch, farCrown, farLight, treeRange } from './overstory.js'
import { roomToBuild, charge, fullView } from './streaming.js'
import { bendStems } from './footfall.js'
import { flank } from './downtown/greenway.js'
import { perimeter } from './downtown/promenade.js'
import { parkTrees } from './commons.js'
import { belt } from './fields.js'
import { gardenTrees } from './parcels.js'
import { pasture } from './range.js'
import { saplings } from './botany.js'
import * as THREE from 'three'
import { uni } from './render.js'
import {
  crop,
  urban,
  developed,
  C,
  L,
  X,
  Z,
  hash,
  rng,
  smooth,
  wrap,
  mod,
  ground,
  woods,
  homeZ,
  roadGap,
  shift,
} from './land.js'
import { shader, mesh, geo, scene } from './render.js'
export function stream(size, range, generate, mat, order, casts = true) {
  let chunks = new Map(),
    previousX = NaN,
    previousZ = NaN,
    previousLimit = -1,
    queue = [],
    cursor = 0
  const trees = size === C / 512
  const span = Math.ceil(51000 / size) * 2 + 3
  const label = 'grid' + size.toFixed(0)
  function build(job) {
    const { i, j, id } = job
    const g = generate(i * size, j * size, size, rng((hash(trees ? mod(i, 512) : i, j, 592) * 1e8) | 0))
    const ob = g ? mesh(g, mat, order) : null
    if (ob && casts) ob.layers.enable(1)
    if (ob && g.userData.trees) ob.userData.fixedShade = 'local'
    if (ob) ob.userData.kind = label
    chunks.set(id, ob)
  }
  const step = (p, fast = false) => {
    const ix = Math.floor(p.x / size),
      iz = Math.floor(p.z / size)
    const speed = Math.abs(p.v)
    const altitude = p.y - Math.max(0, ground(p.x, p.z))
    let limit = range
    if (order === 3) limit = speed > 100 ? 0 : speed > 18 ? 1 : range
    else if (order === 1 && speed > 135) limit = 3
    if (fast) limit = Math.min(limit, order === 3 ? 1 : order === 1 ? 3 : 2)
    if (altitude > size * range || (order === 3 && speed > 220)) limit = -1
    if (ix !== previousX || iz !== previousZ || limit !== previousLimit) {
      // Re-sort only when entering a new tile. Dispose stale requests as
      // well as stale meshes so fast flight never accumulates backlogs.
      const next = new Map()
      queue.length = 0
      cursor = 0
      for (let i = ix - limit; i <= ix + limit; i++)
        for (let j = iz - limit; j <= iz + limit; j++) {
          const id = i * span + j,
            ob = chunks.get(id)
          if (ob !== undefined) next.set(id, ob)
          else {
            const a = i + 0.5 - p.x / size,
              b = j + 0.5 - p.z / size
            const near = Math.max(Math.abs(a), Math.abs(b)) - 0.5
            const required = trees ? near * size < 54 : order === 3 ? near * size < 5 : near * size < 92
            queue.push({ i, j, id, d: a * a + b * b + (required ? 0 : 500), required })
          }
        }
      for (const [id, obj] of chunks)
        if (obj && !next.has(id)) {
          scene.remove(obj)
          obj.geometry.dispose()
        }
      chunks = next
      queue.sort((a, b) => a.d - b.d)
      previousX = ix
      previousZ = iz
      previousLimit = limit
    }
    if (cursor === queue.length) return
    const immediate = fullView()
    while (cursor < queue.length) {
      const job = queue[cursor]
      if (!immediate && !job.required && !roomToBuild()) break
      const t = performance.now()
      build(job)
      cursor++
      charge(t)
    }
  }
  step.all = () => chunks
  return step
}
function spritemat() {
  return shader(
    farCrown +
      treeRange + limbHeight +
      `
 attribute vec4 detail;
 varying vec3 leaf;
 varying vec4 above;
 varying float fade,elevationView;
 #ifdef ECONOMY
 varying vec4 wood;
 #endif
 void main(){
 float size=detail.x;
 vec3 rel=bend(position+vec3(0.,.5*size,0.));
 float angle=(position.x-eye.x)/R;
 float ca=cos(angle),sa=sin(angle);
 vec3 sight=casting?-sun:rel;
 vec2 route=vec2(ca*sight.x+sa*sight.y,sight.z);
 vec2 dir=normalize(route+vec2(.00001,0.));
 elevationView=clamp((sa*sight.x-ca*sight.y)/max(.0001,length(sight)),.0,1.);
 float slope=elevationView*smoothstep(.05,.31,elevationView);
 vec3 p=position;
 vec2 aside=vec2(-dir.y,dir.x);
 float flip=sign(detail.w);
 float lift=abs(detail.w)-1.;
 formCrown(position.xz,aside,flip,length(rel));
 vec2 sweep=aside*(uv.x-.5)+dir*(uv.y-.5);
 p.xz+=(aside*(uv.x-.5)+dir*slope*(uv.y-.5))*size;
 p.y+=(.5+sqrt(max(.0,1.-slope*slope))*(uv.y-.5))*size;
 p.y+=leaderRise(uv.y,lift)*(1.-slope);
 p.x+=sin(position.z*.76+clock*1.6)*uv.y*size*.005;
 vec2 tile=vec2(mod(detail.y,4.),2.-floor(detail.y*.25));
 vec2 panel=vec2(detail.w<.0?1.-uv.x:uv.x,uv.y);
 leaf=vec3((panel+tile)/vec2(4.,3.),detail.z);
 vec2 crown=vec2(flip*sweep.x,-sweep.y)+.5;
 // The margins of the overhead texture are transparent. Sample their
 // edge even for the outer corners of a rotated card.
 above=vec4((tile+panel+vec2(0.,3.))/vec2(4.,6.),(tile+crown)/vec2(4.,6.));
 fade=changeover(position+vec3(.0,.16,.0),size);
 #ifdef ECONOMY
 float distance=length(bend(position));
 vec3 tint=vec3(.851*detail.z,.903*(detail.z*.4+.6),.922)*(.736+.214*uv.y);
 wood=vec4(foliage(tint,position),min(.96,distance*(.000378+storm*.00091+smoothstep(.8,1.,storm)*.0036)));
 #endif
 project(p);
 }`,
    `
 uniform bool coverage;
 ${farBranch}
 ${farLight}
 void main(){
 if(fade<=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;
 vec4 c=canopySample();
 if(c.a<.221)discard;
 float opacity=smoothstep(.229,.486,c.a);
 if(!coverage){
   if(c.a<.36)discard;
   opacity=1.;
 }
 vec3 col=pigment(c);
 finish(atmos(lit(col)*min(groundShadow(vPos),fromGuideway(vPos))+streetBounce(col),vPos),opacity);
 }`,
    {
      alphaToCoverage: true,
      simple: `
 ${farBranch}
 ${farLight}
 varying vec4 wood;
 void main(){
   vec4 tile=canopySample();
   if(tile.a<.36||fade<=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;
   vec3 c=tile.rgb*wood.rgb/max(.468,tile.a)+vec3(.013,.022,.021);
   if(motionFoliage&&!mirroring){
     // Retain the red/russet tint and the sunward rim of each stand.
     // Near the viewer, also use the static light cache for a shadow.
     vec3 crown=pigment(tile);
     c=mix(c,crown,.756+.244*climate.w);
     c*=movingSun(vPos);
   }
   finish(mix(lit(c),mix(vec3(.05,.078,.122),vec3(.778,.834,.889)*(1.-storm*.37),day),wood.a),1.);
 }
 `,
      mask: `${farBranch}
 void main(){
   if(canopySample().a<.349||fade<.53)discard;
   gl_FragColor=vec4(1.);
 }`,
    },
  )
}
export const treeCollisions = []
export function vegetation() {
  const observer = new THREE.Vector3()
  uni('forestObserver', observer)
  let trees = stream(
    C / 512,
    5,
    (x, z, s, rnd) => {
      let pts = [],
        uv = [],
        detail = [],
        indices = [],
        data = []
      function add(a, b, w, type, planted = false, level, frontage = false, avenue = planted) {
        let h = level ?? ground(a, b)
        const gap=roadGap(a,b)
        if (
          h < 1 ||
          Math.abs(b) > 49998 ||
          gap < (frontage ? 5.18 : 7.35)
        )
          return
        if (setback(a, b, Math.min(8.85, w * 0.374), w, h)) return
        if (planted && !frontage && (ribbonClearance(a,b,Math.min(4.7,w*0.32))||ribbonPaving(a,b,1.23))) return
        if (!planted && (pasture(a, b, 1.4) || developed(a, b, 3) || crop(a, b))) return
        let i = pts.length / 3,
          brightness = 0.72 + rnd() * 0.6
        const model = type + Math.floor(hash(wrap(a) * 16, b * 16, 4917) * 3) * 4
        const lift = leader(model, w, gap, avenue)
        const flip = (hash(wrap(a) * 4, b * 4, 17) < 0.5 ? -1 : 1) * (1+lift)
        data.push([a, h, b, w, model, brightness, flip])
        for (let j = 0; j < (lift > 0 ? 6 : 4); j++) {
          pts.push(a, h - 0.16, b)
          detail.push(w, model, brightness, flip)
        }
        uv.push(0.001, 0, 0.999, 0, 0.999, 1, 0.001, 1)
        if(lift>0){
          uv.push(.001,splitAt,.999,splitAt)
          indices.push(i,i+1,i+5,i,i+5,i+4, i+4,i+5,i+2,i+4,i+2,i+3)
        }else indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
      }
      for (let i = 0; i < 342; i++) {
        let a = x + rnd() * s,
          b = z + rnd() * s
        if (Math.hypot(a - 7, b - homeZ) < 39) continue
        let density = woods(a, b),
          l = roadGap(a,b)
        let edge = belt(a, b)
        let ok =
          rnd() <
          0.018 + 0.74 * smooth(0.51, 0.71, density) + (edge < 0.0164 ? 0.79 : edge < 0.031 ? 0.138 : 0)
        if (!ok && !(l < 18 && rnd() < 0.48)) continue
        let kind = rnd() < 0.17 ? 3 : ground(a, b) > 220 ? 2 : rnd() < 0.4 ? 1 : 0
        add(a, b, kind === 3 ? 3 + rnd() * 6 : 10 + rnd() * 19, kind)
      }
      for (let [a, b, w, t] of [
        [-21, -17, 27, 0],
        [-18, -32, 20, 1],
        [-36, -8, 19, 0],
        [-22, -27, 6, 3],
        [26, -19, 22, 1],
        [58, -95, 21, 0],
        [63, -54, 22, 0],
        [-35, -62, 24, 2],
        [-45, -57, 27, 2],
      ]) {
        b += homeZ
        if (a >= x && a < x + s && b >= z && b < z + s) add(a, b, w, t, true)
      }
      gardenTrees(x, z, s, (x, z, w, t) => {
        if (safeOrchard(x, z, w)) add(x, z, w, t, true, undefined, false, false)
      })
      // The boulevards have deliberate planting outside the road clearance.
      let j = Math.round((z + s * 0.5) / Z),
        i = Math.round((x + s * 0.5 - shift(j * Z)) / X)
      if (urban(i, j)) {
        function plant(a, b, index, n) {
          if (a < x || a >= x + s || b < z || b >= z + s) return
          add(a, b, 7.4 + 4.9 * hash(index, n, j + 12), index % 3 === 0 ? 1 : 0, true)
        }
        for (let side of [-1, 1])
          for (let k = -6; k <= 6; k++) {
            if (!k) continue
            for (let offset of [-16, 16]) {
              let b = j * Z + side * 8.47
              plant(i * X + shift(b) + 64 * k + offset, b, k, offset + side)
              b = j * Z + k * 56 + offset * 0.81
              plant(i * X + shift(b) + side * 8.81, b, k, side + offset)
            }
          }
        parkTrees(i, j, x, z, s, add)
        const first = Math.max(-6, Math.round((z - j * Z) / 56) - 1)
        for (let k = first; k <= 6 && j * Z + k * 56 < z + s + 22; k++) {
          if (!k || (Math.abs(k) === 6 && perimeter(i,j).wide)) continue
          for (let u = -5; u <= 5; u++) {
            if (!u) continue
            for (let side of [-1, 1]) {
              const seed = hash(u * 13 + side, k, (i & 63) + j * 139)
              if (seed < 0.24) continue
              let b = j * Z + k * 56 + (seed > 0.63 ? 18 : -18)
              let a = i * X + shift(b) + 64 * u + side * 19.8
              plant(a, b, u * 13 + k, side * 191)
            }
          }
        }
        flank(i, j, x, z, s, add)
      }
      wardTrees(x, z, s, add)
      commonOrchard(x, z, s, (x,z,w,t)=>add(x,z,w,t,true,undefined,false,false))
      harbourTrees(x, z, s, add)
      fieldHedges(x, z, s, add)
      coppice(x, z, s, add)
      approachWood(x, z, s, add)
      ribbonTrees(x, z, s, add)
      if (!pts.length) return null
      let g = geo({ position: [pts, 3], uv: [uv, 2], detail: [detail, 4] }, indices)
      g.userData.trees = data
      g.userData.center = [x + s * 0.5, z + s * 0.5]
      return g
    },
    spritemat(),
    1,
  )
  let near = saplings(treeCollisions)
  return (p, fast) => {
    observer.set(p.x, p.y, p.z)
    trees(p, fast)
    near(p, trees.all(), fast)
  }
}
export function meadow() {
  let material = shader(
    bendStems +
      `
 attribute float tip;
 attribute vec3 tint;
 varying vec3 vc;
 void main(){
 vec3 p=position;
 float gust=sin(p.x*.71+clock*1.81+p.z*.19)*.052+.022*cos(clock*3.+p.x*2.);
 p.x+=tip*(.054+gust);
 brushAside(p,0.);
 vc=foliage(tint*(.48+tip*.67),p);
 project(p);
 }`,
    `
 varying vec3 vc;
 void main(){finish(atmos(lit(vc)*min(direct(vPos),linenShade(vPos)),vPos),1.);}
 `,
  )
  // One scratch buffer per producer. Transfer only the occupied part
  // once per tile. Blades are independent triangles and need no index.
  const stride = 10
  const data = new Float32Array(810 * 8 * 3 * stride)
  return stream(
    12,
    3,
    (x, z, s, rnd) => {
      let j = 0,
        rx,
        ry,
        rz
      let lo = Infinity,
        hi = -Infinity
      function vertex(a, h, b, tip, col) {
        data[j++] = a
        data[j++] = h
        data[j++] = b
        data[j++] = tip
        data[j++] = col[0]
        data[j++] = col[1]
        data[j++] = col[2]
        data[j++] = rx
        data[j++] = ry
        data[j++] = rz
      }
      function blade(a, b, h, size, w, lean, color) {
        const angle = rnd() * 6.28,
          u = Math.cos(angle) * w,
          v = Math.sin(angle) * w
        vertex(a - u, h, b - v, 0, color)
        vertex(a + u, h, b + v, 0, color)
        vertex(a + lean, h + size, b + 0.08, 1, color)
      }
      for (let i = 0; i < 810; i++) {
        let a = x + rnd() * s,
          b = z + rnd() * s,
          h = ground(a, b),
          road = roadGap(a,b)
        if (h < 1.46 || h > 390 || developed(a, b) || road < 5.7 + rnd() * 0.65) continue
        const cover = smooth(0.43, 0.692, woods(a, b))
        rx = a + 0.111
        ry = h - 0.045
        rz = b + 0.101
        lo = Math.min(lo, h)
        hi = Math.max(hi, h)
        let patch = Math.sin(a * 0.66) + Math.cos(b * 0.43) + Math.sin(a * 2 + b)
        let dry = ((0.52 + patch * 0.14) * rnd() + 0.12) * (1 - 0.326 * cover)
        let size = (0.24 + patch * 0.04 + rnd() * 0.33) * smooth(5.7, 8.2, road) * (0.78 + 0.5 * dry)
        size *= smooth(1.47, 3.28, h) * (0.807 - 0.206 * cover)
        if (pasture(a, b)) size *= 0.29 + 0.23 * rnd()
        let col = [0.28 + 0.57 * dry, 0.38 + 0.39 * dry, 0.1 + 0.23 * dry]
        for (let j = 0; j < 4; j++)
          blade(
            a + rnd() * 0.22,
            b + rnd() * 0.21,
            h - 0.045,
            size * (0.58 + 0.54 * rnd()),
            (0.0061 + 0.0112 * rnd()) * (1 - 0.394 * cover),
            (rnd() - 0.5) * 0.34,
            col,
          )
        if (rnd() < 0.05 * (1 - 0.946 * cover) && road > 6.6) {
          let g = size * 1.071
          blade(a, b, h - 0.025, g, 0.006, 0, col)
          let l = rnd(),
            flower = l < 0.26 ? [1, 0.87, 0.53] : l < 0.6 ? [1, 0.56, 0.08] : [0.99, 0.94, 0.77]
          for (let j = 0; j < 3; j++)
            blade(a + rnd() * 0.04, b + 0.064, h + g - 0.019, 0.024, 0.019, 0.036, flower)
        }
      }
      if (!j) return null
      const buffer = new THREE.InterleavedBuffer(data.slice(0, j), stride)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(buffer, 3, 0))
      g.setAttribute('tip', new THREE.InterleavedBufferAttribute(buffer, 1, 3))
      g.setAttribute('tint', new THREE.InterleavedBufferAttribute(buffer, 3, 4))
      g.setAttribute('rooted', new THREE.InterleavedBufferAttribute(buffer, 3, 7))
      g.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(x + s * 0.5, (lo + hi) * 0.5, z + s * 0.5),
        Math.hypot(s * 0.708 + 0.7, (hi - lo) * 0.5 + 1),
      )
      return g
    },
    material,
    3,
    false,
  )
}
export function clouds() {
  let pts = [],
    uv = [],
    detail = [],
    indices = []
  let rnd = rng(67345)
  for (let i = 0; i < 510; i++) {
    let a = (rnd() - 0.5) * C,
      b = (rnd() - 0.5) * L,
      h = 1100 + rnd() * 2500,
      w = 1550 + rnd() * 5400,
      t = Math.floor(rnd() * 4)
    let n = pts.length / 3
    for (let j = 0; j < 4; j++) {
      pts.push(a, h, b)
      detail.push(w, t, rnd() * 0.28 + 0.7)
    }
    uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  let mat = shader(
    `
 attribute vec3 detail;
 varying vec3 cloudUv;
 void main(){
 vec3 p=position;p.x+=mod(clock,100000.)*3.;
 float w=detail.x;
 vec3 c=bend(p);
 if(dot(c,c)>(fast?24000.*24000.:49000.*49000.)){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 side=normalize(vec3(-c.z,0,c.x));
 vec3 up=normalize(cross(side,c));
 vPos=c+(uv.x-.5)*w*side+(uv.y-.5)*w*.29*up;
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=gl_Position.w+1.;
 placeDepth();
 cloudUv=vec3(uv.x,(uv.y+detail.y)*.25,detail.z);
 }`,
    `
 varying vec3 cloudUv;
 uniform sampler2D cloud;
 void main(){
 vec4 c=texture2D(cloud,cloudUv.xy);
 float d=length(vPos);
 vec3 base=mix(vec3(.45,.55,.65),vec3(1.17,1.13,1.06),smoothstep(.26,.93,c.r));
 base*=1.-.35*smoothstep(.13,.91,storm);
 vec3 color=mix(lit(base),air(normalize(vPos)),.12+.75*smoothstep(0.,35000.,d));
 float obscured=1.-smoothstep(.52,.99,storm)*smoothstep(1250.,5800.,d);
 finish(color,c.a*cloudUv.z*obscured*smoothstep(500.,1850.,d)*(1.-smoothstep(27500.,46000.,d)));
 }`,
    { transparent: true, depthWrite: false },
  )
  return mesh(geo({ position: [pts, 3], uv: [uv, 2], detail: [detail, 3] }, indices), mat, 4)
}

// Paint the individual seeds, hairs, leaves and shadows once. The stalks
// keep independent phase and flex when placed in the world.
function spikes() {
  let c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  let ctx = c.getContext('2d'),
    r = rng(82736)
  function line(x, y, a, b, stroke, w) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(a, b)
    ctx.stroke()
  }
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.translate(512 * i, 0)
    for (let j = 0; j < 19; j++) {
      let X = 83 + r() * 345,
        Y = 1015
      let x = 44 + r() * 425,
        y = 126 + r() * 297
      let light = 0.76 + 0.24 * r()
      let color = (a, b, d) => 'rgb(' + a * light + ',' + b * light + ',' + d * light + ')'
      let tan = color(194, 143, 62)
      ctx.beginPath()
      ctx.moveTo(X, Y + 9)
      ctx.quadraticCurveTo(0.4 * X + 0.6 * x, y + 220, x, y)
      ctx.lineWidth = 5
      ctx.strokeStyle = color(156, 108, 50)
      ctx.stroke()
      ctx.lineWidth = 2
      ctx.strokeStyle = color(235, 207, 116)
      ctx.stroke()
      for (let k = 0; k < 4; k++) {
        let f = 0.21 + 0.21 * k,
          u = X * (1 - f) + x * f,
          v = Y * (1 - f) + y * f
        let d = (k % 2 ? -1 : 1) * (26 + r() * 59)
        let len = 68 + r() * 116
        ctx.beginPath()
        ctx.moveTo(u, v)
        ctx.quadraticCurveTo(u + d * 0.54, v - len, u + d, v - len * 0.69)
        ctx.quadraticCurveTo(u + d * 0.53, v - len * 0.87, u, v + 9)
        const folding = ctx.createLinearGradient(u, v, u + d, v - len * 0.69)
        folding.addColorStop(0, color(105, 79, 35))
        folding.addColorStop(0.41, color(153 + r() * 50, 119 + r() * 36, 57))
        folding.addColorStop(1, color(232, 191, 99))
        ctx.fillStyle = folding
        ctx.fill()
      }
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((r() - 0.5) * 0.55)
      line(0, 4, 0, -78, tan, 3)
      // A curved seam, a darker glume and a silvery awn on each side.
      // Use the same light-to-shadow ratio as the near geometry.
      for (let k = 0; k < 15; k++) {
        const side = k % 2 ? -1 : 1,
          u = side * (2.1 + r() * 1.219),
          v = -5.1 * k,
          scale = 0.698 + 0.248 * Math.sin(k * 0.22) + 0.147 * r(),
          lean = side * (0.239 + 0.354 * r())
        ctx.save()
        ctx.translate(u, v)
        ctx.rotate(lean)
        ctx.scale(scale, scale)
        line(0, -8, side * (r() * 7 - 6), -33 - r() * 29, color(229, 190, 104), 1.12)
        ctx.beginPath()
        ctx.moveTo(0.7 * side, 9)
        ctx.bezierCurveTo(4.15, 7, 5.4, -2, 0, -12)
        ctx.bezierCurveTo(-4.1, -5, -5.2, 3, 0.7 * side, 9)
        const fold = ctx.createLinearGradient(-4, 3, 4, -1)
        fold.addColorStop(0, color(102, 70, 31))
        fold.addColorStop(0.277, color(175, 121, 47))
        fold.addColorStop(0.639, color(229 + r() * 26, 183 + r() * 23, 104))
        fold.addColorStop(1, color(145, 89, 33))
        ctx.fillStyle = fold
        ctx.fill()
        line(-1, 4, 0.1, -10, color(254, 224, 150), 0.626)
        ctx.restore()
      }
      ctx.restore()
    }
    ctx.restore()
  }
  let tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 2
  uni('wheat', tex)
}
export function harvest() {
  spikes()
  let mat = shader(
    bendStems +
      `
 attribute vec2 kernel;
 uniform float fieldGlass;
 varying vec3 spike;
 void main(){
 vec3 p=position;
 float phase=clock*1.68+p.x*.46+p.z*.2;
 p.x+=uv.y*uv.y*(.088+.064*sin(phase)+.046*cos(p.z*.81-clock*2.));
 p.z+=uv.y*.04*cos(phase);
 if(fieldGlass>0.) {
   float range=length(rooted.xz-eye.xz);
   float mass=fieldGlass*(1.-smoothstep(1.9,3.13,range));
   p.y-=mass*(p.y-rooted.y)*(.444+.288*(1.-smoothstep(.317,.943,range)));
 }
 brushAside(p,1.);
 spike=vec3((uv.x+kernel.x)*.25,uv.y,kernel.y);
 project(p);
 }`,
    `
 varying vec3 spike;
 uniform sampler2D wheat;
 void main(){
 vec4 tex=texture2D(wheat,spike.xy);
 if(tex.a<.33)discard;
 vec3 c=tex.rgb/max(.63,tex.a)*spike.z*mix(.38,1.14,smoothstep(.0,1.,spike.y));
 finish(atmos(lit(c)*min(direct(vPos),linenShade(vPos)),vPos),1.);
 }`,
    {
      mask: `varying vec3 spike;
 uniform sampler2D wheat;
 void main(){
   if(texture2D(wheat,spike.xy).a<.33)discard;
   gl_FragColor=vec4(1.);
 }`,
    },
  )
  const patch = stream(
    16,
    4,
    (x, z, s, rnd) => {
      let pts = [],
        uv = [],
        color = [],
        rooted = [],
        idx = []
      for (let u = 0; u < 34; u++)
        for (let v = 0; v < 31; v++) {
          let a = x + ((u + rnd() * 0.43) * s) / 34,
            b = z + ((v + rnd() * 0.77) * s) / 31,
            h = ground(a, b)
          if (h < 3 || h > 238 || !crop(a, b) || developed(a, b)) continue
          let H = 1.18 + 0.28 * rnd() + 0.08 * Math.cos(a * 3.1 + b * 1.28),
            yellow = 0.86 + 0.23 * rnd()
          let angle = rnd() * Math.PI,
            dx = Math.sin(angle) * 0.445,
            dz = Math.cos(angle) * 0.445
          let i = pts.length / 3,
            k = Math.floor(rnd() * 4)
          pts.push(
            a - dx,
            h - 0.11,
            b - dz,
            a + dx,
            h - 0.11,
            b + dz,
            a + dx,
            h + H,
            b + dz,
            a - dx,
            h + H,
            b - dz,
          )
          uv.push(0.001, 0.002, 0.999, 0.002, 0.999, 0.998, 0.001, 0.998)
          for (let j = 0; j < 4; j++) {
            color.push(k, yellow)
            rooted.push(a, h - 0.11, b)
          }
          idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
        }
      if (!pts.length) return null
      const clump = geo({ position: [pts, 3], uv: [uv, 2], kernel: [color, 2], rooted: [rooted, 3] }, idx)
      clump.userData.parcel = [x + 8, z + 8]
      return clump
    },
    mat,
    3,
    false,
  )
  const fore = closeField(patch)
  return (p, fast) => {
    patch(p, fast)
    fore(p, fast, p.y - ground(p.x, p.z))
  }
}
