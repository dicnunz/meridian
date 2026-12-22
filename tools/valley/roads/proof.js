// First verify the actual WebGL program at survey points, independent
// of the terrain LOD rings. Keep the network and all pixels local.
import { chromium } from 'playwright'
import { launchOptions } from '../../chromium.js'
import { crossings } from '../../../src/roads/tarmac.js'
import { roadBook, locScale } from '../../../src/roads/book.js'
import { C, L, stepX, stepZ, uAt, vAt, wrapDelta } from '../../../src/roads/frame.js'
import { distance } from '../../../src/roads/tiles.js'
import { rule } from '../../../src/roads/priority.js'
import { station, atStation, metre } from '../../../src/roads/chain.js'
import { roadHeight } from '../../../src/roads/grade.js'
import { streets } from '../../../src/roads/state.js'
import { surveyImage } from '../../encode.js'
import { setHeightMap, raw, rng } from '../../../src/land.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { abs, min, max } = Math
setHeightMap(surveyImage().rgba)
const net = streets()
const atlas = roadBook(net)
const size = +(process.argv[2] || 512)
const input = new Float32Array(size * size * 4)
const truth = new Float32Array(size * size * 2)
const r = rng(1674)
let used = 0
function probe(x, z) {
  const j = used++ * 4
  input[j] = x
  input[j + 1] = z
  const a = input[j],
    b = input[j + 1]
  const h = (input[j + 2] = raw(a, b))
  const y = roadHeight(net, a, b, h)
  const d = distance(net, a, b, 36)
  truth[j >> 1] = d
  truth[(j >> 1) + 1] = y
}
// Place a separate bank of probes in both directions at every
// unsignalled yield line. On the approach, the teeth must face the
// driver and the opposite lane must receive no yielding stencil.
const markings = []
if (process.argv.includes('--priority')) {
  for (let e of net.edges)
    for (let [node, sign] of [
      [e.a, -1],
      [e.b, 1],
    ]) {
      const a = rule(node, e)
      if (!a) continue
      for (let side of [-3.763, -2.074, -0.331, 0.43, 2.08, 3.742]) {
        for (const ds of [0, 3.63]) {
          const s = a.line + ds,
            p = metre(e, sign > 0 ? e.length - s : s, sign * side)
          if (used >= input.length / 4) throw Error('Increase probe texture')
          markings.push([e.id, side, ds, a.through ? -1 : 1])
          probe(p.x + Math.sign(side) * C, p.z)
          input[(used - 1) * 4 + 3] = 1
        }
      }
    }
}
import { survey, ribbonPaving } from '../../../src/ribbon/survey.js'
const landings = new Map()
if (process.argv.includes('--walk')) {
  const { walk } = survey()
  for (const line of walk.segments) {
    const e = net.edges[line.edge],
      w = line.side
    for (const s of [
      line.from - 0.26,
      line.from + 0.26,
      line.to - 0.26,
      line.to + 0.26,
      line.from + (line.to - line.from) * 0.35,
      line.from + (line.to - line.from) * 0.81,
    ]) {
      for (const u of [-6.6, 5.05, 6.4, 7.74]) {
        const p = metre(e, s, w * u)
        if (used >= size * size) throw Error('Increase probe texture')
        probe(p.x + ((used % 3) - 1) * C, p.z)
        const j = (used - 1) * 4
        input[j + 3] = -1
        const track = ribbonPaving(input[j], input[j + 1])
        landings.set(used - 1, { track, edge: e.id, s, w, u })
      }
    }
  }
  console.log(walk.stats, walk.layout, landings.size)
}
const hill = net.edges.find((e) => e.f.fine)
// An ordinary knot is measured relative to its cell using a signed
// 16-bit local displacement. Check every knot the projection can
// read from each cell, especially across the steep Haven bends.
function atlasBounds({ tiles, edges }) {
  let worst = [0, 0]
  for (const cell of tiles.cells) {
    const head = tiles.heads[cell],
      base = head & 0xffffff,
      n = head >>> 24
    const cx = ((cell & 1023) - 511.5) * stepX,
      z = ((cell >> 10) - 511.5) * stepZ
    for (let k = base; k < base + n; k++) {
      const e = edges[tiles.spans[k]],
        { f, lo, hi } = e
      const x = e.ox + wrapDelta(cx - e.ox),
        u = uAt(f, x, z),
        v = vAt(f, x, z)
      const t = 0.5 * (stepX * abs(f.ux) + stepZ * abs(f.uz)) + (f.fine ? 36.52 : 48)
      const a = Math.floor(max(lo, u - t) / f.h),
        b = Math.ceil(min(hi, u + t) / f.h)
      const mode = f.fine ? 1 : 0
      for (let h = a; h <= b; h++) {
        const ordinate = e.values[h - e.left]
        worst[mode] = max(worst[mode], abs(ordinate - v))
      }
    }
  }
  console.log('atlas range (m)', worst)
  for (let i of [0, 1]) assert((worst[i] * locScale) / (1 + i) < 32767)
}
if (process.argv.includes('--ridge')) {
  atlasBounds(net)
  for (let loop of [-1, 0, 1]) probe(-94.94999694824219 + C * loop, -25443.830078125)
  const count = Math.floor(0.483 * size * size)
  for (let i = 0; i < count; i++) {
    if (i % 2 === 0) probe((r() - 0.5) * 590 + ((i % 3) - 1) * C, -25479 + (r() - 0.5) * 403)
    else {
      const p = atStation(hill, -25479 + (r() - 0.5) * 403, (r() - 0.5) * 88)
      probe(p.x + ((i % 3) - 1) * C, p.z)
    }
  }
  if (used >= size * size) throw Error('Increase probe texture')
}
for (let i = used; i < size * size; i++) {
  if (i % 13 === 2) {
    probe(C * (r() - 0.5), L * (r() - 0.5))
    continue
  }
  const e = i % 5 ? net.edges[i % net.edges.length] : hill
  const s = i % 7 === 0 ? 0 : i % 7 === 1 ? e.length : i % 7 === 3 ? e.length - 38 * r() : e.length * r()
  const offset = (r() - 0.5) * (i % 4 === 1 ? 74 : i % 4 === 2 ? 35 : 11)
  const p = atStation(e, station(e, s), offset)
  probe(p.x + ((i % 3) - 1) * C, p.z)
}
process.env.MERIDIAN_MESA ??= '1'
const flags = launchOptions()
flags.args = flags.args.filter((a) => !['--no-sandbox', '--disable-dev-shm-usage'].includes(a))
if (flags.env) flags.env.MESA_SHADER_CACHE_MAX_SIZE = '120M'
const browser = await chromium.launch(flags)
try {
  const page = await browser.newPage()
  let received
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Meridian</title>' })
    if (path === '/record') {
      received = route.request().postDataBuffer()
      return route.fulfill({ body: 'ok' })
    }
    if (path === '/atlas' || path === '/input')
      return route.fulfill({
        contentType: 'application/octet-stream',
        body: Buffer.from((path === '/atlas' ? atlas : input).buffer),
      })
    return route.abort()
  })
  await page.goto('http://127.0.0.1:41414/')
  const results = await page.evaluate(
    async ({ crossings, size }) => {
      const gl = document.createElement('canvas').getContext('webgl2')
      if (!gl || !gl.getExtension('EXT_color_buffer_float'))
        throw Error('WebGL2 floating point surface unavailable')
      const program = gl.createProgram()
      function compile(kind, text) {
        const object = gl.createShader(kind)
        gl.shaderSource(object, text)
        gl.compileShader(object)
        if (!gl.getShaderParameter(object, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(object))
        gl.attachShader(program, object)
      }
      compile(
        gl.VERTEX_SHADER,
        '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}',
      )
      compile(
        gl.FRAGMENT_SHADER,
        '#version 300 es\nprecision highp float;precision highp int;\n' +
          crossings +
          '\nuniform highp sampler2D testPoints;out vec4 answer;void main(){vec4 p=texelFetch(testPoints,ivec2(gl_FragCoord.xy),0);vec2 g=pavement(p.xy);answer=p.w>0.?giveWay:vec4(g,embankment(p.xy,p.z),p.w<0.?walkStation.y:1.);}',
      )
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
      gl.useProgram(program)
      function texture(side, data, at, uniform = '') {
        gl.activeTexture(gl.TEXTURE0 + at)
        const tex = gl.createTexture(),
          target = gl.TEXTURE_2D
        gl.bindTexture(target, tex)
        gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
        gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
        const floating = at > 0
        gl.texImage2D(
          target,
          0,
          floating ? gl.RGBA32F : gl.RGBA8,
          side,
          side,
          0,
          gl.RGBA,
          floating ? gl.FLOAT : gl.UNSIGNED_BYTE,
          data,
        )
        if (uniform) gl.uniform1i(gl.getUniformLocation(program, uniform), at)
        return tex
      }
      const [ar, p] = await Promise.all(
        ['/atlas', '/input'].map((path) => fetch(path).then((v) => v.arrayBuffer())),
      )
      texture(2048, new Uint8Array(ar), 0, 'towns')
      texture(size, new Float32Array(p), 1, 'testPoints')
      const fbo = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture(size, null, 2),
        0,
      )
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('target')
      gl.viewport(0, 0, size, size)
      const a = performance.now()
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      const out = new Float32Array(size * size * 4)
      gl.readPixels(0, 0, size, size, gl.RGBA, gl.FLOAT, out)
      const time = performance.now() - a
      const error = gl.getError()
      if (error) throw Error('GL ' + error)
      await fetch('/record', { method: 'POST', body: out })
      return { time }
    },
    { crossings, size },
  )
  const heights = [],
    offsets = [],
    errs = []
  const gpu = new Float32Array(received.buffer, received.byteOffset, input.length)
  const misprint = []
  for (let i = 0; i < markings.length; i++) {
    const j = 4 * i
    const [edge, side, ds, direction] = markings[i]
    const dx = abs(gpu[j] - side),
      dz = abs(gpu[j + 1] - ds)
    if (!(dx < 0.038 && dz < 0.194 && direction === gpu[j + 3] && gpu[j + 2] >= 0))
      errs.push([i, edge, side, ds, direction, ...gpu.slice(j, j + 4)])
    misprint.push(dz)
  }
  for (let i = markings.length; i < used; i++) {
    const j = 4 * i,
      dx = abs(gpu[j]),
      dz = abs(gpu[j + 1])
    const dy = abs(gpu[j + 2] - truth[i * 2 + 1])
    const d = abs(min(dx, dz) - truth[i * 2])
    const lane = landings.get(i)
    if (lane) {
      if (lane.track !== gpu[j + 3] >= 0)
        errs.push([i, lane.edge, lane.s, lane.w, lane.u, gpu[j + 3], +lane.track, dx, dz])
    } else assert(gpu[j + 3] === 1)
    assert(Number.isFinite(d + dy))
    heights.push(dy)
    offsets.push(d)
    if (d > 0.043 || dy > 0.027) errs.push([i, input[j], input[j + 1], truth[i * 2], min(dx, dz), d, dy])
  }
  const pct = (arr) => {
    arr.sort((a, b) => a - b)
    return [0.5, 0.95, 0.99, 0.999, 1].map((p) => +arr[Math.floor((arr.length - 1) * p)].toFixed(6))
  }
  if (misprint.length) console.log({ marks: markings.length, error: pct(misprint) })
  console.log({ used, results, heights: pct(heights), offsets: pct(offsets), failures: errs.length })
  console.log(errs.slice(0, 6).map((q) => q.map((v) => +v.toFixed(4))))
  writeFileSync('qa/lab/gpu-road.json', JSON.stringify(errs))
  if (process.argv.includes('--strict')) assert.equal(errs.length, 0)
} finally {
  await browser.close()
}
