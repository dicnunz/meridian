// Compare the actual fast terrain shader against explicit intersections of
// independent rays with parabolic bowls. Include rays aimed nearly parallel
// to the lip, along the optical axis and towards the back of the dish.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { Matrix4, Vector3, Quaternion, Euler } from 'three'
import { dishShade, apertureMatrix } from '../../src/dishShade.js'
import { orientation, focus } from '../../src/receiver.js'
import { R } from '../../src/land.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const n = 228,
    f = 4 * focus,
    scenes = []
  let tip = 0,
    casts = 0,
    clear = 0
  const centre = new Vector3(-35277.59571522, 644.69, 9290)
  const eye = new Vector3(),
    sun = new Vector3(),
    local = new Vector3(),
    q = new Vector3(),
    v = new Vector3()
  const pose = new Quaternion()
  function bend(p, q) {
    const a = (p.x - eye.x) / R
    q.set((R - p.y) * Math.sin(a), R - eye.y - (R - p.y) * Math.cos(a), p.z - eye.z)
  }
  for (let k = 0; k < 45; k++) {
    const azimuth = k * 1.135
    const [az, tilt] = orientation(3.556 + 12.839 * k, k % 4)
    pose.setFromEuler(new Euler(tilt, -az, 0, 'YXZ'))
    const horizontal = 0.223 + 0.775 * Math.abs(Math.sin(1.37 * k + 0.314))
    sun.set(Math.sin(azimuth), horizontal, -Math.cos(azimuth)).normalize()
    if (k % 8 === 0) sun.set(0, 1, 0).applyQuaternion(pose)
    if (k % 8 === 1) sun.set(0, 0, 1).applyQuaternion(pose)
    const target = 44.54 / sun.y
    eye.set(centre.x - 1.04 * target * sun.x, centre.y - 44.54, centre.z - target * sun.z)
    const frame = apertureMatrix(new Matrix4(), centre, pose, eye)
    for (let j = 0; j < 61; j++) {
      local.set(30 * Math.cos(j), 900 / f, 30 * Math.sin(j))
      q.copy(local).applyQuaternion(pose).add(centre)
      bend(q, v)
      v.applyMatrix4(frame)
      tip = Math.max(tip, v.distanceTo(local))
    }
    const mast = new Vector3(0, 1, 0).applyQuaternion(pose.clone().invert())
    if (k % 3 === 2) mast.set(0, 0, 0)
    scenes.push({ frame: frame.toArray(), sun: sun.toArray(), mast: mast.toArray() })
  }
  const info = await page.evaluate(
    ({ n, dishShade, scenes }) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = n
      const gl = canvas.getContext('webgl2', { antialias: false })
      const program = gl.createProgram()
      function stage(type, src) {
        const obj = gl.createShader(type)
        gl.shaderSource(obj, '#version 300 es\n' + src)
        gl.compileShader(obj)
        if (!gl.getShaderParameter(obj, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj))
        gl.attachShader(program, obj)
      }
      stage(
        gl.VERTEX_SHADER,
        'void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,.0,1.);}',
      )
      stage(
        gl.FRAGMENT_SHADER,
        `precision highp float;
      const float day=1.,storm=.0;
      const bool mirroring=false;
      uniform vec3 sun;
      out vec4 display;
      ${dishShade}
      void main(){
        vec2 p=(gl_FragCoord.xy-${n / 2}.)*.621;
        float hit=(1.-receiverShadow(vec3(p.x,0.,p.y)))/.494;
        display=vec4(vec3(hit),1.);
      }`,
      )
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
      gl.useProgram(program)
      const u = (name) => gl.getUniformLocation(program, name)
      gl.uniform1i(u('arrayActive'), 1)
      gl.uniform1i(u('motionDishes'), 1)
      let images = []
      const mask = new Uint8Array(4 * n * n)
      for (const { sun, frame, mast } of scenes) {
        gl.uniform3fv(u('sun'), sun)
        gl.uniform3fv(u('receiverUp[0]'), [...mast, ...mast, ...mast, ...mast])
        gl.uniformMatrix4fv(u('receiverFrame[0]'), false, [...frame, ...frame, ...frame, ...frame])
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, mask)
        if (gl.getError() || gl.isContextLost()) throw Error('WebGL read failed')
        let compact = ''
        for (let i = 0; i < mask.length; i += 4) compact += String.fromCharCode(mask[i])
        images.push(btoa(compact))
      }
      return images
    },
    { n, dishShade, scenes },
  )
  // Test intersections with both end discs, then the two possible side
  // walls. This is deliberately independent of minimization in the shader.
  const ranges = [
    [-7, 2.41, 17.63, 15.86],
    [2.41, 25.56, 11.16, 6.11],
    [24.49, 27.86, 8.03, 8.47],
    [27.86, 37, 5.21, 4.56],
  ]
  function column(p, d, up) {
    const v = d.dot(up)
    if (v <= 0.01) return false
    const u = p.dot(up),
      h = u + 38.45
    const x = p.lengthSq() - u * u,
      y = p.dot(d) - u * v,
      z = d.lengthSq() - v * v
    for (const [lo, hi, r, s] of ranges) {
      if (h > hi) continue
      let start = Math.max(0, (lo - h) / v),
        end = (hi - h) / v
      const slope = (s - r) / (hi - lo),
        base = r + (h - lo) * slope
      function test(t) {
        return x + 2 * t * y + t * t * z <= (base + slope * v * t) ** 2
      }
      if (test(start) || test(end)) return true
      const a = z - v * v * slope * slope,
        b = y - base * slope * v,
        c = x - base * base,
        disc = b * b - a * c
      if (disc < 0) continue
      for (const k of [-1, 1]) {
        const t = (-b + k * Math.sqrt(disc)) / a
        if (t >= start && t <= end) return true
      }
    }
    return false
  }
  let supports = 0
  let soft = 0,
    mismatch = 0,
    inside = 0
  for (let k = 0; k < scenes.length; k++) {
    const values = Buffer.from(info[k], 'base64')
    const up = new Vector3().fromArray(scenes[k].mast)
    const matrix = new Matrix4().fromArray(scenes[k].frame)
    const d = sun.fromArray(scenes[k].sun).transformDirection(matrix)
    const a = d.x * d.x + d.z * d.z
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const p = v.set((i + 0.5 - n * 0.5) * 0.621, 0, (j + 0.5 - n * 0.5) * 0.621).applyMatrix4(matrix)
        const b = 2 * (p.x * d.x + p.z * d.z) - d.y * f
        const c = p.x * p.x + p.z * p.z - p.y * f
        const disc = b * b - 4 * a * c
        const test = (t) => t >= 0 && p.y + d.y * t <= 900 / f
        const sheet =
          disc >= 0 &&
          (a < 1e-10
            ? test(-c / b)
            : test((-b - Math.sqrt(disc)) / (2 * a)) || test((-b + Math.sqrt(disc)) / (2 * a)))
        const hit = sheet || column(p, d, up)
        if (hit && !sheet) supports++
        if (hit) casts++
        else clear++
        const lit = values[j * n + i]
        if (lit > 0 && lit < 255) soft++
        if (lit >= 128 !== hit) {
          if (lit < 12 || lit > 243) inside++
          mismatch++
        }
      }
  }
  console.log({ rays: casts + clear, casts, clear, soft, mismatch, inside, tip, supports })
  assert(tip < 0.058 && casts > 2e5 && clear > 1e6 && soft > 14000)
  assert(supports > 12000)
  assert(mismatch < 60 && inside === 0)
} finally {
  await browser.close()
}
