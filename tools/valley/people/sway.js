import { chromium } from 'playwright'
import { Matrix4, Euler, Vector3 } from 'three'
import { launchOptions } from '../../chromium.js'
import { form } from '../../../src/valley/people/proportions.js'
import { drape, followHair } from '../../../src/valley/people/drape.js'
import { citizen } from '../../../src/figure.js'
import { contacts } from './shell.js'
import './crossCut.js'
import assert from 'node:assert/strict'

function trajectory(fps) {
  const head = new Matrix4(),
    ob = {
      rotation: { y: 0 },
      position: new Vector3(),
      userData: { joints: [null, null, head], number: 14, subject: 99 },
    }
  const sequence = []
  for (let i = 0; i <= fps * 7; i++) {
    let t = i / fps,
      walk = Math.min(t, 4.8)
    const s = walk * 2.4
    ob.position.set(15418 + Math.sin(s) * 0.23 + t, -0.2, -19312 + Math.sin(0.7 * s) * 1.22)
    ob.rotation.y = Math.cos(0.917 * s) * 0.93
    head
      .makeRotationFromEuler(
        new Euler(0.233 * Math.sin(2.551 * s), 0.669 * Math.sin(1.459 * s), 0.061 * Math.cos(s), 'YXZ'),
      )
      .setPosition(0.031 * Math.cos(walk * 5.341), 0.56, 0.022)
    const state = followHair(ob, t, t < 4 ? 0.2 : 0)
    ob.userData.sheltered = t >= 4
    assert.deepEqual(state.toArray(), followHair(ob, t, 0.291).toArray())
    if (i === 0) assert(state.toArray().every((x) => x === 0))
    assert(Math.hypot(state.x, state.y) < 0.049001 && Math.hypot(state.z, state.w) < 0.092001)
    if (i % (fps / 30) === 0) sequence.push(state.toArray())
  }
  assert(Math.hypot(...sequence.at(-1)) < 0.00051)
  ob.userData.subject = 11
  assert(
    followHair(ob, 7 + 1 / fps, 0.4)
      .toArray()
      .every((x) => x === 0),
  )
  ob.position.z += 2000
  assert(
    followHair(ob, 7 + 2 / fps, 0.4)
      .toArray()
      .every((x) => x === 0),
  )
  return sequence
}
const reference = trajectory(240)
for (let fps of [30, 60, 120]) {
  let result = trajectory(fps)
  const errors = result.map((a, j) => Math.hypot(...a.map((s, k) => s - reference[j][k])))
  const peak = Math.max(...errors),
    rms = Math.sqrt(errors.reduce((n, v) => n + v * v, 0) / errors.length)
  assert(peak < 0.008 && rms < 0.00231)
  console.log('Time step', fps, 'peak/rms', peak, rms)
}
const far = process.argv.includes('--far')
const poses = [
  [0, 0, 0],
  [-0.24, 0.69, 0.105],
  [0.389, -0.347, -0.183],
  [-0.51, -0.974, 0.074],
  [0.18, 1.216, 0],
  [0.4, -0.967, -0.23],
  [-0.44, 1.14, 0.16],
  [0, -0.68, -0.321],
  [0.047, 0.21, 0.16],
  [-0.345, 0.36, 0.089],
].map(([pitch, yaw, roll], i) => ({
  M: new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, roll, 'YXZ')).setPosition(0, 0.56, 0.022)
    .elements,
  lag: i < 4 ? [0, 0, 0, 0] : reference[i * 19],
}))
// Put all compatible coat shoulders in a single collision mesh. These
// are the upper, torso-bound triangles in the wardrobe's standing pose.
const shell = [],
  outer = []
function triangles(g, selected, dest, offset) {
  const idx = g.index.array
  for (let i = 0; i < idx.length; i += 3) {
    if (!selected(idx[i]) || !selected(idx[i + 1]) || !selected(idx[i + 2])) continue
    for (let j = 0; j < 3; j++) dest.push(idx[i + j] + offset)
  }
}
let coats = 0
for (let id = 0; id < 24; id++)
  if (id % 4 === 1 || id % 6 === 2 || id % 6 === 5) {
    let g = citizen(id, far ? 0 : 2),
      { position: p, tint: t, joint: j } = g.attributes
    let offset = shell.length / 3
    const stride = g.userData.neck.vertices
    for (let i = 0; i < stride * 3; i++) shell.push(p.array[i])
    triangles(
      g,
      (i) => i < stride && j.getX(i) === 0 && Math.round(t.getW(i)) === 15 && p.getY(i) > 0.015,
      outer,
      offset,
    )
    ++coats
  }
const start = shell.length / 3
const data = []
for (let id of far ? [1, 5, 8, 13, 14, 17, 21, 23] : [1, 5, 14, 21]) {
  const g = citizen(id, far ? 0 : 2)
  const { joint, tint, position } = g.attributes
  const pos = [],
    where = []
  for (let i = g.userData.neck.vertices; i < joint.count; i++) {
    const k = Math.round(tint.getW(i))
    if (far ? k !== 2 : k !== 11 && k !== 14) continue
    where.push(i * 3)
    pos.push(position.getX(i), position.getY(i), position.getZ(i), tint.getW(i))
  }
  let triangleset = [...outer]
  triangles(
    g,
    (i) => (far ? [2] : [11, 14]).includes(Math.round(tint.getW(i))) && joint.getX(i) === 2,
    triangleset,
    start,
  )
  data.push({ id, g, where, pos, model: { index: { array: triangleset } } })
}
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ offline: true })
  const output = await page.evaluate(
    ({ drape, poses, points, form }) => {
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
 ${drape}
 ${form}
 uniform vec4 shape;
 layout(location=0) in vec4 vertex;
 uniform mat4 head;
 uniform vec4 carry;
 out vec3 field;
 void main(){
 vec3 local=vertex.xyz;
 vec3 n=vec3(0.,0.,-1.);
 individual(local,n,shape);
 vec3 q=(head*vec4(local,1.)).xyz;
 if(hanging(vertex.w,local))drapeHair(q,n,local,vec3(.0,.0,-1.),mat4(1.),vertex.w,carry);
 field=q;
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
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
      const n = points.length / 4,
        out = gl.createBuffer(),
        data = new Float32Array(n * 3)
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out)
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, data.byteLength, gl.DYNAMIC_READ)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out)
      gl.enable(gl.RASTERIZER_DISCARD)
      return poses.map(({ M, lag }, i) => {
        gl.uniform4fv(
          gl.getUniformLocation(p, 'shape'),
          i === 0 ? [0, 0, 0, 0] : [1, 2, 4, 8].map((b) => (b & ((i * 7) % 16) ? 1 : -1)),
        )
        gl.uniformMatrix4fv(gl.getUniformLocation(p, 'head'), false, M)
        gl.uniform4fv(gl.getUniformLocation(p, 'carry'), lag)
        gl.beginTransformFeedback(gl.POINTS)
        gl.drawArrays(gl.POINTS, 0, n)
        gl.endTransformFeedback()
        gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, data)
        if (gl.getError()) throw Error('GPU feedback failed')
        return Array.from(data)
      })
    },
    { drape, form, poses, points: data.flatMap((d) => d.pos) },
  )
  let tests = 0,
    intersections = 0,
    vertices = 0
  for (let [pose, coords] of output.entries()) {
    let off = 0
    for (let { id, g, where, model } of data) {
      const { position: P, tint: T, joint: J } = g.attributes,
        v = P.array.slice()
      for (let j of where) {
        for (let a = 0; a < 3; a++) v[j + a] = coords[off++]
        if (P.array[j + 1] < -0.151) assert(Math.abs(v[j + 1] - P.array[j + 1] - 0.56) < 0.157)
        ++vertices
      }
      const posed = new Float32Array(shell.length + v.length)
      posed.set(shell)
      posed.set(v, shell.length)
      const info = contacts(model, posed, (a) => (a < start ? -1 : 1))
      if (info.collisions)
        console.log(
          'Intersection',
          id,
          pose,
          info.collisions,
          info.example
            .map((i) =>
              [posed[3 * i], posed[3 * i + 1] - 0.56, posed[3 * i + 2]]
                .map((x) => Math.round(x * 1000))
                .join('/'),
            )
            .join(' '),
        )
      tests += info.pairs
      intersections += info.collisions
    }
    assert.equal(off, coords.length)
  }
  console.log({ vertices, coats, tests, intersections })
  assert.equal(coats, 12)
  assert(vertices >= (far ? 4800 : 154480))
  assert.equal(intersections, 0)
} finally {
  await browser.close()
}
