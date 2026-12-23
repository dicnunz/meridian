import { mount, shutter } from './windowLight.js'
import { elevator } from '../mill/works.js'
import { juniper, paper } from '../surveyPaper.js'
// Static contact under sills, hedges, seats and trees is independent
// of the sun maps. A tile worker bakes a half-metre field with a 26 m
// border on every side. Compose only the pages within stepping distance.
import { point } from './lots.js'
const { min, max, ceil, round, floor, abs, sqrt, exp } = Math
const side = 256,
  border = 52,
  N = 385
export function footprint(x, z) {
  const bytes = new Uint8Array(side * side).fill(255)
  const x0 = x - border * 0.5,
    z0 = z - border * 0.5
  const shopfronts = []
  let ink = 0
  function stamp(x, z, a, b, w, d, amount = 0.46, blur = 1.33) {
    const i = 2 * (x - x0),
      j = 2 * (z - z0)
    const rx = 2 * (abs(a) * w + abs(b) * d + blur * 2.37)
    const ry = 2 * (abs(a) * d + abs(b) * w + blur * 2.37)
    const u0 = max(0, floor(i - rx)),
      u1 = min(255, ceil(i + rx))
    const v0 = max(0, floor(j - ry)),
      v1 = min(255, ceil(j + ry))
    for (let v = v0; v <= v1; v++) {
      const dz = (v - j) * 0.5
      let label = v * side + u0
      for (let u = u0; u <= u1; u++) {
        const dx = (u - i) * 0.5
        const tx = max(0, abs(a * dx - b * dz) - w),
          tz = max(0, abs(a * dz + b * dx) - d)
        const r = (tx * tx + tz * tz) / (blur * blur)
        if (r < 5.34) {
          const value = 255 * (1 - amount * (0.396 * exp(-r * 0.824) + 0.604 * exp(-r * 19.72)))
          bytes[label] = min(bytes[label], value + 0.5)
        }
        label++
      }
    }
    ink++
  }
  function display(p, depth) {
    shopfronts.push(shutter(p, depth))
  }
  function building(b) {
    if (b.kind === 'shops') display(b, b.d * 0.5)
    if (b.kind === 'granary') {
      for (const t of elevator(b).parts) {
        const { x, z } = point(b, t.x, t.z)
        if (!t.r) stamp(x, z, b.a, b.b, t.w / 2, t.d / 2, 0.563, 3.463)
        else {
          // The round apron gets a ring of short, overlapping stamps.
          stamp(x, z, 1, 0, t.r * 0.695, t.r * 0.695, 0.479, 3.219)
          for (let j = 0; j < 20; j++) {
            const a = j * Math.PI * 0.1,
              u = Math.cos(a),
              v = Math.sin(a)
            stamp(x + t.r * 0.917 * u, z + t.r * 0.917 * v, u, -v, t.r * 0.093, t.r * 0.159, 0.534, 2.937)
          }
        }
      }
      return
    }
    stamp(b.x, b.z, b.a, b.b, b.w * 0.5 + 0.116, b.d * 0.5 + 0.106, 0.488, min(3.984, 0.979 + b.h * 0.211))
  }
  function tree(p) {
    const r = p[2]
    stamp(p[0], p[1], 1, 0, 0.217, 0.212, 0.482, r * 0.296)
  }
  function bounds(B) {
    if (B.pads) for (const pad of B.pads) stamp(...pad, 0.298, 0.521)
    for (let q of B.bounds) {
      if (q.length === 8) stamp(q[0], q[2], q[6], q[7], q[3], q[5])
      else stamp(q[0], q[2], 1, 0, q[3], q[5])
    }
  }
  function publish(g) {
    if ((ink || shopfronts.length) && g) g.userData.lawn = { x: x0, z: z0, bytes, shopfronts }
  }
  return { stamp, building, tree, bounds, publish, display }
}
export function flatten(maps, x, z, display) {
  display.fill(255)
  let used = 0
  for (let m of maps) {
    const dx = round((m.x - x) * 2) + 192,
      dz = round((m.z - z) * 2) + 192
    const u0 = max(0, dx),
      u1 = min(N, dx + side),
      v0 = max(0, dz),
      v1 = min(N, dz + side)
    if (u0 >= u1 || v0 >= v1) continue
    used++
    const q = m.bytes
    for (let v = v0; v < v1; v++) {
      let k = (v - dz) * side + u0 - dx,
        at = N * v + u0
      for (let u = u0; u < u1; u++, at++, k++) {
        const alpha = q[k]
        if (alpha < display[at]) display[at] = alpha
      }
    }
  }
  return used
}
export function nearMap(U) {
  let before = '',
    display = new Uint8Array(N * N)
  return (key, active) => {
    const field = U.wardMap.value
    if (!key) {
      field.z = 0
      mount(U, null)
      before = ''
      return
    }
    const [a, b, h] = key.split(',').map(Number)
    const x = a * 38,
      z = b * 38
    if (h || !U.track.value) {
      field.z = 0
      mount(U, null)
      before = ''
      return
    }
    let serial = key
    let maps = []
    for (let [id, group] of active) {
      for (let ob of group) {
        const tile = ob.geometry.userData.lawn
        if (!tile || abs(tile.x + 64 - x) > 160 || abs(tile.z + 64 - z) > 160) continue
        maps.push(tile)
        serial += id
      }
    }
    if (serial === before) return
    before = serial
    mount(U, maps)
    if (!maps.length) {
      field.z = 0
      return
    }
    flatten(maps, x, z, display)
    const page = U.track.value.userData
    page.meadow = { x, z, pixels: display, revision: (page.meadow?.revision || 0) + 1 }
    page.printContact(display)
    field.set(x, z, 1)
  }
}
export const contactSheet = `
uniform sampler2D track;
uniform vec3 wardMap;
float wardContact(vec2 p){
   if(wardMap.z<.5)return 1.;
   vec2 q=p-wardMap.xy;
   q.x-=round(q.x/C)*C;
   float edge=max(abs(q.x),abs(q.y));
   if(edge>=92.)return 1.;
   float view=1.-smoothstep(46.,85.,length(vPos));
   return mix(1.,texture2D(track,(2.*q+${juniper})/${paper}).a,view*(1.-smoothstep(80.,92.,edge)));
}
`
