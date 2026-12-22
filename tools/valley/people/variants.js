import { contacts } from './shell.js'
import { field } from './crossCut.js'
import assert from 'node:assert/strict'
import { citizen } from '../../../src/figure.js'

import { margin, outside } from '../../../src/valley/people/orbit.js'
import { profile } from '../../../src/valley/people/profile.js'
import { library } from '../../../src/archive.js'
// Build the lining from loops shared with the near model. A separate
// strip turns behind the wet rim and seals the socket around the cap.
// Test the outward-facing side up to and including that rim.
function inner(g) {
  const bytes = library(profile)
  const words = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2)
  const pick = words.subarray(1, 1 + words[0])
  const first = g.userData.neck.vertices
  const at = (i) => first + pick.indexOf(i)
  const edge = new Set(margin.flat().map(at)),
    near = new Set(outside.flat().map(at))
  const border = new Set(),
    tri = g.index.array
  for (let j = g.userData.neck.indices; j < tri.length; j += 3) {
    const cut = [tri[j], tri[j + 1], tri[j + 2]]
    if (cut.some((v) => edge.has(v))) for (let v of cut) if (!edge.has(v) && !near.has(v)) border.add(v)
  }
  return border
}
import { chromium } from 'playwright'
import { form } from '../../../src/valley/people/proportions.js'
import { launchOptions } from '../../chromium.js'
async function simulate(page, points) {
  return await page.evaluate(
    ({ points, form }) => {
      const gl = document.createElement('canvas').getContext('webgl2')
      const p = gl.createProgram()
      function compile(kind, src) {
        let s = gl.createShader(kind)
        gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + src)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
        gl.attachShader(p, s)
      }
      compile(
        gl.VERTEX_SHADER,
        `

 ${form}
 uniform vec4 shape;
 layout(location=0) in vec3 vertex;

 out vec3 field;
 void main(){
 vec3 local=vertex;
 vec3 n=vec3(0.,0.,-1.);
 individual(local,n,shape);
 field=local;
 gl_Position=vec4(0.,0.,0.,1.);gl_PointSize=1.;
 }`,
      )
      compile(gl.FRAGMENT_SHADER, 'out vec4 f; void main(){f=vec4(1.);}')
      gl.transformFeedbackVaryings(p, ['field'], gl.INTERLEAVED_ATTRIBS)
      gl.linkProgram(p)
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
      gl.useProgram(p)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
      const n = points.length / 3,
        out = gl.createBuffer(),
        data = new Float32Array(n * 3)
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out)
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, data.byteLength, gl.DYNAMIC_READ)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out)
      gl.enable(gl.RASTERIZER_DISCARD)
      return Array.from({ length: 16 }, (_, i) => {
        gl.uniform4fv(
          gl.getUniformLocation(p, 'shape'),
          [1, 2, 4, 8].map((k) => (i & k ? 1 : -1)),
        )
        gl.beginTransformFeedback(gl.POINTS)
        gl.drawArrays(gl.POINTS, 0, n)
        gl.endTransformFeedback()
        gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, data)
        if (gl.getError()) throw Error('GPU feedback failed')
        return Array.from(data)
      })
    },
    { form, points },
  )
}
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ offline: true })
  let tests = 0,
    eyes = 0,
    collisions = 0,
    over = 0,
    fewest = Infinity,
    maxChange = 0
  for (let i = 0; i < 24; i++) {
    let g = citizen(i, 1)
    let { tint: T, position: P, uv } = g.attributes
    const omit = inner(g)
    assert(omit.size > 48 && omit.size <= 112)
    const pick = (a, b, c) => {
      const t = Math.round(T.getW(a))
      if (t === 8) return 1
      if (t !== 9 || omit.has(a) || omit.has(b) || omit.has(c) || uv.getX(a) === 0) return 0
      if (P.getY(a) < 0.088 || P.getY(a) > 0.169 || P.getZ(a) < 0.052) return 0
      return -1
    }

    const base = g.userData.neck.vertices * 3
    let pitch = 0.00016
    const shots = await simulate(page, Array.from(P.array.subarray(base)))
    for (let [k, params] of shots.entries()) {
      let p = P.array.slice()
      p.set(params, base)
      assert(p.every(Number.isFinite))
      for (let j = base; j < p.length; j++) maxChange = Math.max(maxChange, Math.abs(p[j] - P.array[j]))
      const result = contacts(g, p, pick, g.userData.neck.indices)
      tests += result.pairs
      collisions += result.collisions
      if (result.collisions) console.log('intersect', i, k, result)
      for (let side of [-1, 1]) {
        const sample = field(g, p, 8, side * 0.0315, 0.1235, 0.046, 0.044, pitch, omit)
        eyes++
        over += sample.failed
        fewest = Math.min(fewest, sample.free)
      }
    }
  }
  console.log({ eyes, tests, maxChange, fewest, over, collisions })
  assert.equal(eyes, 768)
  assert(maxChange > 0.004 && maxChange < 0.016)
  assert.equal(over, 0)
  assert.equal(collisions, 0)
  assert(fewest > 3500)
} finally {
  await browser.close()
}
