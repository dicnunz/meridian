import {
  Matrix4,
  Vector3,
  Vector2,
  WebGLRenderTarget,
  DepthTexture,
  RedFormat,
  UnsignedIntType,
  Frustum,
} from 'three'
import { R, ground } from './land.js'

// Matrices from an eye-relative tangent frame into the light volume of
// a separately anchored camera. Keeping the cylinder rotation is important
// when walking around a block or wrapping through longitude zero.
export function sunProjection(anchor, sun, texel, eye, out) {
  const n = 1 / Math.hypot(sun.x, sun.z),
    rx = -sun.z * n,
    rz = sun.x * n
  const ux = -rz * sun.y,
    uy = rz * sun.x - rx * sun.z,
    uz = rx * sun.y
  const angle = (eye.x - anchor.x) / R,
    c = Math.cos(angle),
    s = Math.sin(angle)
  const x = (R - eye.y) * s,
    y = eye.y - anchor.y + (R - eye.y) * 2 * Math.sin(0.5 * angle) ** 2,
    z = eye.z - anchor.z
  out.set(
    (rx * c) / 96,
    (-rx * s) / 96,
    rz / 96,
    (x * rx + z * rz + texel.x) / 96,
    (ux * c + uy * s) / 96,
    (uy * c - ux * s) / 96,
    uz / 96,
    (x * ux + y * uy + z * uz + texel.y) / 96,
    -(sun.x * c + sun.y * s) / 250,
    (sun.x * s - sun.y * c) / 250,
    -sun.z / 250,
    -(x * sun.x + y * sun.y + z * sun.z) / 250,
    0,
    0,
    0,
    1,
  )
  return x * x + y * y + z * z
}

export function depthBuffer(n) {
  return new WebGLRenderTarget(n, n, {
    format: RedFormat,
    depthTexture: new DepthTexture(n, n, UnsignedIntType),
  })
}
export function sunCache(renderer, scene, camera, U, target) {
  const stone = depthBuffer(target.width)
  const anchor = new Vector3(),
    light = new Vector3(),
    texel = new Vector2(),
    projection = new Matrix4(),
    bounds = new Frustum()
  U.sunProjection = { value: projection }
  U.shadowCache = {
    value: !new URLSearchParams(location.search).has('nocache') && (navigator.deviceMemory || 8) >= 4,
  }
  let valid = false,
    epoch = 0,
    hash = 0
  const fixed = []
  const stats = { uses: 0, updates: 0, uncached: 0, last: 0, borrowed: 0 }
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    valid = false
  })
  function align() {
    anchor.copy(U.eye.value)
    light.copy(U.sun.value)
    texel.set(U.lightGrid.value.x, U.lightGrid.value.y)
    sunProjection(anchor, light, texel, anchor, projection)
    bounds.setFromProjectionMatrix(projection)
  }
  function draw() {
    const time = U.clock.value
    let key = 17,
      faces = 0
    fixed.length = 0
    const observer = U.eye.value
    if (U.shadowCache.value && observer.y - Math.max(0, ground(observer.x, observer.z)) < 219)
      for (const ob of scene.children) {
        if (!ob.visible || !ob.layers.isEnabled(1) || !ob.userData.fixedShade) continue
        const g = ob.geometry
        // Locations of static plants and street props change as their LOD
        // rings move. Re-evaluate after any change to an instance list.
        // A compacted view stream can change while its physical
        // population and the shadowing objects stay the same.
        const count = ob.userData.cachePopulation ?? (g.isInstancedBufferGeometry ? g.instanceCount : 1)
        if (!count) continue
        faces += (count * (g.index?.count || g.attributes.position.count)) / 3
        key = Math.imul(key ^ g.id, 16777619) ^ count
        fixed.push(ob)
      }
    stats.last = Math.round(faces)
    if (faces < 14000) {
      valid = false
      align()
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      stats.uncached++
      return
    }
    const d2 = valid ? sunProjection(anchor, light, texel, U.eye.value, projection) : Infinity
    const rebuild =
      key !== hash ||
      d2 > 9.1 ** 2 ||
      light.dot(U.sun.value) < 0.99999955 ||
      time < epoch ||
      time - epoch > 0.48
    for (const ob of fixed) {
      ob.layers.disable(1)
      ob.layers.enable(4)
    }
    if (rebuild) {
      hash = key
      valid = true
      epoch = time
      align()
      camera.layers.set(4)
      renderer.setRenderTarget(stone)
      renderer.render(scene, camera)
      camera.layers.set(1)
      stats.updates++
    } else {
      bounds.setFromProjectionMatrix(projection)
      stats.uses++
    }
    // One hardware depth blit combines static and live silhouettes with
    // exactly the same comparison rules. No additional fragment sampler.
    renderer.initRenderTarget(target)
    renderer.setRenderTarget(null)
    renderer.copyTextureToTexture(stone.depthTexture, target.depthTexture)
    renderer.setRenderTarget(target)
    const clearing = renderer.autoClear
    renderer.autoClear = false
    renderer.render(scene, camera)
    renderer.autoClear = clearing
    for (const ob of fixed) {
      ob.layers.enable(1)
      ob.layers.disable(4)
    }
  }
  // The static layer still belongs to this cache. Lend it directly to
  // the travelling renderer after a pause, without a copy or re-draw.
  // The combined texture includes live actors and cannot be re-used.
  function borrow(out) {
    if (!valid || !U.shadowCache.value || light.dot(U.sun.value) < 0.999976) return null
    const age = U.clock.value - epoch
    if (age < 0 || age > 48 || sunProjection(anchor, light, texel, U.eye.value, out) > 25 ** 2) return null
    stats.borrowed++
    return stone.depthTexture
  }
  return { draw, bounds, stats, borrow }
}
