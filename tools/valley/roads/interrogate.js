import { chromium } from 'playwright'
import { launchOptions } from '../../chromium.js'
import { crossings } from '../../../src/roads/tarmac.js'
// Run the production GLSL against sub-metre survey positions using
// highp float render targets. All buffers stay local to the test.
export async function interrogate(size, atlas, input, statement) {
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
      async ({ crossings, size, statement }) => {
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
            '\nuniform highp sampler2D testPoints;out vec4 answer;void main(){vec4 p=texelFetch(testPoints,ivec2(gl_FragCoord.xy),0);vec2 g=pavement(p.xy);' +
            statement +
            '}',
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
            at === 0 ? data.length / (4 * side) : side,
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
      { crossings, size, statement },
    )

    return { gpu: new Float32Array(received.buffer, received.byteOffset, input.length), results }
  } finally {
    await browser.close()
  }
}
