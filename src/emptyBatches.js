// Population lists for streets, trains, gardens and stalls are compacted at
// the start of each pass. Three otherwise uploads every empty tier and links
// its shaders before the instanced draw discovers there is nothing to draw.
// Apply only to leaf nodes, and only for this camera's pass. A sun or mirror
// pass immediately afterwards can use a completely different population.
export function omitEmpty(scene, enabled) {
  const prepare = scene.onBeforeRender,
    complete = scene.onAfterRender
  const hidden = []
  function restore() {
    for (let i = 0; i < hidden.length; i++) hidden[i].visible = true
    hidden.length = 0
  }
  scene.onBeforeRender = function (renderer, root, camera, target) {
    prepare.call(this, renderer, root, camera, target)
    if (!enabled.value) return
    for (let i = 0; i < root.children.length; i++) {
      const o = root.children[i]
      if (!o.visible || !o.layers.test(camera.layers)) continue
      const g = o.geometry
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
