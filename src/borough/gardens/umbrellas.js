import { shadeHeight } from './terrace.js'
import { bell } from '../../bell/survey.js'
import { DataTexture, Vector4, RedFormat, LinearFilter } from 'three'
const { min, max, abs, floor, ceil, cos, sin } = Math
const span = 96,
  width = 512,
  step = span / width,
  q = width / span,
  range = span * 0.5
let roofs = null
const valid = (r, x, z) => abs(x - r.x) < r.hw && abs(z - r.z) < r.hd
// The whole country shares one precipitation volume, 40 m across. At
// most one additional mask is needed under the smaller lightweight
// roofs. Store the real height of each panel at 18.75 cm intervals.
export function canopyMap(plan) {
  const panels = []
  const add = (x, h, z, w, d, a, fn) => {
    const s = sin(a),
      c = cos(a)
    const HW = abs(c) * w + abs(s) * d,
      HD = abs(s) * w + abs(c) * d
    let r = panels.find((t) => {
      const dx = max(t.east, x + HW) - min(t.west, x - HW),
        dz = max(t.south, z + HD) - min(t.north, z - HD)
      return dx < span - 2 && dz < span - 2 && abs(t.h + 1.62 - h) < 0.74
    })
    if (!r) {
      const bytes = new Uint8Array(width * width)
      const texture = new DataTexture(bytes, width, width, RedFormat)
      texture.magFilter = texture.minFilter = LinearFilter
      texture.name = 'Drip edges'
      texture.needsUpdate = true
      panels.push(
        (r = {
          bytes,
          texture,
          x,
          z,
          west: x,
          east: x,
          north: z,
          south: z,
          h: h - 1.62,
          hw: 0,
          hd: 0,
          areas: [],
        }),
      )
    }
    const roof = [x + bell.x, h - 0.54, z + bell.z, w, 22, d, c, s]
    const edge = (u, v) => fn(u * c - v * s, v * c + u * s)
    const k = { x, z, h, hw: HW, hd: HD, roof, edge }
    r.west = min(r.west, x - HW)
    r.east = max(r.east, x + HW)
    r.north = min(r.north, z - HD)
    r.south = max(r.south, z + HD)
    r.areas.push(k)
  }
  function paint(r, { x, z, h, hw: HW, hd: HD, edge }) {
    r.hw = max(r.hw, abs(x - r.x) + HW)
    r.hd = max(r.hd, abs(z - r.z) + HD)
    const u0 = r.x - range + step / 2,
      v0 = r.z - range + step / 2
    for (let i = max(0, floor((x - HW - u0) * q)); i <= min(width - 1, ceil((x + HW - u0) * q)); i++)
      for (let j = max(0, floor((z - HD - v0) * q)); j <= min(width - 1, ceil((z + HD - v0) * q)); j++) {
        const X = u0 + i * step - x,
          Z = v0 + j * step - z
        const value = edge(X, Z)
        if (value > 0) {
          const n = i + width * j
          r.bytes[n] = max(r.bytes[n], min(255, ceil((h - r.h + value) * 10)))
        }
      }
  }
  for (let s of plan.sites) {
    for (let c of s.canopies ?? []) {
      const [x, z] = s.world(c.u, c.v)
      add(x, s.y + c.h, z, c.w, c.d, s.a + (c.angle || 0), c.at)
    }
    if (!s.canopy) continue
    add(s.x, s.y, s.z, s.canopy.w, s.canopy.d, s.a, s.canopy.at)
  }
  for (let s of plan.booths)
    if (!s.hall) {
      add(s.x, s.h, s.z, 2.064, 1.835, s.a, (u, v) => {
        if (abs(u) > 2.064 || abs(v) > 1.835) return 0
        return 2.638 + 0.95 * min(1, 1 - abs(v) / 1.835, (2.064 - abs(u)) / 1.593)
      })
    }
  for (let s of plan.tables ?? [])
    if (s.parasol) add(s.canopy[0], s.h, s.canopy[1], 1.631, 1.631, s.a, shadeHeight)
  for (let r of panels) {
    r.x = (r.east + r.west) * 0.5
    r.z = (r.south + r.north) * 0.5
    for (let area of r.areas) paint(r, area)
  }
  function sample(x, y, z) {
    for (let r of panels) {
      if (!valid(r, x, z) || y < r.h || y > r.h + 25.5) continue
      for (let a of r.areas) {
        if (!valid(a, x, z) || y < a.h - 0.487) continue
        const h = a.edge(x - a.x, z - a.z)
        if (h > 0 && y < a.h + h) return a.roof
      }
    }
  }
  function nearest(x, z) {
    let result = null,
      D = 1e9
    for (let r of panels) {
      const dx = max(0, abs(x - r.x) - r.hw),
        dz = max(0, abs(z - r.z) - r.hd)
      const d = max(dx, dz)
      if (d < 35 && d < D) {
        result = r
        D = d
      }
    }
    return result
  }
  return { panels, sample, nearest }
}
export function surveyRoofs(plan, uni, U) {
  roofs = canopyMap(plan)
  const rect = new Vector4(0, 0, 0, 0)
  uni('dripEdges', rect)
  uni('parasol', roofs.panels[0].texture)
  let active = null
  return function (p) {
    let r = roofs.nearest(p.x - bell.x, p.z - bell.z)
    if (r === active) return
    if (r) {
      U.parasol.value = r.texture
      rect.set(bell.x + r.x, bell.z + r.z, r.h, 1 / span)
    } else rect.w = 0
    active = r
  }
}
export function marketCover(p) {
  if (roofs && p.mode !== 'rail') return roofs.sample(p.x - bell.x, p.y, p.z - bell.z)
}
// On the approach the drip edge is the same in the surface reflection,
// the layer of falling rain, and the individual droplets on the paving.
export const dripEdge = `
uniform vec4 dripEdges;
uniform sampler2D parasol;
float rainCover(vec3 p){
   if(dripEdges.w<=.0)return .0;
   vec2 u=(p.xz-dripEdges.xy)*dripEdges.w;
   if(max(abs(u.x),abs(u.y))>.496)return .0;
   float y=textureLod(parasol,.5+u,0.).r*25.5;
   return smoothstep(.0,1.1,y)*smoothstep(.0,.18,y+dripEdges.z-p.y);
}
`
