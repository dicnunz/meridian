// Test instrumentation only. Playwright passes this function into the isolated page.
export function monitor() {
  const proto = WebGL2RenderingContext.prototype
  const tags = new WeakMap(),
    programs = [],
    shaders = [],
    slow = [],
    gaps = [],
    rates = {},
    put = []
  const log = (window.__renderTrace = { programs, shaders, slow, gaps, rates, put })
  window.__shaderText = []
  let active = -1,
    prev = 0
  const tick = () => performance.now()
  // A driver may defer specialisation until an actual draw. Mark the
  // first draw of each program with a nonblocking completion fence. Poll
  // independently of rAF so a busy compositor cannot hide long gaps.
  const tickets = []
  const nextFence = proto.fenceSync
  let batch = 0
  const started = new Map()
  log.activeCalls = []
  const poll = function () {
    while (tickets.length) {
      const { gl, fence, program } = tickets[0]
      if (gl.isContextLost()) break
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        setTimeout(poll, 33)
        return
      }
      program.retired = f(tick())
      gl.deleteSync(fence)
      tickets.shift()
    }
  }
  const f = (x) => Math.round(x * 10) / 10
  for (let name of [
    'createShader',
    'createProgram',
    'attachShader',
    'shaderSource',
    'compileShader',
    'linkProgram',
    'validateProgram',
    'getProgramParameter',
    'getProgramInfoLog',
    'getShaderInfoLog',
    'getProgramParameter',
    'getUniformLocation',
    'getAttribLocation',
    'getActiveUniform',
    'getActiveAttrib',
    'useProgram',
    'texImage2D',
    'texSubImage2D',
    'texStorage2D',
    'compressedTexImage2D',
    'bufferData',
    'bufferSubData',
    'drawArrays',
    'drawElements',
    'drawElementsInstanced',
    'drawArraysInstanced',
    'generateMipmap',
    'readPixels',
    'fenceSync',
    'clientWaitSync',
    'checkFramebufferStatus',
    'finish',
    'flush',
    'getExtension',
    'getError',
    'getParameter',
  ]) {
    if (rates[name]) continue
    const original = proto[name]
    if (!original) continue
    const a = (rates[name] = [0, 0, 0, 0])
    proto[name] = function (...args) {
      const t = tick()
      if (t - prev > 31) gaps.push([f(prev), f(t), name, active])
      const result = original.apply(this, args)
      const finish = tick(),
        dt = finish - t
      prev = finish
      a[0]++
      a[1] += dt
      if (dt > a[2]) a[2] = dt
      if (dt > 12) slow.push([f(t), f(dt), name, active, tags.get(args[0])?.id ?? -1])
      switch (name) {
        case 'createShader': {
          const record = { id: shaders.length, fragment: args[0] === this.FRAGMENT_SHADER }
          tags.set(result, record)
          shaders.push(record)
          break
        }
        case 'shaderSource': {
          const record = tags.get(args[0])
          record.bytes = args[1].length
          record.tag = args[1]
            .split(/void\s+main\s*\(/)
            .at(-1)
            .slice(0, 202)
            .trim()
            .replace(/\s+/g, ' ')
          window.__shaderText[record.id] = args[1]
          break
        }
        case 'createProgram': {
          const record = { id: programs.length, at: f(t), draws: 0 }
          tags.set(result, record)
          programs.push(record)
          break
        }
        case 'attachShader': {
          const sh = tags.get(args[1])
          tags.get(args[0])[sh.fragment ? 'f' : 'v'] = sh.id
          break
        }
        case 'linkProgram':
          tags.get(args[0]).link = f(t)
          break
        case 'getProgramParameter': {
          const record = tags.get(args[0])
          if (record && result) {
            if (args[1] === this.LINK_STATUS) record.checked ??= f(finish)
            if (args[1] === 37297) record.complete ??= f(finish)
          }
          break
        }
        case 'fenceSync':
          batch++
          break
        case 'useProgram':
          active = tags.get(args[0])?.id ?? -1
          break
        case 'bufferData':
        case 'bufferSubData': {
          const v = args[name === 'bufferData' ? 1 : 2]
          const length = typeof v === 'number' ? v : v?.byteLength || 0
          a[3] += length
          if (length >= 1048576 || dt >= 34)
            put.push([
              f(t),
              active,
              Math.round(length / 1024),
              args[0] === this.ELEMENT_ARRAY_BUFFER ? 1 : 0,
              f(dt),
            ])
          break
        }
        default:
          if (name.startsWith('draw') && active >= 0) {
            const p = programs[active]
            if (started.get(p) !== batch) {
              started.set(p, batch)
              const marked = p.first == null ? p : { id: p.id }
              marked.first = f(t)
              marked.batch = batch
              log.activeCalls.push(marked)
              const fence = nextFence.call(this, this.SYNC_GPU_COMMANDS_COMPLETE, 0)
              if (fence) {
                tickets.push({ gl: this, program: marked, fence })
                if (tickets.length === 1) setTimeout(poll, 33)
              }
            }
            p.last = f(finish)
            p.draws++
          }
      }
      return result
    }
  }
}
