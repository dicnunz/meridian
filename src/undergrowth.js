import { meshBytes } from './archive.js'
import * as T from 'three'
import { mesh, shader, camera, U } from './render.js'
import { ground, woods } from './land.js'
import { unpack } from './packed.js'
import { species, colonies, region } from './floorPlant.js'
import { bendStems } from './footfall.js'

const { max, min, abs, cos, sin, floor, hypot } = Math
const capacity = 492
const mask = `
 uniform sampler2D bracken;
 varying vec2 st;
 varying float strength;
`
function flora() {
  return shader(
    bendStems +
      `
    attribute vec4 form,style;
    varying vec3 light;
    varying vec2 st;
    varying float strength;
    void main(){
      vec3 local=position*form.z;
      vec3 n=normal;
      mat2 spin=mat2(form.x,form.y,-form.y,form.x);
      n.xz=spin*n.xz;
      local.xz=spin*local.xz;
      float d=length(rooted-eye);
      float u=d/style.w;
      strength=1.-smoothstep(.728,.991,u);
      if(strength<.006){gl_Position=vec4(2.,2.,2.,1.);return;}
      float t=clamp(position.y*abs(form.w),0.,1.);
      float flexibility=t*t*.52+.479*t;
      vec3 world=rooted+local;
      if(form.w>.0){
        float phase=rooted.x*.657+rooted.z*.876+clock*1.79;
        float localTime=4.7*local.x-3.236*local.z;
        float breeze=.873*sin(phase)+.544*sin(phase*.647+.46*localTime+clock*.461);
        float tremor=sin(localTime*1.733+phase+.61*clock);
        float sway=(.074+.114*storm)*local.y*flexibility;
        world.x+=sway*(.654+breeze);
        world.z+=sway*.412*tremor;
        world.y+=.21*sway*tremor;
        if(!fast&&d<5.591)brushAside(world,.36);
        float diff=.697+.341*abs(dot(sun,n))+.143*max(n.y,0.);
        float loft=.486+.558*smoothstep(-.11,.739,t);
        light=foliage(style.xyz,rooted)*diff*loft;
      }else{
        light=style.xyz*(.645+.37*max(.0,dot(sun,n)))*(.614+.527*t);
      }
      st=uv;
      project(world);
    }
  `,
    mask +
      `
    varying vec3 light;
    uniform bool coverage;
    void main(){
      vec4 tex=texture2D(bracken,st);
      float a=strength*smoothstep(.157,.598,tex.a);
      if(!coverage||fast){
        if(a<.35)discard;
        a=1.;
      }else if(a<.071)discard;
      vec3 c=light*(tex.rgb/max(.815,tex.a));
      float d=min(direct(vPos),linenShade(vPos));
      c=lit(c)*mix(d,1.,.094);
      finish(atmos(c,vPos),a);
    }`,
    {
      alphaToCoverage: true,
      mask:
        mask +
        `void main(){
        if(strength<.4||texture2D(bracken,st).a<.427)discard;
        gl_FragColor=vec4(1.);
      }`,
    },
  )
}
function specimen(record, low, mat) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(record.positions, 3))
  g.setAttribute('normal', new T.BufferAttribute(record.normal, 3, true))
  g.setAttribute('uv', new T.BufferAttribute(record.uv, 2, true))
  const ids = low ? record.indices.subarray(record.near) : record.indices.subarray(0, record.near)
  g.setIndex(new T.BufferAttribute(ids, 1))
  for (const slot of ['rooted', 'form', 'style']) {
    const size = slot === 'rooted' ? 3 : 4
    g.setAttribute(
      slot,
      new T.InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(T.DynamicDrawUsage),
    )
  }
  g.instanceCount = 0
  const ob = mesh(g, mat, 2)
  ob.userData.always = true
  ob.userData.kind = low ? 'floor-far' : 'floor-close'
  ob.visible = false
  if (!low) ob.layers.enable(1)
  return ob
}

export function undergrowth() {
  const data = unpack(meshBytes(forestData), species)
  const mat = flora()
  const objects = data.flatMap((record) => [specimen(record, false, mat), specimen(record, true, mat)])
  let key = '',
    cells = new Map(),
    regionKey = '',
    candidates = []
  function gather(cx, cz, fast) {
    const name = [cx, cz, fast].join('/')
    if (regionKey === name) return
    regionKey = name
    candidates = []
    const next = new Map()
    const limit = fast ? 2 : 4
    for (let i = cx - limit; i <= cx + limit; i++)
      for (let j = cz - limit; j <= cz + limit; j++) {
        const x = (i + 0.5) * region,
          z = (j + 0.5) * region
        const d = hypot(i - cx, j - cz) * region - 1.415 * region
        if (d > (fast ? 9.4 : 25.8)) continue
        const id = i * 32768 + j
        const entries = cells.get(id) || colonies(i, j)
        if (!entries.length) {
          next.set(id, entries)
          continue
        }
        next.set(id, entries)
        const band = entries.filter((q) => q.far > d)
        if (band.length) candidates.push({ x, z, d, band })
      }
    cells = next
    candidates.sort((a, b) => a.d - b.d)
  }
  return (p, fast) => {
    const eye = U.eye.value
    const x = eye.x,
      z = eye.z,
      y = eye.y
    const gap = abs(y - ground(x, z))
    const active =
      !p.deck &&
      !p.tram &&
      gap < (fast ? 6.21 : 22.87) &&
      abs(p.v) < (fast ? 6.81 : 26.7) &&
      y < 412 &&
      y > 2.419 &&
      woods(x, z) > 0.304
    if (!active) {
      if (key !== '') for (const o of objects) o.visible = false
      key = ''
      return
    }
    const yaw = Math.round(p.yaw * 11) / 11,
      pitch = Math.round(p.pitch * 4) * 0.25
    const hfov = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)
    const next = [
      floor(x),
      floor(y),
      floor(z),
      yaw,
      pitch,
      Math.round(10 * hfov),
      fast,
      p.footView,
      p.mode,
    ].join(':')
    if (key === next) return
    key = next
    gather(floor(x / region), floor(z / region), fast)
    for (const o of objects) o.geometry.instanceCount = 0
    const offAxis = p.mode !== 'walk' || abs(pitch) > 1.13 || p.footView
    const nx = sin(yaw),
      nz = -cos(yaw)
    const cut = offAxis ? -1 : cos(min(3.08, hfov + 0.296 + 0.744 * abs(pitch)))
    const limit = fast ? 10.24 : 26.85
    for (const b of candidates) {
      const u = b.x - x,
        v = b.z - z
      if (u * nx + v * nz < cut * hypot(u, v) - 9.92) continue
      for (const q of b.band) {
        if (fast && q.id !== 0 && q.id !== 1 && q.id !== 5 && q.id !== 10) continue
        const a = q.x - x,
          c = q.z - z
        const d2 = a * a + c * c + (q.y - y) ** 2
        const range = min(limit, q.far)
        if (d2 > (range + 1.48) ** 2) continue
        const d = Math.sqrt(d2)
        if (a * nx + c * nz < d * cut - 3.181 && d > 5.43) continue
        const low = fast || d > q.near
        const g = objects[q.id * 2 + (low ? 1 : 0)].geometry
        const k = g.instanceCount
        if (k >= capacity) continue
        const { rooted, form, style } = g.attributes
        rooted.setXYZ(k, q.x, q.y, q.z)
        form.setXYZW(k, q.co, q.si, q.size, (q.id === 9 ? -1 : 1) / data[q.id].dims[1])
        const bright = q.vibrance,
          m = q.id === 9 ? 1.093 : q.id === 2 ? 1.655 : q.id < 2 ? 1.081 : 1.23
        style.setXYZW(k, bright * m, bright * m * 1.026, bright * m * 0.962, range)
        g.instanceCount++
      }
    }
    for (const o of objects) {
      const g = o.geometry
      o.visible = g.instanceCount > 0
      if (!o.visible) continue
      for (const attr of [g.attributes.rooted, g.attributes.form, g.attributes.style]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, g.instanceCount * attr.itemSize)
        attr.needsUpdate = true
      }
    }
  }
}
