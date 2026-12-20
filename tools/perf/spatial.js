// Compare the presentation filter against real geometry rendered with
// four times the linear pixel count. Use a fresh browser WebGL2 context
// to exercise every tap, boundary texel and shader precision choice.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { strict as assert } from 'node:assert'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { reconstruction } from '../../src/reconstruction.js'

const [input = 'qa/reference', out = 'qa/spatial', filter = '', custom] = process.argv.slice(2)
const targets = readdirSync(input)
  .filter((n) => n.endsWith('-4.png'))
  .map((n) => n.slice(0, -6))
  .filter((n) => !filter || filter.split(',').includes(n))
assert(targets.length)
const cases = [
  ['bilinear', [0, 0, 0, 0]],
  ...(custom
    ? JSON.parse(custom)
    : [
        ['firm', [0.91, 0.13, 1, 0.48]],
        ['calm', [0.838, 0.31, 1, 0.39]],
        ['smooth', [0.76, 0.29, 1, 0.39]],
        ['thin', [0.948, 0.03, 1, 0.21]],
        ['wide', [0.78, 0.25, 0.823, 0.46]],
        ['soft', [0.72, 0.25, 1, 0.14]],
        ['line', [0.85, 0.29, 1, 0.63]],
        ['sinc', [0.98, 0.25, 1, 0.49]],
      ]),
]
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = []
const stats = []
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await page.evaluate((source) => {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 432
    const gl = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })
    const program = gl.createProgram()
    function compile(type, s) {
      const obj = gl.createShader(type)
      gl.shaderSource(obj, s)
      gl.compileShader(obj)
      if (!gl.getShaderParameter(obj, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj))
      gl.attachShader(program, obj)
    }
    compile(
      gl.VERTEX_SHADER,
      `#version 300 es
   out vec2 st;
   void main(){
      st=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(st*2.-1.,0.,1.);
   }`,
    )
    compile(
      gl.FRAGMENT_SHADER,
      `#version 300 es
   precision highp float;
   #define texture2D texture
   in vec2 st;
   uniform vec2 texel;
   uniform vec4 plan;
   uniform sampler2D colour;
   out vec4 outputColour;
   ` +
        source +
        `
   void main(){
     vec3 c=plan.x==.0?texture2D(colour,st).rgb:enlarge(st,plan);
     outputColour=vec4(c,1.);
   }`,
    )
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    gl.uniform2f(gl.getUniformLocation(program, 'texel'), 1 / 384, 1 / 216)
    const loc = gl.getUniformLocation(program, 'plan')
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    const pixels = new Uint8Array(4 * c.width * c.height)
    window.filter = async function (input, test) {
      const data = []
      const ideal = new Float32Array(c.width * c.height)
      for (let index = 0; index < 2; index++) {
        const image = new Image()
        image.src = 'data:image/png;base64,' + input[index]
        await image.decode()
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
        const pass = (values) => {
          gl.uniform4fv(loc, values)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          if (gl.isContextLost() || gl.getError()) throw Error('Invalid draw')
        }
        for (const [name, values] of index ? test : [['reference', [0, 0, 0, 0]]]) {
          pass(values)
          let start = performance.now()
          for (let n = 0; n < 3; n++) pass(values)
          const ms = (performance.now() - start) / 3
          const img = c.toDataURL('image/png').split(',')[1]
          const l = new Float32Array(ideal.length)
          let err = 0,
            diff = 0,
            cont = 0,
            high = 0,
            variation = 0,
            rough = 0,
            editorial = 0
          for (let p = 0; p < ideal.length; p++) {
            const y = pixels[4 * p] * 0.24 + pixels[4 * p + 1] * 0.668 + pixels[4 * p + 2] * 0.092
            l[p] = y
            if (!index) ideal[p] = l[p]
            let e = Math.abs(y - ideal[p])
            err += e * e
            diff += e
            if (e > 36) high++
            if (p > c.width && p % c.width) {
              let dx = y - l[p - 1],
                dy = y - l[p - c.width]
              const u = ideal[p] - ideal[p - 1],
                v = ideal[p] - ideal[p - c.width]
              cont += Math.hypot(dx, dy)
              rough += (dx - u) ** 2 + (dy - v) ** 2
              variation += dx * dx + dy * dy
              if (u * u + v * v > 900) editorial += Math.hypot(dx, dy)
            }
          }
          const n = ideal.length
          const r = (x) => Math.round(x * 100) / 100
          data.push({
            name,
            values,
            ms: r(ms),
            mae: r(diff / n),
            rmse: r(Math.sqrt(err / n)),
            edges: r(cont / n),
            strength: r(Math.sqrt(variation / n)),
            gradient: r(Math.sqrt(rough / n)),
            high: r((high * 100) / n),
            strong: r(editorial / n),
            img,
          })
        }
      }
      return data
    }
  }, reconstruction)
  for (const name of targets) {
    const snaps = [4, 1].map((n) => readFileSync(input + '/' + name + '-' + n + '.png').toString('base64'))
    const list = await page.evaluate(({ snaps, cases }) => filter(snaps, cases), { snaps, cases })
    for (const { img, name: variant, ...q } of list) {
      if (
        name === targets[0] ||
        variant === 'calm' ||
        variant === 'bilinear' ||
        variant === 'reference' ||
        custom
      )
        writeFileSync(out + '/' + name + '-' + variant + '.png', Buffer.from(img, 'base64'))
      stats.push({ label: name, variant, ...q })
    }
    writeFileSync(out + '/comparisons.json', JSON.stringify(stats, null, 2))
    console.log('Rendered', name)
  }
  assert.deepEqual(errors, [])
  const summary = {}
  for (let name of ['reference', ...cases.map((c) => c[0])]) {
    const row = (summary[name] = {})
    const group = stats.filter((x) => x.variant === name)
    for (const key of ['ms', 'mae', 'rmse', 'edges', 'strength', 'gradient', 'high', 'strong'])
      row[key] = +(group.reduce((sum, x) => sum + x[key], 0) / group.length).toFixed(3)
  }
  console.table(summary)
  writeFileSync(out + '/summary.json', JSON.stringify(summary, null, 2))
} finally {
  await browser.close()
}
