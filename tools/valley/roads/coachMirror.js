// Raw geometry check for the street mirror. Hold the lens still and
// sweep the transmission sample, including a coach, a working van and
// the same paint, track, lamps and brake signal used by each car.
import { Vector4 } from 'three'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { lab } from '../harness.js'
import { opposite } from '../../../src/downtown/opposite.js'
import { carInGlass } from '../../../src/downtown/livery.js'
import { contactScale } from '../../../src/motors/platform.js'
const shader = `
varying vec2 st;
vec3 eye=vec3(.0);
vec3 vPos;
const float R=15000.;
vec3 sun=normalize(vec3(.3,.8,-.63));
vec3 lit(vec3 a){return a;}
float hash(vec2 v){return .5;}
vec4 autoPose[12];
vec4 roadScale[12];
uniform vec4 measurements[12];
uniform float rot,day;
const int autoCount=1;
${opposite.replace('uniform vec4 roadReflect', 'vec4 roadReflect')}
uniform vec4 coat[12];
void main(){
 vec2 f=st*vec2(3.,4.);
 int n=int(floor(f.x)+3.*floor(f.y));
 vec2 q=(fract(f)-.5)*vec2(.979,.48);
 float s=sin(rot),c=cos(rot);
 autoPose[0]=vec4(0.,n<8?7.11:13.41,s,c);
 roadScale[0]=measurements[n];
 roadReflect[0]=coat[n];
 vec3 ray=vec3(q,1.);
 ray/=length(ray.xz);
 vec3 horizon=vec3(.5,.58,.66);
 if(q.y<-.13)horizon=vec3(.23,.26,.267);
 vec3 sky=vec3(.643,.779,.825);
 float dst=43.;
 vec3 tone=coachMirror(vec3(0.,n<8?.827:1.672,.0),ray,dst,horizon,sky);
 gl_FragColor=vec4(tone,1.);
}`
const U = {
  autoCount: { value: 0 },
  roadReflect: { value: Array.from({ length: 12 }, () => new Vector4()) },
}
const frames = [],
  dims = []
const rgbs = [0, 1, 7, 10, 12, 14, 3, 13, 5, 9, 11, 2]
for (let i = 0; i < 12; i++) {
  U.autoCount.value = i
  const body = carInGlass(U, i, rgbs[i], (i & 1) === 1)
  const dim = contactScale(new Vector4(), i, 0)
  assert(
    body.x > 0 && body.y > i * 2 + 0.904 && body.y < i * 2 + 1.3 && body.z > 2 && Math.abs(body.w) > 1.2,
  )
  frames.push(...body.toArray())
  dims.push(...dim.toArray())
}
const dir = 'qa/works/tmp/enamel'
mkdirSync(dir, { recursive: true })
const sweep = [0, 0.623, 1.571, 2.476, Math.PI]
const stamp = readFileSync('assets/radiators.png').toString('base64')
const stats = await lab(async (page) => {
  const stats = []
  for (const [k, t] of sweep.entries()) {
    const { image, hits } = await page.evaluate(
      async ({ shader, frames, dims, t, stamp }) => {
        const { gl, activate, shot } = globalThis.lab
        const u = activate(shader)
        const im = new Image()
        im.src = 'data:image/png;base64,' + stamp
        await im.decode()
        const c = document.createElement('canvas')
        c.width = 2048
        c.height = 1024
        c.getContext('2d').drawImage(im, 0, 768)
        const tx = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, tx)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.uniform4fv(u('measurements[0]'), dims)
        gl.uniform4fv(u('coat[0]'), frames)
        gl.uniform4f(u('streetOrigin'), 0, 0, 13, 1)
        gl.uniform1f(u('rot'), t)
        gl.uniform1f(u('day'), 0.391)
        const image = shot(1200, 800)
        const hits = []
        const probe = new Uint8Array(400 * 4)
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 3; i++) {
            gl.readPixels(i * 400, 100 + 200 * j, 400, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe)
            let ink = 0
            for (let k = 0; k < probe.length; k += 4)
              if (probe[k] !== probe[0] || probe[k + 1] !== probe[1] || probe[k + 2] !== probe[2]) ink++
            hits.push(ink)
          }
        return { image, hits }
      },
      { shader, frames, dims, t, stamp },
    )
    stats.push(hits)
    writeFileSync(dir + '/' + k + '.jpg', Buffer.from(image, 'base64'))
  }
  return stats
})
console.log(stats)
assert(stats.every((v) => v.every((n) => n > 39 && n < 400)))
