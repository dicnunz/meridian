import * as T from 'three'
import { inBorough, inGarden } from '../../bell/survey.js'

// A shop is the first place that needs the stockist's ink plates and
// three new pairs of shaders. Split these jobs across slack frames on
// the way from a corner or the station, before a door has to move.
export function firstVisit(renderer, library, uniforms, workshop) {
  const programs = new Set()
  const todo = []
  let started = false,
    running = false,
    complete = 0
  const state = { entries: [], parallel: renderer.extensions.has('KHR_parallel_shader_compile') }
  function later() {
    if (!todo.length) {
      running = false
      return
    }
    running = true
    if ('requestIdleCallback' in globalThis) requestIdleCallback(work, { timeout: 460 })
    else requestAnimationFrame(() => work())
  }
  function work(deadline) {
    if (deadline && !deadline.didTimeout && deadline.timeRemaining() < 1.1) return later()
    if (renderer.getContext().isContextLost()) {
      started = false
      programs.clear()
      todo.length = 0
      running = false
      return
    }
    const [name, job] = todo.shift()
    const t = performance.now()
    try {
      const task = job()
      const entry = { name, cpu: performance.now() - t }
      state.entries.push(entry)
      // Let the driver finish the queue off the animation thread.
      Promise.resolve(task)
        .then(() => {
          entry.ready = performance.now() - t
          complete++
        })
        .catch(() => {
          entry.skipped = true
        })
    } catch {
      // The normal WebGL draw path can still create the program when needed.
      state.entries.push({ name, skipped: true })
    }
    later()
  }
  function build(m, offscreen) {
    const g = new T.BufferGeometry()
    const set = new T.Scene()
    const target = offscreen ? new T.WebGLRenderTarget(1, 1, { depthBuffer: false }) : null
    const previous = renderer.getRenderTarget()
    try {
      set.add(new T.Mesh(g, m))
      renderer.setRenderTarget(target)
      return renderer.compileAsync(set, new T.PerspectiveCamera())
    } finally {
      renderer.setRenderTarget(previous)
      target?.dispose()
      g.dispose()
    }
  }
  function step(p, fast) {
    const offscreen = !fast || uniforms.volume.value > 0
    const batch = fast ? (offscreen ? 'film' : 'direct') : 'full'
    if (programs.has(batch)) return
    if (p.mode !== 'walk' || p.y > 56 || !inBorough(p.x, p.z) || inGarden(p.x, p.z, -8)) return
    programs.add(batch)
    if (!started) {
      started = true
      todo.push(
        ['joinery', workshop.install],
        ['printer', () => renderer.initTexture(uniforms.printer.value)],
      )
    }
    // With no parallel support a speculative link can stall the main
    // thread for longer than the intended whole frame. Compile on demand.
    if (state.parallel)
      for (let [name, m] of Object.entries(library))
        todo.push([batch + '-' + name, () => build(fast ? m.economy : m, offscreen)])
    if (!running) later()
  }
  return { step, status: () => ({ ...state, complete }) }
}
