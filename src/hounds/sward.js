import { bentGrass, pressureSize } from './pressed.js'
import * as T from 'three'
import { shader, mesh } from '../render.js'
import { lawnBed, bedCapacity, flowerCapacity, turfStride } from './turf.js'
import { sprig } from './sprigs.js'
import { thatch } from './thatch.js'
import { meadowPace } from './pacing.js'
import { turfVertex, turfFragment, bedVertex, bedFragment } from './canopy.js'

const { hypot, min, max, sin, cos } = Math
const skipShadow = { mask: 'void main(){ gl_FragColor=vec4(1.); }' }

function meadowMesh(geometry, mat) {
  const obj = mesh(geometry, mat, 1)
  obj.frustumCulled = false
  obj.castShadow = false
  obj.visible = false
  return obj
}

function clumps(mat, bloom) {
  const src = sprig(bloom)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(src.position, 3))
  g.setAttribute('ink', new T.BufferAttribute(src.ink, 4))
  g.setIndex(src.index)
  const data = new Float32Array(turfStride * (bloom ? flowerCapacity : bedCapacity))
  const packed = new T.InstancedInterleavedBuffer(data, turfStride, 1)
  packed.setUsage(T.DynamicDrawUsage)
  for (const [attribute, offset] of [
    ['planting', 0],
    ['curl', 4],
    ['pigment', 8],
  ]) {
    g.setAttribute(attribute, new T.InterleavedBufferAttribute(packed, 4, offset))
  }
  g.instanceCount = 0
  let detail = null,
    blades = null
  if (!bloom) {
    // Share the attributes and the same GPU buffer. The close mesh reads
    // only the prefix, which contains the silhouette leaves inside two metres.
    detail = new T.InstancedBufferGeometry()
    detail.setIndex(src.index)
    for (const [key, attr] of Object.entries(g.attributes)) detail.setAttribute(key, attr)
    detail.instanceCount = 0
    blades = meadowMesh(detail, mat)
    g.setDrawRange(45, src.index.length - 45)
  }
  function refresh(n, coarse, ribbons = 0) {
    g.instanceCount = n
    if (detail) {
      const skip = coarse ? 27 : 0
      detail.setDrawRange(skip, 45 - skip)
      detail.instanceCount = ribbons
    }
    packed.clearUpdateRanges?.()
    if (n) packed.addUpdateRange?.(0, n * turfStride)
    packed.needsUpdate = true
  }
  return { data, refresh, blades, object: meadowMesh(g, mat) }
}

function underlay(bed, mat) {
  const { position, index } = bed.ground
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setIndex(index)
  return meadowMesh(g, mat)
}

function graphics(paint) {
  const image = new T.DataTexture(new Uint8Array(4), 1, 1, T.RGBAFormat)
  image.needsUpdate = true
  const traces = bentGrass()
  const footprint = new T.DataTexture(traces.mask, pressureSize, pressureSize, T.RedFormat)
  footprint.minFilter = footprint.magFilter = T.LinearFilter
  footprint.needsUpdate = true
  const settings = {
    grassTrail: { value: footprint },
    lawnView: { value: new T.Vector4() },
    lawnTracks: { value: new T.Vector4() },
    lawnActor: { value: new T.Vector4() },
    meadowMap: { value: image },
  }
  const vegetation = shader(turfVertex, turfFragment, skipShadow)
  // The wash between clumps is a decal. Both quality levels must
  // blend it over the actual turf, including during a scale transition.
  const earth = shader(bedVertex, bedFragment, {
    ...skipShadow,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  Object.assign(vegetation.uniforms, settings)
  Object.assign(earth.uniforms, settings)
  const tufts = clumps(vegetation, false),
    herbs = clumps(vegetation, true)
  let uploaded = false
  function texture() {
    if (uploaded || !paint.ready) return
    const map = new T.DataTexture(new Uint8Array(paint.pixels.buffer), paint.size, paint.size, T.RGBAFormat)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.generateMipmaps = true
    map.minFilter = T.LinearMipmapLinearFilter
    map.magFilter = T.LinearFilter
    map.anisotropy = 4
    map.needsUpdate = true
    image.dispose()
    settings.meadowMap.value = map
    uploaded = true
  }
  return { tufts, herbs, earth, settings, texture, traces, footprint }
}

// One small batch of camera-local plants is enough for all three lawns.
// Stay off the loading path. Warm cells closest to the eye first, including
// when fast travel arrives directly over a field.
export function keepLawns({ still = false, clock = () => performance.now() } = {}) {
  const lawns = new WeakMap()
  const pacing = meadowPace()
  let active,
    paint,
    gfx,
    paintStart = null
  function hide() {
    if (!active) return
    if (active.ground) active.ground.visible = false
    gfx.tufts.object.visible = false
    gfx.tufts.blades.visible = false
    gfx.herbs.object.visible = false
    active = null
  }

  return function tick(plots, eye, p, t, coarse, dog) {
    let field,
      dist = 630
    for (const sector of plots) {
      const delta = hypot(eye.x - sector.X, eye.z - sector.Z)
      if (delta < dist) {
        field = sector
        dist = delta
      }
    }
    if (!field) return hide()
    if (!still) pacing.observe(clock(), !!coarse, dist < field.r + 9)
    const quality = still ? (coarse ? 0.683 : 1) : pacing.scale
    const bank = still ? quality : pacing.bank
    const x = eye.x - field.X,
      z = eye.z - field.Z
    // Prepare the shared texture on the approach, even away from the lawn.
    paint ??= thatch()
    if (dist >= 109) {
      if (!paint.ready && !still) {
        const until = clock() + min(0.49, pacing.budget)
        let n = 0
        while (!paint.slice() && ++n < 12 && clock() < until) {}
      }
      return hide()
    }
    let patch = lawns.get(field)
    if (!patch) {
      patch = { bed: lawnBed(field), ground: null, started: null }
      lawns.set(field, patch)
    }
    const { bed } = patch
    const high = eye.y - bed.base
    const close = dist < field.r + 8.6 && high < 9.3 && high > -0.9
    if (still && close) {
      bed.warm(x, z, bed.cells)
      paint.step(128)
    } else if (bed.missing || !paint.ready) {
      const until = clock() + pacing.budget
      let shares = 0
      do {
        if (bed.missing && (paint.ready || shares % 3 !== 2)) bed.slice(x, z)
        else paint.slice()
      } while (++shares < 18 && clock() < until && (bed.missing || !paint.ready))
    }
    if (!close) return hide()

    if (!gfx) gfx = graphics(paint)
    const { tufts, herbs, earth, settings } = gfx
    const switchField = active !== patch
    if (switchField) {
      hide()
      active = patch
      patch.started = t
    }
    const fade = (dt) => (still ? 1 : min(1, max(0, dt * 1.86)))
    if (paint.ready && paintStart === null) paintStart = t
    const material = paint.ready ? fade(t - paintStart) : 0
    gfx.texture()
    if (!patch.ground && !bed.missing) patch.ground = underlay(bed, earth)
    if (bed.collect(x, z, coarse, tufts.data, herbs.data, switchField, high, bank)) {
      tufts.refresh(bed.tufts, coarse, bed.ribbons)
      herbs.refresh(bed.flowers, coarse)
    }
    settings.lawnView.value.set(field.r, quality, material, fade(t - patch.started))
    settings.lawnTracks.value.set(p.x - field.X, p.z - field.Z, p.storm || 0, t)
    const who = dog ?? field.wait
    settings.lawnActor.value.set(who.x - field.X, who.z - field.Z, sin(who.yaw), cos(who.yaw))
    const walker = p.mode === 'walk' && !p.deck && Math.abs(p.y - bed.base - 1.72) < 1.53 ? p : null
    if (gfx.traces.update(field, t, walker, who)) gfx.footprint.needsUpdate = true
    function place(o, visible) {
      o.visible = visible
      o.userData.rigidRadius = field.r + 1.7
      o.position.set(field.X, bed.base, field.Z)
    }
    place(tufts.object, bed.tufts > 0 && material > 0)
    place(tufts.blades, bed.ribbons > 0)
    place(herbs.object, bed.flowers > 0)
    if (patch.ground) place(patch.ground, material > 0)
  }
}
