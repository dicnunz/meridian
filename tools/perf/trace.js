// Use with Playwright page.addInitScript(installTrace,{gl:false}) on an
// isolated QA page. No imports or timers in the game build.
export function installTrace({ gl = false, capacity = 90000 } = {}, root = window) {
  if (root !== root.top || root.__meridianFrameTrace) return
  const now = () => root.performance.now()
  const start = now(),
    doc = root.document
  const frames = [],
    marks = [],
    visibility = [],
    losses = [],
    tasks = [],
    restore = []
  let current = '',
    epoch = 0,
    previous = -1,
    at = 0,
    hidden = false,
    overflow = false
  let firstTick = null,
    raf = 0,
    observed = null,
    wrapped = 0
  let draws = 0,
    triangles = 0,
    uploads = 0,
    bytes = 0,
    links = 0,
    queries = 0
  const cap = Math.min(250000, Math.max(32, Math.floor(capacity) || 90000))

  function recordVisibility() {
    visibility.push({ at: now() - start, hidden: !!doc.hidden })
    epoch++
  }
  function lost() {
    losses.push(now() - start)
  }
  doc.addEventListener('visibilitychange', recordVisibility, true)
  doc.addEventListener('webglcontextlost', lost, true)
  restore.push(() => doc.removeEventListener('visibilitychange', recordVisibility, true))
  restore.push(() => doc.removeEventListener('webglcontextlost', lost, true))

  function task(list) {
    for (const entry of list) {
      if (tasks.length >= 4096) break
      tasks.push({ at: entry.startTime - start, ms: entry.duration })
    }
  }
  if (root.PerformanceObserver?.supportedEntryTypes?.includes('longtask')) {
    observed = new root.PerformanceObserver((list) => task(list.getEntries()))
    observed.observe({ type: 'longtask', buffered: false })
  }

  function countDraw(mode, count, instances) {
    draws++
    const n = mode === 4 ? Math.floor(count / 3) : mode === 5 || mode === 6 ? Math.max(0, count - 2) : 0
    triangles += n * instances
  }
  function buffer(data, offset = 0, length = 0) {
    uploads++
    if (typeof data === 'number') {
      bytes += Math.max(0, data)
    } else if (data?.byteLength) {
      const stride = data.BYTES_PER_ELEMENT || 1
      const size = Math.max(0, data.byteLength - offset * stride)
      bytes += length ? Math.min(size, length * stride) : size
    }
  }
  // Optional second pass for call counts. Keep the uninstrumented run as
  // the source of the timing numbers. This never waits for a GPU result.
  if (gl) {
    for (const C of [root.WebGLRenderingContext, root.WebGL2RenderingContext]) {
      if (!C) continue
      const proto = C.prototype
      function wrap(name, inspect) {
        const descriptor = Object.getOwnPropertyDescriptor(proto, name)
        if (typeof descriptor?.value !== 'function' || !descriptor.writable) return
        const fn = descriptor.value
        function hooked() {
          const result = Reflect.apply(fn, this, arguments)
          inspect(arguments)
          return result
        }
        Object.defineProperty(proto, name, { ...descriptor, value: hooked })
        restore.push(() => {
          if (proto[name] === hooked) Object.defineProperty(proto, name, descriptor)
        })
        wrapped++
      }
      wrap('drawArrays', (a) => countDraw(a[0], a[2], 1))
      wrap('drawElements', (a) => countDraw(a[0], a[1], 1))
      wrap('drawArraysInstanced', (a) => countDraw(a[0], a[2], a[3]))
      wrap('drawElementsInstanced', (a) => countDraw(a[0], a[1], a[4]))
      wrap('bufferData', (a) => buffer(a[1], a[3], a[4]))
      wrap('bufferSubData', (a) => buffer(a[2], a[3], a[4]))
      for (const name of [
        'texImage2D',
        'texImage3D',
        'texSubImage2D',
        'texSubImage3D',
        'compressedTexImage2D',
        'compressedTexSubImage2D',
      ]) {
        wrap(name, () => uploads++)
      }
      wrap('linkProgram', () => links++)
      for (const name of [
        'readPixels',
        'getParameter',
        'getProgramParameter',
        'getShaderParameter',
        'finish',
      ]) {
        wrap(name, () => queries++)
      }
    }
  }

  function tick(stamp) {
    const time = stamp - start
    if (firstTick === null) firstTick = time
    if (current && epoch === previous) {
      if (frames.length >= cap) overflow = true
      else {
        const item = { section: current, at: time, dt: time - at, hidden: hidden || !!doc.hidden }
        if (gl) Object.assign(item, { draws, triangles, uploads, bytes, links, queries })
        frames.push(item)
      }
    }
    at = time
    hidden = !!doc.hidden
    previous = epoch
    draws = triangles = uploads = bytes = links = queries = 0
    raf = root.requestAnimationFrame(tick)
  }
  function mark(name = '') {
    if (typeof name !== 'string' || name.length > 120) throw Error('Invalid name')
    marks.push({ name, at: now() - start })
    epoch++
    current = name
    return marks.length
  }
  function finish() {
    root.cancelAnimationFrame(raf)
    if (observed) {
      task(observed.takeRecords())
      observed.disconnect()
    }
    while (restore.length) restore.pop()()
    delete root.__meridianFrameTrace
    return {
      frames,
      marks,
      visibility,
      losses,
      tasks,
      gl,
      wrapped,
      firstTick,
      elapsed: now() - start,
      truncated: overflow,
    }
  }
  Object.defineProperty(root, '__meridianFrameTrace', { configurable: true, value: { mark, finish } })
  raf = root.requestAnimationFrame(tick)
}
