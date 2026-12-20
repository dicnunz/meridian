import { safetyGlass } from './windscreen.js'
import {
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  BufferAttribute,
  DynamicDrawUsage,
  AdditiveBlending,
} from 'three'
import { camera, mesh, shader, U, geo } from '../render.js'
import { roomToBuild, charge } from '../streaming.js'
import { R } from '../land.js'
import { harbour } from './book.js'
import { Joiner } from './joiner.js'
import { shaft, mist } from './prisms.js'
import { vertex, fragment, lights, corona } from './linen.js'
const { abs, min, max, cos, sin, sqrt } = Math
function centre(a, o) {
  const { x, y, z } = a
  const sx = x * o.sx,
    sy = y * o.sy,
    sz = z * o.sz
  const u = cos(o.roll || 0),
    v = sin(o.roll || 0),
    r = sin(o.pitch || 0),
    q = cos(o.pitch || 0)
  const tx = sx * u - sy * v,
    ty = sx * v + sy * u
  const depth = sz * q + ty * r
  return [o.x + tx * o.c + depth * o.s, o.y + ty * q - sz * r, o.z + depth * o.c - tx * o.s]
}
function glow(F) {
  if (!F.lights.length) return null
  const p = [],
    uv = [],
    tint = [],
    indices = []
  for (const [x, y, z, r, c] of F.lights) {
    const j = p.length / 3
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
    uv.push(-1, -1, 1, -1, 1, 1, -1, 1)
    for (let i = 0; i < 4; i++) {
      p.push(x, y, z)
      tint.push(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, r)
    }
  }
  return geo({ position: [p, 3], uv: [uv, 2], tint: [tint, 4] }, indices)
}
function defaultNormal(g) {
  if (g && !g.attributes.roundNormal)
    g.setAttribute(
      'roundNormal',
      new BufferAttribute(new Int8Array(g.attributes.position.count * 3), 3, true),
    )
  return g
}
// One streaming block packs the visible instances of one design.
// A boat's lamp sprites and its hull share the exact same pose and
// visibility decision, including in the reflected camera.
function group(name, draw, actors, ranges, quick, settings, materials, all) {
  const cuts = new Array(ranges.length)
  const last = ranges.length - 1
  let centre0 = null,
    extent = 0
  function make(i) {
    if (!ranges[i] && !quick[i]) return null
    const grade = ranges.length - 1 - i
    const f = new Joiner(grade)
    draw(f)
    const solid = defaultNormal(f.build())
    const dots = glow(f)
    if (!solid && !dots) return null
    const attrs = []
    function attribute() {
      const data = new InstancedBufferAttribute(new Float32Array(actors.length * 4), 4)
      data.setUsage(DynamicDrawUsage)
      attrs.push(data)
      return data
    }
    const root = attribute(),
      axis = attribute(),
      clay = attribute(),
      trim = attribute()
    function instanced(g, m, key, order) {
      if (!g) return
      g.computeBoundingSphere()
      const bound = g.boundingSphere
      centre0 ??= bound.center.clone()
      extent = max(extent, bound.radius + bound.center.distanceTo(centre0))
      // Static arrays can be several megabytes for an iron truss.
      // Transfer the completed attributes rather than cloning each one.
      const i = new InstancedBufferGeometry()
      for (const key in g.attributes) i.setAttribute(key, g.attributes[key])
      i.setIndex(g.index)
      i.boundingSphere = g.boundingSphere
      i.setAttribute('berth', root)
      i.setAttribute('axis', axis)
      i.setAttribute('clay', clay)
      i.setAttribute('trim', trim)
      i.instanceCount = 0
      const ob = mesh(i, m, order)
      ob.userData.bays = () => {}
      ob.userData.kind = 'cays-' + name + (key || '') + grade
      ob.layers.mask = 0
      all.push(ob)
      return ob
    }
    const walls = instanced(
      solid,
      settings.fogLight
        ? materials.fogLight
        : settings.window
          ? materials.glass
          : settings.material || materials.sand,
      '',
      settings.order || 0.085,
    )
    const lamps = instanced(dots, materials.gold, '-bulb', 4.2)
    if (walls && !settings.active && !settings.noCast) walls.userData.fixedShade = 'local'
    // The camera uses the first part of the list. A shadow map sees
    // that same prefix plus objects outside the camera. No second
    // instance buffer, upload or vertex array is required.
    let count = 0,
      mask = 0,
      prefix = 0
    const casters = []
    // Buildings and street furniture change the size of a draw list,
    // not their transform or tint. Keep identical prefixes in place.
    // Mobile actors and any mutable slots always stream their poses.
    const retained = settings.active ? null : []
    let dirty = false,
      resident = 0
    function append(o) {
      const k = count++,
        c = o.ink
      if (retained) {
        if (retained[k] === o) return
        retained[k] = o
      }
      dirty = true
      root.setXYZW(k, o.x, o.y, o.z, o.code)
      axis.setXYZW(k, o.c, o.s, o.sx, o.sz)
      clay.setXYZW(k, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, o.sy)
      trim.setXYZW(k, o.pitch || 0, o.roll || 0, o.phase || 0, o.flap || 0)
    }
    const pier = { origin: harbour, reach: settings.active ? 4.7 : 0.93 }
    if (walls) {
      const full = walls.geometry
      // On the tiny contact shadow map the instance selector can use
      // its own compact buffer. Only touch the shared camera/sun list.
      walls.onBeforeRender = () => {
        if (walls.geometry === full) full.instanceCount = U.casting.value ? count : prefix
      }
      walls.onAfterRender = () => {
        full.instanceCount = count
      }
    }
    return {
      start() {
        count = mask = prefix = 0
        casters.length = 0
        if (walls) walls.layers.mask = 0
        if (lamps) lamps.layers.mask = 0
      },
      push(o, bits, hiding) {
        // A billboard can still cast a halo around a wall edge. Keep
        // the untrimmed night population wherever it includes sprites.
        if (U.portClip?.value && !(lamps && U.day.value < 0.961)) {
          if (hiding) bits &= ~1
          if (!(bits & 1)) {
            // Also preserve the outer, camera-only population in
            // mixed shadow groups so the cached depth image sees
            // exactly the same casters before and after trimming.
            casters.push(o)
            mask |= bits
            return
          }
        }
        append(o)
        mask |= bits
      },
      finish() {
        if (!mask) return
        prefix = count
        for (let j = 0; j < casters.length; j++) append(casters[j])
        if (!count) return
        if (dirty || count > resident) {
          for (const a of attrs) {
            a.clearUpdateRanges()
            a.addUpdateRange(0, count * 4)
            a.needsUpdate = true
          }
          resident = count
          dirty = false
        }
        if (walls) {
          walls.geometry.instanceCount = count
          walls.layers.mask = mask
          walls.userData.pier = U.portClip?.value && mask & 4 ? pier : null
        }
        if (lamps && mask & 1 && U.day.value < 0.961) {
          lamps.geometry.instanceCount = count
          lamps.layers.mask = 1
        }
      },
    }
  }
  // Construct the silhouette at survey time. Detail models are local
  // to their own ring and charged to the scene's streaming allowance.
  // Reserve headroom for aerials, finials and balconies missing at a
  // distance. One invariant sphere selects every LOD.
  cuts[last] = make(last)
  if (!centre0) return
  extent += settings.envelope ?? min(5.51, 0.133 * extent + 0.238)
  function select(i) {
    for (; i <= last; i++) {
      if (cuts[i] === undefined && roomToBuild()) {
        const t = performance.now()
        const layer = make(i)
        cuts[i] = layer
        layer?.start()
        charge(t)
      }
      if (cuts[i]) return cuts[i]
    }
  }

  const far = max(ranges.at(-1), quick.at(-1))
  let lowX = Infinity,
    highX = -Infinity,
    lowZ = Infinity,
    highZ = -Infinity,
    highY = -Infinity
  const poses = settings.active
    ? null
    : actors.map((o) => {
        const [x, y, z] = centre(centre0, o)
        const r = extent * max(o.sx, o.sy, o.sz) + 0.412
        lowX = min(lowX, x - 1.11 * r)
        highX = max(highX, x + 1.11 * r)
        lowZ = min(lowZ, z - r)
        highZ = max(highZ, z + r)
        highY = max(highY, y + r)
        return { x, y, z, r }
      })
  const radius = extent + 0.412
  return (eye, fast, view, sphere, screen) => {
    const range = fast ? quick : ranges
    // At a 7° bearing the copper clock subtends the same angle as
    // it would from the next quay. Keep its hands and window frames.
    const optic = camera.fov < 42 ? max(fast ? 0.219 : 0.118, camera.fov / 42) : 1
    for (const cut of cuts) cut?.start()
    const x0 = eye.x - harbour.x,
      z0 = eye.z - harbour.z
    if (abs(z0) > 848 + far / optic || abs(x0) > 656 + far / optic || eye.y > 250 + far / optic) return
    const limit = range[range.length - 1]
    const reach = optic < 1 && limit < 905 ? min(905, limit / optic) : limit
    if (
      poses &&
      (x0 < lowX - 1.11 * reach ||
        x0 > highX + 1.11 * reach ||
        z0 < lowZ - reach ||
        z0 > highZ + reach ||
        eye.y > highY + reach)
    )
      return
    const cast = !settings.noCast && eye.y < 341 && !U.mirroring.value
    const n = settings.used ?? actors.length
    for (let j = 0; j < n; j++) {
      const actor = actors[j]
      if (actor.hidden) continue
      let x, y, z, r
      if (poses) {
        const o = poses[j]
        x = o.x
        y = o.y
        z = o.z
        r = o.r
      } else {
        ;[x, y, z] = centre(centre0, actor)
        r = radius * max(actor.sx, actor.sy, actor.sz)
      }
      const maxDist = reach + r
      if (abs(z - z0) > maxDist || abs(y - eye.y) > maxDist || abs(x - x0) > 1.11 * maxDist) continue
      const a = (x - x0) / R
      const cx = (R - y) * sin(a),
        cy = y - eye.y + (R - y) * (1 - cos(a)),
        cz = z - z0
      const d2 = cx * cx + cy * cy + cz * cz
      if (d2 > maxDist * maxDist) continue
      sphere.center.set(cx, cy, cz)
      sphere.radius = r
      const seen = view.intersectsSphere(sphere)
      let bits = seen ? 1 : 0
      if (cast) {
        if (!fast && d2 < (r + 146) ** 2) bits |= 2
        if (!fast && U.hasDetail.value && d2 < (r + 33) ** 2) bits |= 4
        if (fast && !settings.active && d2 < (r + 95) ** 2) bits |= 8
      }
      if (!bits) continue
      const adjusted = max(0.001, sqrt(d2) - r) * (seen ? optic : 1)
      let i = 0
      while (i < range.length && adjusted > range[i]) i++
      const hidden = seen && screen && screen.covered(sphere, settings.active ? 1.772 : 0.673)
      ;(cuts[i] || select(i))?.push(actor, bits, hidden)
    }
    for (const cut of cuts) cut?.finish()
  }
}
export function slips() {
  const all = [],
    batches = []
  const materials = {
    sand: shader(vertex, fragment, { mask: 'void main(){gl_FragColor=vec4(.0);}' }),
    glass: shader(vertex, safetyGlass, { transparent: true, forceSinglePass: true, depthWrite: false }),
    fogLight: shader(shaft, mist, {
      blending: AdditiveBlending,
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
    }),
    gold: shader(lights, corona, { blending: AdditiveBlending, transparent: true, depthWrite: false }),
  }
  function add(name, draw, actors, ranges, quick = ranges, settings = {}) {
    if (!actors?.length) return
    const batch = group(name, draw, actors, ranges, quick, settings, materials, all)
    if (batch) batches.push(batch)
  }
  function set(open) {
    for (const o of all) o.visible = open
  }
  function link() {
    all[0].userData.bays = (eye, fast, view, sphere, screen) => {
      if (all[0].visible) for (const batch of batches) batch(eye, fast, view, sphere, screen)
    }
  }
  return { add, set, link }
}
