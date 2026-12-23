import { Group, Mesh, ShaderMaterial, WebGLRenderTarget } from 'three'

// Three's scene-wide compile visits invisible meshes too. On a city block
// those include faraway hangars, the other end of the cylinder, all LODs
// of every sign and the inside of the aircraft. Collect representatives
// after the camera and streamers have positioned their batches.
// The sun and the eye see different sets of instances. A canopy behind
// the camera can project a shadow across the road. Gather these before
// instance compaction removes it, with the actual caster material.
export function shadowPrograms(scene, fast) {
  const sun = new Map()
  for (const o of scene.children) {
    if (!o.visible || !o.geometry || !o.material) continue
    const fixed = o.userData.fixedShade
    const casts = fast ? fixed && (fixed !== 'local' || o.layers.isEnabled(3)) : o.layers.isEnabled(1)
    if (!casts) continue
    const base = o.userData.complete
    const m = base?.caster || (!fast && base)
    if (m && !sun.has(m)) sun.set(m, o.geometry)
  }
  return sun
}
export function gatherEye(scene, view, data) {
  for (const o of scene.children) {
    if (!o.visible || !o.geometry || !o.material || !o.layers.isEnabled(0)) continue
    const g = o.geometry
    if (!g.isInstancedBufferGeometry || g.instanceCount) {
      view.set(o.material, g)
      if (data) data.add(g)
    }
  }
  return view
}
// The normal pass removes empty batches before gatherEye. Survey
// transient emitters while the camera's masks are still intact. A drop
// or a breath can start between this survey and the first draw.
export function incomingPrograms(scene) {
  const view = new Map()
  for (const o of scene.children) {
    if (o.userData.primeTransient && o.visible && o.layers.isEnabled(0))
      view.set(o.material, o.geometry)
  }
  return view
}
export function visiblePrograms(scene, fast, sun = shadowPrograms(scene, fast), data, view = new Map()) {
  return { view: gatherEye(scene, view, data), sun }
}

// Keep the real world attached to its scene. Compile a one-object sample
// for each material, using the same output colour space and depth scheme as
// the upcoming pass. The scratch target contains no city or shadow data.
export function queuePrograms(renderer, camera, lists, inverse, motionTarget, scratch = null) {
  const before = renderer.getRenderTarget()
  const depth = renderer.state.buffers.depth
  const reversed = depth.getReversed()
  const target = scratch || new WebGLRenderTarget(1, 1, { depthBuffer: false })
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
    if (!scratch) target.dispose()
  }
  if (!scratch) renderer.getContext().flush()
  return jobs
}

// Approaching a mooring or a parked vehicle can reveal a whole set
// of materials on one frame. With parallel linking, start one job per
// submitted scene in the lead-up to boarding. A first draw can always
// overtake this queue. Never wait for completion or walk the uniform
// list here, since both can drain the GPU's queue on a moving frame.
export function entryPrograms(renderer, camera, inverse) {
  const queued = new WeakSet()
  const waiting = []
  // Three keys variants on actual vertex attributes, including position
  // and normal. An empty placeholder cannot warm a real mesh. WebGL
  // backing for the small colour target is lazy and shared across jobs.
  const scratch = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  function offer(object, material = object.userData.complete, sun = false) {
    if (!material || queued.has(material)) return
    queued.add(material)
    const geometry = object.geometry
    waiting.push({ material, geometry, sun, fast: false })
    if (!sun && material.economy)
      waiting.push({ material: material.economy, geometry, sun: false, fast: true })
  }
  function submit(fast, offscreen) {
    while (waiting.length) {
      let i = waiting.findIndex((w) => w.fast === fast && !w.sun)
      if (i < 0) i = 0
      const [job] = waiting.splice(i, 1)
      const m = job.material
      // A real view (including an entry during streaming) always wins.
      // Never replace the active variant on an in-use material.
      if (renderer.properties.get(m).currentProgram?.program) continue
      const list = { fast: job.fast, sun: new Map(), view: new Map() }
      const pass = job.sun ? list.sun : list.view
      pass.set(m, job.geometry)
      queuePrograms(renderer, camera, [list], inverse, offscreen, scratch)
      return m
    }
  }
  // Allocate once alongside the first view. Recreating the framebuffer
  // on a moving frame would introduce its own driver synchronisation.
  return { offer, submit, prepare: () => renderer.initRenderTarget(scratch) }
}

export async function preflight(renderer, camera, lists, inverse, motionTarget) {
  const jobs = queuePrograms(renderer, camera, lists, inverse, motionTarget)
  // Asking for attribute and sampler locations in the middle of the
  // first draw also synchronises with all earlier draws. Complete those
  // queries before the first batch starts. Check the tail of the queue
  // before asking for any logs. A synchronous query on the first program
  // can otherwise stall until all the subsequent commands have completed.
  const next = () => new Promise(requestAnimationFrame)
  const gl = renderer.getContext()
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

// A buffer uploaded halfway through a long queue can force the main
// thread to wait for every earlier draw. Bind the first geometry while
// the queue is still short, ahead of the first visible frame. Three
// registers indices at binding time and attributes at projection time.
// Use a zero-element range, so this causes no raster work or reads of
// the world uniforms. Preserve dynamic draw ranges across the operation.
export function bindScene(renderer, camera, geometries) {
  if (!geometries.size) return
  const samples = new Group()
  const blank = new ShaderMaterial({
    vertexShader: 'void main(){gl_Position=vec4(0.,0.,0.,1.);}',
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    colorWrite: false,
    depthWrite: false,
  })
  const undo = []
  const previous = renderer.getRenderTarget()
  const target = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  const sort = renderer.sortObjects
  try {
    for (const g of geometries) {
      if (g.isInstancedBufferGeometry && !g.instanceCount) continue
      const o = new Mesh(g, blank)
      o.frustumCulled = false
      samples.add(o)
      undo.push([g, g.drawRange.start, g.drawRange.count])
      g.setDrawRange(0, 0)
    }
    renderer.setRenderTarget(target)
    renderer.sortObjects = false
    renderer.render(samples, camera)
  } finally {
    renderer.sortObjects = sort
    renderer.setRenderTarget(previous)
    for (const [g, start, count] of undo) g.setDrawRange(start, count)
    blank.dispose()
    target.dispose()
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
