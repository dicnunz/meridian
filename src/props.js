import { surfWear } from './valley/scree.js'
import { picnicProps } from './borough/gardens/arrangement.js'
import { houseGardens } from './planting.js'
import { meshBytes } from './archive.js'
import { packBasket } from './basket.js'
import { marketLamps, includesMarket, marketModels } from './market.js'
import { groceries } from './produce.js'
import { windowDisplays } from './cityRooms.js'
import { indoorLight } from './sittingRoom.js'
import { blossoms } from './nectar.js'
import { civicPlants } from './avenue.js'
import { riverside } from './trail.js'
import { cafes } from './roastery.js'
import { park } from './ballpark.js'
import { scatter } from './scatter.js'
import * as T from 'three'
import { U, shader, mesh, camera } from './render.js'
import { ground, homeZ, rng, wrap, hash, shift, lane, crop, developed } from './land.js'
import { homeLight } from './farm.js'

import { propNames, unpack } from './packed.js'
export { propNames } from './packed.js'
let records, bushels
export function harvestRecords() {
  return (bushels ??= unpack(meshBytes(marketData), marketModels))
}
export function library() {
  if (!records) records = unpack(meshBytes(propData))
  return records
}
const cutout = `
 varying vec2 st;
 uniform sampler2D things;
 vec4 mask(){
   vec4 tex=texture2D(things,st);
   if(tex.a<.39)discard;
   return tex;
 }`
function material(isMarket = false) {
  const mask = isMarket ? cutout.replaceAll('things', 'bushels') : cutout
  return shader(
    `
    attribute vec4 place,adjust,setDown;
    varying vec4 tides;
    varying vec2 st;
    varying vec3 lighting,stoneNormal;
    varying float porch;
    void main(){
      mat2 rot=mat2(adjust.x,-adjust.y,adjust.y,adjust.x);
      vec3 p=position*place.w;
      p.xz=rot*p.xz;
      vec3 n=normal;
      n.xz=rot*n.xz;
      if(setDown.z>.0){
        // A shear preserves the screened contact points. Use its inverse
        // transpose so glancing highlights face the reshaped stone.
        p.y=p.y*setDown.z+dot(setDown.xy,p.xz);
        n.y/=setDown.z;
        n.xz-=setDown.xy*n.y;
        n=normalize(n);
      }
      float h=position.y*adjust.w;
      tides=vec4(place.y+p.y,h,setDown.w,setDown.w>.0?hash(place.xz+5.91):.0);
      float nl=dot(n,sun);
      float backlight=.0;
      if(adjust.z>27.5&&adjust.z<31.5){
        float phase=1.76*clock+.278*place.x+.423*place.z;
        float sway=sin(phase)+.61*cos(3.38*phase+p.z*4.);
        p.x+=sway*.163*p.y*h;
        p.z+=cos(phase*.82)*.059*p.y*h;
        backlight=.16*abs(nl);
      }
      float shade=.683+.392*max(.0,nl)+.084*n.y+backlight;
      shade*=.69+.31*smoothstep(.0,.28,h);
      lighting=vec3(shade);
      porch=fract(adjust.z)*2.;
      stoneNormal=adjust.z==24.||setDown.z>.0?n:vec3(.0);
      if(adjust.z>=24.&&adjust.z<32.)lighting*=mix(vec3(.94,.923,.85),vec3(1.02,1.05,1.),hash(place.xz));
      st=uv;
      project(p+place.xyz);
    }`,
    mask +
      homeLight +
      indoorLight +
      marketLamps +
      surfWear +
      `
    varying vec3 lighting,stoneNormal;
    varying float porch;
    uniform sampler2D soil,roughed;
    vec3 rockPlane(vec2 q){
      vec2 tile=vec2(2.,1.);
      vec2 stonemap=(tile+.025+.95*fract(q))*.25;
      vec2 dx=dFdx(q)*.2375,dy=dFdy(q)*.2375;
      vec3 grit=textureGrad(soil,stonemap,dx,dy).rgb;
      vec3 bump=textureGrad(roughed,stonemap,dx,dy).rgb*2.-1.;
      return grit*(1.036+.284*dot(bump.xy,sun.xz));
    }
    void main(){
      vec4 tex=mask();
      if(dot(stoneNormal,stoneNormal)>.001&&tides.z<1.5){
        vec3 n=pow(abs(stoneNormal),vec3(4.37));
        n/=max(.0001,n.x+n.y+n.z);
        vec3 w=(mod(eye,2.934)+vPos)/2.934;
        vec3 rock=rockPlane(w.zy)*n.x+rockPlane(w.xz)*n.y+rockPlane(w.xy)*n.z;
        vec3 worn=rock*mix(vec3(1.19,1.164,1.173),vec3(.89,1.16,.742),max(.0,stoneNormal.y)*.518);
        tex.rgb=tides.z<.51?worn:mix(worn,tex.rgb*(.891+.316*worn),.539);
      }
      float specular=.0;
      if(tides.z>.5)specular=bankWear(tex.rgb,normalize(stoneNormal));
      vec3 c=tex.rgb*lighting+specular*vec3(.877,.958,1.);
      ${isMarket ? 'c+=.032*sqrt(max(c,vec3(0.)))+.084*vec3(1.,.97,.89)*smoothstep(.0,.216,dot(c,vec3(.49,.5,.21)));' : ''}
      vec3 glow=c*vec3(.96,.729,.452)*porch*(1.-smoothstep(.0,.816,day));
      float shade=direct(vPos);
      vec3 place=vPos+eye;
      vec3 cafe=place-(place.x<0.?vec3(-22052.495,24.114,29670.9):vec3(38278.838,27.959,4670.9));
      if(abs(cafe.x)<9.45&&abs(cafe.z)<5.49&&abs(cafe.y)<5.26){
        glow+=c*vec3(1.,.758,.539)*(.286+.619*(1.-day));
        shade=mix(.83,shade,.47);
      }
      if(abs(place.z-home+55.)<64.&&abs(place.x-29.)<39.)homestead(place,c,glow,shade,0.);
      interiorLight(place,c,0.,shade,glow);
      finish(atmos(lit(c)*shade+glow+streetBounce(c)+stallLight(place,c),vPos),1.);
    }`,
    { mask: mask + `void main(){mask();gl_FragColor=vec4(1.);}` },
  )
}
function batch(record, near, mat) {
  const { positions, normal, uv, indices } = record
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
  g.setIndex(
    new T.BufferAttribute(near ? indices.subarray(0, record.near) : indices.subarray(record.near), 1),
  )
  for (let tag of ['place', 'adjust', 'setDown'])
    g.setAttribute(
      tag,
      new T.InstancedBufferAttribute(new Float32Array(4 * 176), 4).setUsage(T.DynamicDrawUsage),
    )
  g.instanceCount = 0
  const model = mesh(g, mat, 1)
  Object.assign(model.userData, { always: true, kind: 'objects', fixedShade: true })
  model.layers.enable(1)
  return model
}

function farm(set) {
  for (let [u, v] of [
    [32, -37],
    [-84, -150],
  ]) {
    const o = ground(u, homeZ + v) + 0.45
    function room(name, x, y, z, a = 0, s = 1) {
      set(name, u + x, o + y, homeZ + v + z, a, s)
    }
    room('boots', -1.252, 0.016, 4.901, 0.334)
    room('watering', 2.902, 0.016, 5.94, -0.659, 1.389)
    room('hose', 5.651, 0.82, 1.257, Math.PI * 0.5)
    room('hat', -3.59, 0.479, 5.394, 0.3)
    room('succulent', 4.928, 0.071, 0.386, 0.7, 2.52)
    room('succulent', 1.241, 0.062, -3.718, -0.668, 3.1)
    room('vase', -4.827, 0.064, 3.364, 0, 1.55)
    for (let t of [-1, 1]) room('succulent', t * 1.99, 0.012, 5.543, 0.226 * t, 2.64)
    room('clock', -4.262, 1.47, -0.501, Math.PI / 2, 1.12)
    room('gloves', 3.721, 0.456, 5.529, 0.634, 0.89)
    room('basket', -2.318, 0.901, 0.15, 0.269, 1.12)
    room('apple', -2.419, 0.947, 0.201, -0.546)
    room('apple', -2.358, 0.947, 0.091, 0.514)
    room('bananas', -2.243, 0.947, 0.176, -0.132, 0.827)
    room('enamel', -0.962, 1.017, -4.006, -0.21, 1.03)
    room('jug', -2.307, 0.99, -3.968, 0.844, 1.077)
    room('stool', 3.197, 0.064, -3.659, 0.388)
    room('lantern', 3.197, 0.504, -3.659, 0.404, 0.804)
    room('succulent', 3.13, 0.511, 0.062, 0.486, 0.72)
    room('succulent', 3.36, 0.952, -4.34, -0.299, 0.91)
    room('succulent', -0.234, 0.061, -3.632, 0.516, 2.351)
    room('bag', 6.184, -0.485, -0.716, 0.634)
    room('barrel', 6.39, -0.47, -1.965, 0.254)
    room('crate', -5.284, -0.451, 5.024, 0.236)
    room('watering', -5.212, -0.098, 5.123, 1.062)
  }
  const base = ground(40, homeZ - 76) + 0.58
  function tools(k, x, y, z, a = 0, s = 1) {
    set(k, x + 40, y + base, homeZ - 76 + z, a, s)
  }
  tools('toolbox', 2.27, 1.149, -8.741, -0.459, 1.37)
  tools('chest', 5.126, 1.149, -9.313, -0.071, 1.309)
  tools('can', 6.237, 1.149, -9.613, -0.6)
  tools('bag', 6.396, 0.011, -8.012, 0.891)
  tools('generator', -5.962, 0.012, 6.36, 0.728, 1.45)
  tools('can', -5.056, 0.001, 6.779, 0.572)
  tools('can', -5.347, 0.001, 7.056, 0.197)
  tools('cart', -5.472, 0.002, 4.42, 0.91)
  tools('stool', 2.675, 0.001, -7.436, 0.336)
  tools('jug', 2.836, 1.151, -9.629, 0.913, 1.27)
  tools('lantern', 3.801, 1.151, -8.809, 0.655)
  tools('gloves', 3.271, 1.151, -8.717, 0.33)
  tools('barrel', -3.913, 0.001, -4.533, -0.261)
  tools('wine', -5.215, 0, -5.425, 0.26)
  tools('barrel', -5.261, 0.001, -4.22, 0.281)
  tools('wine', -4.161, 0.001, -3.55, 0.097, 1.13)
  tools('bag', -2.999, 0.001, -4.424, 0.119)
  tools('bag', -2.499, 0.006, -4.041, -0.217)
  tools('jug', -3.827, 0.914, -4.552, 0.641)
  for (let [x, y, z, a] of [
    [3.841, 0, 7.438, -0.12],
    [4.973, 0, 7.38, -0.143],
    [4.671, 0.35, 7.401, 0.112],
    [3.581, 0.02, 8.019, 0.135],
    [-4.09, 0, 8.517, 0.496],
    [-5.147, 0, 8.819, 0.591],
    [-4.197, 0.351, 8.56, 0.128],
    [2.294, 3.881, -8.911, 0.21],
    [3.362, 3.882, -8.867, -0.136],
    [2.725, 4.234, -8.925, 0.069],
  ]) {
    tools('crate', x, y, z, a)
  }
  const rnd = rng(491)
  function yard(k, x, z, depth, scale, ang = rnd() * 6.28) {
    set(k, x, ground(x, homeZ + z) + depth, homeZ + z, ang, scale)
  }
  for (let [x, z, scale] of [
    [24.6, -30.9, 1.02],
    [38.5, -32.1, 0.774],
    [47.91, -51, 0.91],
    [51.2, -55.69, 1.7],
    [10.2, -29.3, 0.67],
    [46.2, -44.8, 1.74],
  ]) {
    yard('boulder', x, z, -0.42 * scale, scale)
    for (let i = 0; i < 6; i++) yard('rock', x + rnd() * 2 - 1, z + rnd() * 2 - 1, -0.07, 0.6 + 1.1 * rnd())
  }
  yard('watering', 42.264, -39.714, -0.097, 1.42, 2.464)
  yard('basket', 43.846, -39.339, -0.047, 1.451, 0.157)
  yard('hose', 38.428, -40.741, 0.303, 1.203, Math.PI * 0.5)
  yard('stump', 23.062, -44.283, -0.183, 0.964)
  yard('log', 21.517, -43.36, -0.09, 1.14, -0.17)
  yard('log', 21.431, -43.794, -0.109, 1.09, -0.21)
  for (let side of [-1, 1]) {
    for (let i = 0; i < 21; i++) {
      const a = 32 + side * (1.648 + rnd() * 3.138),
        b = -30.011 + rnd() * 0.618
      yard(i % 4 === 0 ? 'periwinkle' : 'gazania', a, b, -0.016, 0.97 + 0.862 * rnd())
    }
    for (let i = 0; i < 4; i++) {
      yard(
        'heliophila',
        32 + side * (1.999 + i * 0.78),
        -30.19 + 0.123 * rnd(),
        -0.061,
        1.72 + 0.47 * rnd(),
      )
    }
    for (let i = 0; i < 12; i++) {
      const x = 32 + side * (5.97 + rnd() * 0.486)
      yard('shrub', x, -32.021 + i * 0.236, -0.073, 3.46 + rnd() * 2)
    }
    for (let i = 0; i < 8; i++) {
      const x = 40 + side * (4.524 + rnd() * 3.586)
      yard(i % 3 ? 'shrub' : 'periwinkle', x, -64.21 + 0.442 * rnd(), -0.093, 2.689 + rnd() * 2.146)
    }
  }
}

export function decorations() {
  const foodBase = propNames.length,
    labels = propNames.concat(marketModels)
  const records = [...library()],
    mat = material()
  let marketMat, marketItems
  const loadStalls = () => {
    if (marketItems) return marketItems
    records.push(...harvestRecords())
    marketMat = material(true)
    marketItems = []
    groceries(
      (name, x, y, z, a = 0, s = 1) => {
        const id = labels.indexOf(name)
        marketItems.push({ id, x, y, z, a, s, w: s * Math.max(...records[id].dims), stall: true })
      },
      (name) => records[labels.indexOf(name)],
    )
    return marketItems
  }
  const choices = [],
    lookup = new Map()
  function add(key, x, y, z, a = 0, s = 1) {
    const id = propNames.indexOf(key)
    if (id < 0) throw Error('Unregistered prop ' + key)
    choices.push({ x, y, z, a, s, id, w: s * Math.max(...records[id].dims) })
  }
  farm(add)
  riverside(add)
  for (let c of cafes) {
    const stuff = (key, x, y, z, a = 0, s = 1) => add(key, c.x + x, c.floor + y, c.z + z, a, s)
    stuff('basket', 2.26, 1.204, -2.25, -0.14)
    stuff('apple', 2.23, 1.26, -2.212, 0.441)
    stuff('apple', 2.375, 1.261, -2.201, -0.486)
    stuff('bananas', 2.251, 1.258, -2.3, 0.728, 1.08)
    stuff('jug', -0.336, 1.201, -2.064, -0.4, 1.17)
    stuff('clock', 1.949, 2.278, -4.651, -0.102, 1.094)
    stuff('succulent', 1.387, 1.21, -2.12, -0.662, 0.97)
    stuff('succulent', 3.153, 2.287, -4.782, 1.328, 1.192)
    stuff('hat', -7.55, 0.837, 3.37, 0.211, 0.944)
    for (const s of [-1, 1]) {
      for (let j = -1; j <= 1; j++)
        stuff('succulent', s * 7.384, 0.835, 0.81 + j * 2.47 - 0.363, 0.611 * j, 0.722)
      for (let j = 0; j < 4; j++) stuff('succulent', s * (2.024 + j * 1.95), 0.994, 5.492, 0.419 * j, 1.216)
      stuff('vase', s * 1.516, 1.008, 5.418, 0.91, 0.706)
      stuff('barrel', s * 8.693, -0.437, 6.45, 0.414, 1.053)
      stuff('shrub', s * 8.693, 0.356, 6.45, 0.692, 7.08)
      stuff('shrub', s * 8.826, 0.354, 6.48, 0.164, 6.341)
    }
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const u = park.x + side * (19.51 + i * 6.95),
        v = park.z - 27.616 + Math.sin(i * 0.6) * 1.217
      add('picnic', u, ground(u, v) - 0.048, v, side * (0.34 * i - 0.627), 1)
    }
    for (let i = 0; i < 5; i++) {
      const u = park.x + side * 79.332,
        v = park.z + 15.194 + i * 6.228
      add('bench', u, ground(u, v) - 0.027, v, (-side * Math.PI) / 2, 1.47)
    }
  }
  const surroundings = scatter(),
    gardens = civicPlants(records)
  let last = ''
  const view = new T.Frustum(),
    clip = new T.Matrix4(),
    test = new T.Sphere()
  function update(p, fast) {
    const tile = [
      Math.floor(p.x * 1.34),
      Math.floor(p.y * 1.34),
      Math.floor(p.z * 1.34),
      fast,
      Math.round(camera.fov / 5),
      Math.round(p.yaw * 18),
      Math.round(p.pitch * 18),
      Math.round(p.roll * 18),
      camera.aspect,
      p.mode,
      p.driveCam,
    ].join(',')
    if (tile === last) return
    last = tile
    // At the edges keep an angular margin for head motion and a small
    // translation. The rear view needs models in both directions.
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const rear = p.mode === 'drive' && p.driveCam === 0
    const eye = U.eye.value
    for (let obj of lookup.values()) {
      obj.visible = false
      obj.geometry.instanceCount = 0
    }
    let focus = Math.min(5, 63 / camera.fov)
    const items = choices.concat(gardens(p), surroundings(p, fast, records))
    blossoms(p, items)
    windowDisplays(records, items)
    houseGardens(p, fast, records, items)
    if (includesMarket(p, 77)) items.push(...loadStalls())
    for (let { x, y, z, a, s, id, w, stall, glow = 0, beach, gx, gz, flatten } of items) {
      const dx = wrap(x - eye.x),
        dy = y - eye.y,
        dz = z - eye.z
      let limit = Math.min(205, (fast ? 39 : 89) * w * focus + 4)
      if (stall) limit = Math.min(fast ? 28 : 73, limit + Math.min(w, 0.231) * (fast ? 5 : 12))
      if (id >= 24 && id <= 31) {
        limit = Math.min(limit, (fast ? 11 : 40) * Math.min(1, w + 0.159) + 4)
        if(beach)limit=Math.min(fast?27:57,w*(fast?27:59)+4)
      }
      if (Math.abs(dx) > limit || Math.abs(dz) > limit) continue
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
      if (d > limit) continue
      let near = d < Math.min(57, focus * w * (fast ? 6 : 24) + (fast ? 2 : 3.5))
      if(beach)near=d<Math.min(fast?9.1:23.71,1.9+w*(fast?4.79:12.32)*focus)
      if (!rear && d > 2.6) {
        test.center.set(dx * (1 - p.y / 15000), dy, dz)
        test.radius = 1.19 * w + 1.42 + 0.113 * d
        if (!view.intersectsSphere(test)) {
          if (fast) continue
          // The distant mesh still casts a shadow onto the visible ground.
          if (d > 7) near = false
        }
      }
      const key = id * 2 + (near ? 1 : 0)
      if (!lookup.has(key)) lookup.set(key, batch(records[id], near, id >= foodBase ? marketMat : mat))
      const obj = lookup.get(key),
        g = obj.geometry,
        k = g.instanceCount
      if (k === 176) continue
      g.attributes.place.setXYZW(k, eye.x + dx, y, z, s)
      g.attributes.adjust.setXYZW(k, Math.cos(a), Math.sin(a), id + glow * 0.5, 1 / records[id].dims[1])
      if(beach)g.attributes.setDown.setXYZW(k,gx,gz,flatten,id===27?2:1)
      else g.attributes.setDown.setXYZW(k,0,0,0,0)
      obj.visible = true
      g.instanceCount++
    }
    for (let ob of lookup.values())
      if (ob.visible) {
        const g = ob.geometry
        for (let a of [g.attributes.place, g.attributes.adjust, g.attributes.setDown]) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, 4 * g.instanceCount)
          a.needsUpdate = true
        }
      }
  }
  // The order is the only moving scanned still-life. Reuse the market
  // textures and keep these instance buffers independent from street LOD.
  const baskets = new Map()
  const byLabel = (name) => records[labels.indexOf(name)]
  function place(name, x, y, z, a, s) {
    const id = labels.indexOf(name)
    if (!baskets.has(id)) baskets.set(id, batch(records[id], true, id >= foodBase ? marketMat : mat))
    const ob = baskets.get(id),
      g = ob.geometry,
      i = g.instanceCount++
    ob.visible = true
    g.attributes.place.setXYZW(i, x, y, z, s)
    g.attributes.adjust.setXYZW(i, Math.cos(a), Math.sin(a), id, 1 / records[id].dims[1])
  }
  update.baskets = (p, t, manual) => {
    for (const obj of baskets.values()) {
      obj.visible = false
      obj.geometry.instanceCount = 0
    }
    if (manual) return
    const c = cafes[0]
    const drop = p.delivered && Math.hypot(p.x - c.x, p.y - c.floor, p.z - c.z) < 31
    if (!drop && !p.loadedBasket && !p.cafeSeat?.lunch) return
    loadStalls()
    if (p.loadedBasket && !p.loadedBasket.picnic)
      packBasket(p.errand.list, p.loadedBasket, t, place, byLabel)
    picnicProps(p, t, place, byLabel)
    if (drop)
      packBasket(
        p.delivered.list,
        { x: c.x + 1.723, y: c.floor + 1.204, z: c.z - 1.735, angle: -0.208 },
        Infinity,
        place,
        byLabel,
      )
    for (const ob of baskets.values())
      if (ob.visible) {
        const g = ob.geometry
        for (let a of [g.attributes.place, g.attributes.adjust, g.attributes.setDown]) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, 4 * g.instanceCount)
          a.needsUpdate = true
        }
      }
  }
  return update
}
