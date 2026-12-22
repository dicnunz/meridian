import { leaderHeight } from './valley/leader.js'
import { visibleRepeat } from './repetition.js'
import { InstancedBufferGeometry, Sphere, DynamicDrawUsage } from 'three'
import { R } from './land.js'

// Keep a complete list for simulation and wide sunlight. The camera and
// 18 m light cascade each get a compact stream of visible instances.
// Each view shares the immutable index and vertex arrays of the source.
const sphere = new Sphere()
const byKind = {
  fleet: ['positioning', null, 1, 0.61],
  'distant-fleet': ['carPosition', null, 1, 0.45, true],
  'distant-lamps': ['carPosition', null, 1, 25, true],
  bird: ['anchor', null, 1.64, 0.41],
  objects: ['place', null, 1.19, 0.39],
  sapling: ['plant', null, 1.05, 0.37],
  undergrowth: ['rooted','grade',1.74,.626,false,0],
  pasture: ['rooted','span',1.31,.881],
  marsh: ['rooted','stem',1.678,.177],
  'floor-far': ['rooted', 'form', 1.2, 0.53],
  'floor-close': ['rooted', 'form', 1.2, 0.58],
}
function clipper(src, kind, tiles, origin, pier) {
  const [key, size, mult, pad, local, unit] = pier
    ? ['berth', null, 1, 0, true]
    : tiles
      ? ['fit', null, 1, 0]
      : byKind[kind]
  const root = src.attributes[key]
  if (!root) return null
  const scale = size ? src.attributes[size] : root
  const step = root.itemSize,
    at = unit ?? (size ? 2 : 3)
  const points = src.attributes.position
  let low = Infinity,
    high = -Infinity,
    radius = 0
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i)
    low = Math.min(low, y)
    high = Math.max(high, y)
    radius = Math.max(radius, x * x + z * z)
  }
  const yShift = pier || kind === 'bird' ? 0 : (high + low) * 0.5
  const baseSize = Math.sqrt(radius + Math.max((high - yShift) ** 2, (low - yShift) ** 2)) * mult
  // Quayside casts share one location in harbour coordinates. The largest
  // of the three scaling factors bounds the whole design around its pivot,
  // including yaw, roll and pitch. Reserve room for fabric and moving doors.
  // The leader curve is monotone for every managed crown. The
  // bottom of the trunk stays fixed. Shift the sphere centre and
  // extend its radius by half the additional height of the top.
  const adjust = kind === 'sapling' && src.attributes.adjust.array
  const crown = adjust ? 0.5 * leaderHeight(high, 0, 1) : 0
  const width = pier && src.attributes.axis.array,
    height = pier && src.attributes.clay.array
  const out = new InstancedBufferGeometry()
  const attributes = []
  for (const [name, attr] of Object.entries(src.attributes)) {
    if (!attr.isInstancedBufferAttribute) {
      out.setAttribute(name, attr)
      continue
    }
    const next = attr.clone().setUsage(DynamicDrawUsage)
    out.setAttribute(name, next)
    attributes.push([attr, next])
  }
  out.setIndex(src.index)
  out.boundingSphere = src.boundingSphere
  src.addEventListener('dispose', () => out.dispose())
  const indices = new Uint32Array(root.count)
  let version = -1
  return (planes, eye, streets) => {
    const count = src.instanceCount
    // The long view uses metre offsets around the station. Halfway
    // across town, keeping them local avoids centimetre-scale jitter.
    const x0 = local ? origin.x - eye.x : -eye.x
    const z0 = local ? origin.z - eye.z : -eye.z
    const coords = root.array,
      factors = scale.array
    let num = 0,
      changed = version !== root.version
    for (let i = 0, k = 0; i < count; i++, k += step) {
      if (tiles) {
        if (!visibleRepeat(planes, eye, tiles.boxes, i, tiles.far, streets)) continue
        if (indices[num] !== i) changed = true
        indices[num++] = i
        continue
      }
      const factor = pier
        ? Math.max(Math.abs(width[k + 2]), Math.abs(width[k + 3]), Math.abs(height[k + 3]))
        : local
          ? 1
          : Math.abs(factors[scale.itemSize * i + at])
      const extra = adjust ? (Math.abs(adjust[k + 2]) - 1) * crown : 0
      const y = coords[k + 1] + yShift * factor + extra
      const a = (coords[k] + x0) / R
      sphere.center.set((R - y) * Math.sin(a), R - eye.y - (R - y) * Math.cos(a), coords[k + 2] + z0)
      sphere.radius = pier ? (baseSize * 1.006 + pier) * factor + 0.23 : baseSize * factor + pad + extra
      // A walking body can bend a blade around its toe. Widen only
      // within reach, where displacement is larger than the normal wind.
      if(kind==='marsh'&&sphere.center.lengthSq()<69)sphere.radius+=factor*.917
      if (!planes.intersectsSphere(sphere) || streets?.covered(sphere, 0.295)) continue
      if (indices[num] !== i) changed = true
      indices[num++] = i
    }
    if (num === 0 || num === count) {
      version = -1
      return num > 0 ? src : null
    }
    if (changed || out.instanceCount !== num) {
      for (const [from, to] of attributes) {
        const source = from.array,
          dest = to.array,
          n = from.itemSize
        for (let i = 0, d = 0; i < num; i++) {
          const start = indices[i] * n
          for (let j = 0; j < n; j++) dest[d++] = source[start + j]
        }
        to.clearUpdateRanges()
        to.addUpdateRange(0, num * n)
        to.needsUpdate = true
      }
      out.instanceCount = num
      version = root.version
    }
    return out
  }
}
export function viewInstances(scene) {
  const camera = new WeakMap(),
    light = new WeakMap()
  const changed = []
  return {
    select(planes, eye, layer, streets = null) {
      const cache = layer === 0 ? camera : light
      for (const ob of scene.children) {
        if (!ob.visible || !ob.layers.isEnabled(layer)) continue
        const pier = layer === 2 && ob.userData.pier
        if (!byKind[ob.userData.kind] && !ob.userData.tiles && !pier) continue
        const g = ob.geometry
        if (!g.isInstancedBufferGeometry || !g.instanceCount) continue
        if (!cache.has(g))
          cache.set(
            g,
            clipper(g, ob.userData.kind, ob.userData.tiles, pier?.origin || ob.position, pier?.reach),
          )
        const select = cache.get(g)
        if (!select) continue
        const next = select(planes, eye, streets)
        if (next === g) continue
        changed.push(ob, g)
        if (next) ob.geometry = next
        else ob.visible = false
      }
    },
    restore() {
      for (let i = 0; i < changed.length; i += 2) {
        const ob = changed[i]
        ob.visible = true
        ob.geometry = changed[i + 1]
      }
      changed.length = 0
    },
  }
}
