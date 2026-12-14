import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { setHeightMap, C, raw, homeZ } from '../src/land.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const file = fs.readFileSync('src/render.js', 'utf8')
const block = file.slice(file.indexOf('vec2 terrainTap('), file.indexOf('float autumn('))
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
let state = 857911
function rnd() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return state / 4294967296
}
const pos = []
for (let k = 0; k < 8192; k++) {
  if (k % 4 === 0) pos.push(rnd() * 150 - 80, homeZ + 50 - 160 * rnd())
  else if (k % 4 === 1) pos.push((k % 8 === 1 ? 0.5 : -0.5) * C + 6 * rnd() - 3, rnd() * 100000 - 50000)
  else if (k % 4 === 2) pos.push(rnd() * C - C / 2, 50000 + (k % 8 === 2 ? -1 : 1) * 45 * rnd())
  else pos.push(rnd() * C - C / 2, 100000 * rnd() - 50000)
}
const tex = 'data:image/png;base64,' + fs.readFileSync('assets/height.png').toString('base64')
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ offline: true })
  const [driver, samples] = await page.evaluate(
    async ({ tex, pos, C, block }) => {
      let img = new Image()
      img.src = tex
      await img.decode()
      let surface = document.createElement('canvas')
      surface.width = surface.height = 2048
      let context = surface.getContext('2d')
      context.drawImage(img, 0, 0)
      const pixels = context.getImageData(0, 0, 2048, 2048).data
      const gl = document.createElement('canvas').getContext('webgl2')
      const p = gl.createProgram()
      function compile(kind, source) {
        const sh = gl.createShader(kind)
        gl.shaderSource(sh, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + source)
        gl.compileShader(sh)
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
        gl.attachShader(p, sh)
      }
      compile(
        gl.VERTEX_SHADER,
        `
    uniform highp sampler2D height;
    layout(location=0) in vec2 pos;
    const float C=${C};
    out vec2 h;
    ${block}
    void main(){
      vec3 d=textureLod(height,pos/vec2(C,100000.)+.5+.5/2048.,.0).rgb;
      h=vec2(elevation(pos).x,dot(d.rg,vec2(1020.,255./64.))-256.);
      gl_Position=vec4(0.,0.,0.,1.);
      gl_PointSize=1.;
    }
  `,
      )
      compile(gl.FRAGMENT_SHADER, 'out vec4 c; void main(){c=vec4(1.);}')
      gl.transformFeedbackVaryings(p, ['h'], gl.INTERLEAVED_ATTRIBS)
      gl.linkProgram(p)
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
      gl.useProgram(p)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2048, 2048, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      const result = new Float32Array(pos.length)
      const out = gl.createBuffer()
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out)
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, result.byteLength, gl.DYNAMIC_READ)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out)
      gl.enable(gl.RASTERIZER_DISCARD)
      gl.beginTransformFeedback(gl.POINTS)
      gl.drawArrays(gl.POINTS, 0, pos.length / 2)
      gl.endTransformFeedback()
      gl.disable(gl.RASTERIZER_DISCARD)
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, result)
      if (gl.getError()) throw Error('WebGL survey read failed')
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      return [debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL), Array.from(result)]
    },
    { tex, pos, C, block },
  )
  const errors = [[], []]
  for (let k = 0; k < pos.length; k += 2) {
    const expected = raw(pos[k], pos[k + 1])
    for (let j = 0; j < 2; j++) errors[j].push(Math.abs(expected - samples[k + j]))
  }
  const stats = errors.map((xs) => {
    xs.sort((a, b) => a - b)
    return {
      max: xs.at(-1),
      mean: xs.reduce((a, b) => a + b) / xs.length,
      p99: xs[Math.round(0.99 * xs.length)],
    }
  })
  console.log(driver, pos.length / 2, 'samples. Four-tap blend and hardware filtering', stats)
  assert(stats[0].max < 0.1 && stats[0].p99 < 0.013)
} finally {
  await browser.close()
}
