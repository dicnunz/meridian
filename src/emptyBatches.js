// Population lists for streets, trains, gardens and stalls are compacted at
// the start of each pass. Three otherwise uploads every empty tier and links
// its shaders before the instanced draw discovers there is nothing to draw.
// Apply only to leaf nodes, and only for this camera's pass. A sun or mirror
// pass immediately afterwards can use a completely different population.
// A geometry selected in Mesh.onBeforeRender would arrive after Three
// has chosen which attributes to bind. Limit contours to the secondary
// view, and restore originals before the next projection of this scene.
export function omitEmpty(scene, enabled, U) {
  const prepare = scene.onBeforeRender,
    complete = scene.onAfterRender
  const hidden = [],
    objects = [],
    sources = []
  function restore() {
    for (let i = 0; i < hidden.length; i++) hidden[i].visible = true
    hidden.length = 0
    for (let i = 0; i < objects.length; i++) objects[i].geometry = sources[i]
    objects.length = sources.length = 0
  }
  scene.onBeforeRender = function (renderer, root, camera, target) {
    prepare.call(this, renderer, root, camera, target)
    const wide = U && U.casting.value && !U.fast.value && !U.detailCast.value
    const tram = wide && U.tramContours.value
    const mirror = U && U.mirroring.value
    const people = (wide || mirror) && U.crowdContours.value
    if (!enabled.value && !people && !tram) return
    for (let i = 0; i < root.children.length; i++) {
      const o = root.children[i]
      if (!o.visible || !o.layers.test(camera.layers)) continue
      const g = o.geometry
      if (people || tram) {
        const data = o.userData
        const contour =
          (tram && data.tramContour) || (people && (wide || data.glossContour) && data.crowdContour)
        if (contour && contour !== g) {
          objects.push(o)
          sources.push(g)
          o.geometry = contour
        }
      }
      if (!enabled.value) continue
      if (!g?.isInstancedBufferGeometry || g.instanceCount !== 0 || o.children.length) continue
      o.visible = false
      hidden.push(o)
    }
  }
  scene.onAfterRender = function (renderer, root, camera) {
    restore()
    complete.call(this, renderer, root, camera)
  }
  return restore
}
