import { Group, Mesh, WebGLRenderTarget } from 'three'

// Three's scene-wide compile visits invisible meshes too. On a city block
// those include faraway hangars, the other end of the cylinder, all LODs
// of every sign and the inside of the aircraft. Collect representatives
// only after the camera, streamers and compact instance lists have run.
export function visiblePrograms(scene, fast) {
  const view = new Map(),
    sun = new Map()
  for (const o of scene.children) {
    if (!o.visible || !o.geometry || !o.material) continue
    const g = o.geometry
    if (o.layers.isEnabled(0) && (!g.isInstancedBufferGeometry || g.instanceCount)) view.set(o.material, g)
    const fixed = o.userData.fixedShade
    const casts = fast ? fixed && (fixed !== 'local' || o.layers.isEnabled(3)) : o.layers.isEnabled(1)
    if (casts) {
      const base = o.userData.complete
      const m = base?.caster || (!fast && base)
      if (m && !sun.has(m)) sun.set(m, g)
    }
  }
  return { view, sun }
}

// Keep the real world attached to its scene. Compile a one-object sample
// for each material, using the same output colour space and depth scheme as
// the upcoming pass. The scratch target contains no city or shadow data.
export async function preflight(renderer, camera, lists, inverse, motionTarget) {
  const before = renderer.getRenderTarget()
  const depth = renderer.state.buffers.depth
  const reversed = depth.getReversed()
  const target = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  const jobs = new Map()
  function request(set, offscreen, flip = false) {
    if (!set.size) return
    const sample = new Group()
    for (const [m, g] of set) sample.add(new Mesh(g, m))
    renderer.setRenderTarget(offscreen ? target : null)
    if (inverse) depth.setReversed(flip)
    for (const material of renderer.compile(sample, camera)) {
      const program = renderer.properties.get(material).currentProgram
      if (program) jobs.set(program, material)
    }
  }
  try {
    for (const { view, sun, fast, display } of lists) {
      request(sun, true)
      request(view, !display && (!fast || motionTarget), !display && !fast && inverse)
    }
  } finally {
    if (inverse) depth.setReversed(reversed)
    renderer.setRenderTarget(before)
    target.dispose()
  }
  // Asking for attribute and sampler locations in the middle of the
  // first draw also synchronises with all earlier draws. Complete those
  // queries before the first batch starts. Check the tail of the queue
  // before asking for any logs. A synchronous query on the first program
  // can otherwise stall until all the subsequent commands have completed.
  const next = () => new Promise(requestAnimationFrame)
  const gl = renderer.getContext()
  gl.flush()
  const submitted = performance.now()
  for (const program of Array.from(jobs.keys()).reverse()) {
    while (program.program && !program.isReady()) {
      if (gl.isContextLost() || performance.now() - submitted > 45000) return
      await next()
    }
  }
  let start = performance.now()
  const maps = new Set()
  for (const [program, material] of jobs) {
    if (!program.program || gl.isContextLost()) continue
    for (const { id } of program.getUniforms().seq) {
      const map = material.uniforms?.[id]?.value
      if (
        map?.isTexture &&
        !map.isRenderTargetTexture &&
        !map.isDepthTexture &&
        map.image?.width &&
        map.image?.height
      )
        maps.add(map)
    }
    if (performance.now() - start > 12) {
      await next()
      start = performance.now()
    }
  }
  for (const map of maps) {
    if (gl.isContextLost()) return
    renderer.initTexture(map)
    if (performance.now() - start > 12) {
      await next()
      start = performance.now()
    }
  }
}

// The first submitted frame can still sit behind driver specialisation and
// resource uploads. Keep input and the loader alive until the frame has
// really left that queue. Never make this a per-frame barrier.
export async function framePresented(renderer) {
  const gl = renderer.getContext()
  if (gl.isContextLost()) return
  const ticket = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!ticket) return
  const start = performance.now()
  try {
    gl.flush()
    while (!gl.isContextLost() && performance.now() - start < 90000) {
      await new Promise(requestAnimationFrame)
      if (gl.clientWaitSync(ticket, 0, 0) !== gl.TIMEOUT_EXPIRED) break
    }
  } finally {
    if (!gl.isContextLost()) gl.deleteSync(ticket)
  }
}
