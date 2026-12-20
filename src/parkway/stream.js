// One traversal for the roadway, concrete work, railings and live
// traffic. Reuse the static uploads until the set of visible stretches
// actually changes. A fresh traversal for the rear view and each light
// avoids a rear-view camera or a shadow damaging the main draw list.
import * as T from 'three'
import { R } from '../land.js'
import { U, mesh, scene, cascadeCache } from '../render.js'
import { shadowBounds } from '../cluster.js'
import { cityScreen } from '../borough/occlusion.js'
import { widen } from './swath.js'

const { ceil, min, max, sin, cos, sqrt } = Math

// Interleaved vec4s. Storage grows to fit the hardest view of a
// junction encountered by this player, not a worst-case allocation
// in every material on every device.
function columns(g, names, size) {
  const step = names.length * 4
  let count = 0
  let array = new Float32Array(step * size)
  let data
  function geometry() {
    const target = new T.InstancedBufferGeometry()
    if (g.index) target.setIndex(g.index)
    for (let k in g.attributes) target.setAttribute(k, g.attributes[k])
    data = new T.InstancedInterleavedBuffer(array, step)
    data.setUsage(T.DynamicDrawUsage)
    for (let [j, k] of names.entries())
      target.setAttribute(k, new T.InterleavedBufferAttribute(data, 4, j * 4, false))
    target.instanceCount = 0
    return target
  }
  const writer = {
    array,
    at: 0,
    reserve(n) {
      const k = count * step
      count += n
      if (count * step > array.length) {
        const next = new Float32Array(max(count * step, ceil((array.length * 1.7) / step) * step))
        next.set(array)
        writer.array = array = next
      }
      writer.at = k
      return array
    },
  }
  function clear() {
    count = 0
  }
  function upload(o) {
    let g = o.geometry
    if (data.array !== array) {
      g.dispose()
      o.geometry = g = geometry()
    }
    g.instanceCount = count
    if (count) {
      data.clearUpdateRanges()
      data.addUpdateRange(0, count * step)
      data.needsUpdate = true
    }
  }
  return { writer, geometry, clear, upload }
}

export function roadwayScene(swath) {
  const { groups, zones } = swath
  const indices = new Int32Array(zones.length)
  const distances = new Float32Array(zones.length)
  const sphere = new T.Sphere()
  let cs = 0,
    sn = 0,
    h = 0,
    z = 0,
    minimum = 0,
    frustum = null
  let planes, zoom, count
  const draws = []
  const active = []

  function orient(eye) {
    cs = cos(eye.x / R)
    sn = sin(eye.x / R)
    h = R - eye.y
    z = eye.z
  }
  function radius(b) {
    const x = cs * b.east - sn * b.north,
      y = h - sn * b.east - cs * b.north,
      w = b.z - z
    sphere.center.set(x, y, w)
    sphere.radius = b.radius
    return x * x + y * y + w * w
  }
  function update(eye, view) {
    orient(eye)
    frustum = view
    let d = 4712
    for (let g of groups) {
      const bound = d + g.radius
      const u = radius(g)
      if (u >= bound * bound) continue
      for (let i = g.begin; i < g.end; i++) {
        let b = zones[i].bounds
        const u = radius(b),
          v = b.radius + d
        if (u < v * v) d = max(0, sqrt(u) - b.radius)
        if (!d) break
      }
      if (!d) break
    }
    minimum = d
  }
  function select(limit) {
    const screen = cityScreen(U)
    count = 0
    for (let g of groups) {
      const range = g.radius + limit
      if (absFar(g.z, z, range) || radius(g) > range * range || !planes.intersectsSphere(sphere)) continue
      for (let i = g.begin; i < g.end; i++) {
        const b = zones[i].bounds
        const v = radius(b)
        if (v > (b.radius + limit) ** 2 || !planes.intersectsSphere(sphere)) continue
        if (screen) {
          const { x, y, z } = sphere.center,
            extent = sphere.radius + 0.1
          if (screen.hidden(x, y, z, extent, extent, extent)) continue
        }
        indices[count] = i
        distances[count] = max(0, sqrt(v) - b.radius) / zoom
        count++
      }
    }
  }

  // A tier is [mesh, upper bound in full and compact view,
  //                upper bound from full and compact sun, writer].
  function add(kind, names, material, tiers, { order = 0.054, live = false } = {}) {
    let last = [0, 0, 0, 0]
    for (let tier of tiers) {
      const [g, full, compact = full, light = 0, fastLight = light, write, slots = 128, mat = material] =
        tier
      let high = [full, compact, light, fastLight],
        low = last
      last = high
      const buffers = columns(g, names, slots)
      const o = mesh(buffers.geometry(), mat, order)
      let first = !draws.length
      const data = o.userData
      data.kind = 'parkway-' + kind
      if (!live && (light > low[2] || fastLight > low[3])) {
        data.fixedShade = 'local'
        data.cachePopulation = 24
      }
      data.bays = (eye, fast, view) => {
        if (first) update(eye, view)
        const k = +fast
        let mask = high[k] > low[k] && minimum < high[k] * 2.8 ? 1 : 0
        if (high[k + 2] > low[k + 2] && minimum < min(316, high[k + 2])) {
          if (fast) mask |= 8
          else mask |= U.hasDetail.value ? 6 : 2
        }
        o.layers.mask = mask
      }
      const keep = new Int32Array(zones.length)
      let kept = 0
      function refresh(which) {
        const a = low[which],
          b = high[which]
        let changed = live,
          n = 0
        for (let j = 0; j < count; j++) {
          const d = distances[j]
          if (d < a || d >= b) continue
          const i = indices[j]
          if (keep[n] !== i) changed = true
          keep[n++] = i
        }
        if (!changed && n === kept) return
        kept = n
        buffers.clear()
        for (let i = 0; i < kept; i++) write(zones[keep[i]], buffers.writer)
        buffers.upload(o)
      }
      draws.push({ o, high, refresh })
    }
  }
  const prior = scene.onBeforeRender
  scene.onBeforeRender = function (renderer, root, camera, target) {
    prior.call(this, renderer, root, camera, target)
    const fast = U.fast.value,
      cast = U.casting.value
    const which = +fast + 2 * cast
    let limit = 0
    for (let d of draws) {
      if (!d.o.visible || !d.o.layers.test(camera.layers)) continue
      active.push(d)
      limit = max(limit, d.high[which])
    }
    if (!active.length) return
    planes = cast
      ? !fast && !U.detailCast.value
        ? cascadeCache.bounds
        : shadowBounds(U.sun.value, U.lightGrid.value, U.detailCast.value, fast)
      : frustum
    zoom = cast ? 1 : min(2.7, max(1, 51 / max(6, camera.fov)))
    select(limit * zoom)
    for (let d of active) d.refresh(which)
    active.length = 0
  }
  return { add, zones, groups, draws, fit: () => widen(swath) }
}
function absFar(a, b, r) {
  return a > b + r || a < b - r
}
