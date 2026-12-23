// Fixed poses with the production face mesh and material. Each row of
// the contact sheet can be aligned without movement or weather changes.
import { build } from 'esbuild'
import { archive, rawPacket } from './encode.js'
import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [name = 'heads', cases = '0,1,2,3,6,9,10,11,13,15,19,23', cycles = 'none', res = '512'] =
  process.argv.slice(2)
const output = 'qa/' + name
fs.mkdirSync(output, { recursive: true })
const test = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import {U,renderer,textures,camera,scene,uni} from './src/render.js'
    import {articulated,jointObject,stride,hospitality} from './src/residents.js'
    import {performanceAt} from './src/expression.js'
    import {hash} from './src/land.js'
    import {citizen} from './src/figure.js'
    import * as T from 'three'
    async function run(){
      await textures()
      // Keep the inactive indoor volume samplers off the skin unit.
      for(const key of ['shopLight','hallField','publicLight']) uni(key,null)
      const mat=articulated()
      const gl=renderer.getContext()
      const size=${+res}
      renderer.setClearColor(0x89979b)
      renderer.setSize(size,size)
      U.day.value=1
      U.gold.value=.178
      U.fast.value=false
      U.sun.value.set(-.68,.74,.643).normalize()
      U.eye.value.set(0,1.57,.987)
      U.pixels.value.set(size,size)
      const identities={}
      camera.fov=23.4
      camera.aspect=1
      camera.updateProjectionMatrix()
      const whole=${JSON.stringify(cycles === 'whole' || cycles === 'set')}
      if(whole){
        camera.fov=38.6
        camera.aspect=.582
        renderer.setSize(Math.round(size*.582),size)
        camera.updateProjectionMatrix()
        U.eye.value.set(0,.918,3.061)
      }
      if(${JSON.stringify(cycles === 'bust')}){
        camera.fov=31
        camera.updateProjectionMatrix()
        U.eye.value.set(0,1.336,1.209)
      }
      let old=null
      window.head=(id,b=0,s=.12,speak=0,az=0,eye=0,tilt=0,turn=0,lean=0,insert=null,visit=null)=>{
        if(old)old.visible=false
        const g=identities[id]??=jointObject(citizen(id,${Number(process.argv[6] ?? 2)}),mat)
        old=g
        g.visible=true
        g.rotation.y=az
        g.position.set(0,0,0)
        stride(g.userData.joints,id,0,0)
        g.userData.joints[0].makeRotationX(lean).setPosition(0,.896,0)
        let at=new T.Vector3(0,.56,.021).applyMatrix4(g.userData.joints[0])
        g.userData.joints[2].makeRotationFromEuler(new T.Euler(tilt,turn,0,'YXZ')).setPosition(at)
        if(whole){
          if(b<0)hospitality(g.userData.joints,id,-b,0,'chat',1,'tram')
          else stride(g.userData.joints,id,b,s===.12&&b===0?0:1.277)
        }
        g.userData.face.set(whole?.05:b,s,speak,s*.4)
        g.userData.look.set(eye,0,.551,.566)
        if(visit){
           const [identity,time,attention,role,direction,rise]=visit
           g.userData.variation.set(hash(identity,23,111)*2-1,hash(identity,83,912)*2-1,hash(identity,93,217)*2-1,hash(identity,9,762)*2-1)
           performanceAt(g.userData.face,g.userData.look,Math.abs(identity%96563),time,attention,direction,rise,role,U.day.value)
        }
        const lens=insert
        if(lens){
          const [x,y,z,f]=lens
          camera.fov=f
          camera.updateProjectionMatrix()
          U.eye.value.set(x,1.456+y,z)
        }
        const previous=gl.getError()
        if(previous) throw Error('Before draw '+previous)
        if(mat.defines.INVERSE_Z)renderer.state.buffers.depth.setReversed(true)
        renderer.render(scene,camera)
        if(mat.defines.INVERSE_Z)renderer.state.buffers.depth.setReversed(false)
        const img=renderer.domElement.toDataURL('image/jpeg',.98).split(',')[1]
        return [img,gl.getError(),renderer.info.render.triangles]
      }
      window.ready=true
    }
    run().catch(e=>{console.error(String(e.stack||e));window.ready='error'})
  `,
  },
  target: 'es2020',
  minify: true,
  bundle: true,
  write: false,
})
const files = {}
const base = (n) => fs.readFileSync('assets/' + n).toString('base64')
for (const n of [
  'bystanders.webp',
  'complexion.webp',
  'locks.webp',
  'wardrobe.webp',
  'creases.webp',
  'brows.webp',
]) {
  if (fs.existsSync('assets/' + n)) files[n] = 'data:image/webp;base64,' + base(n)
}
// The live material library packs road and ground pairs when it
// decodes images, including in the isolated wardrobe view.
for (const name of ['grass_ground', 'aerial_grass_rock', 'asphalt_02', 'grey_roof_01']) {
  const n = name + '.jpg'
  files[n] = 'data:image/jpeg;base64,' + base(n)
}
const heads = archive('heads')
if (!process.env.FACE_FLAT) heads.push(rawPacket('portraits.bin'), rawPacket('grooms.bin'))
const clothes = archive('wardrobe')
if (!process.env.NO_CLOTH_AO) clothes.push(rawPacket('thread.bin'))
const init =
  'const headData=' +
  JSON.stringify(heads) +
  ',wardrobeData=' +
  JSON.stringify(clothes) +
  ',files=' +
  JSON.stringify(files) +
  ';'
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ offline: true, viewport: { width: +res, height: +res } })
  let failures = []
  page.on('pageerror', (e) => {
    console.error(e)
    failures.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'warning') console.warn(m.text().slice(0, 1200))
    if (m.type() === 'error') {
      failures.push(m.text())
      console.error(m.text().slice(0, 800))
    }
  })
  await page.setContent('<!doctype html><html><body></body></html>')
  await page.addScriptTag({ content: init + test.outputFiles[0].text })
  await page.waitForFunction(() => window.ready || false, {}, { timeout: 90000 })
  assert.equal(await page.evaluate(() => window.ready), true)
  async function photo(label, args) {
    let [data, e, n] = await page.evaluate((args) => head(...args), args)
    assert.equal(e, 0)
    assert.equal(failures.length, 0)
    fs.writeFileSync(output + '/' + label + '.jpg', Buffer.from(data, 'base64'))
    console.log(label, n)
  }
  for (let id of cases.split(',').map(Number)) {
    if (cycles === 'rehearse') {
      // Sample the moving street performance. Look in from human eye
      // height and leave the animation control of lids, lips and gaze.
      const scene = (tag, seed, t, role, amount, turn, pitch, az) =>
        photo(tag + '-' + id, [
          id,
          0,
          0,
          0,
          az,
          0,
          pitch,
          turn,
          0,
          [0, 0.101, 0.921, 26],
          [seed, t, amount, role, -turn - az, pitch],
        ])
      const actor = 10237 + id * 7359
      await scene('wait', actor, 48.119, '', 0, 0, -0.029, 0.0)
      await scene('talk', actor, 36.85, 'chat', 0.86, -0.14, 0.047, 0.308)
      await scene('pass', actor + 27599, 211.066, '', 0.31, 0.314, 0.021, -0.716)
      await scene('hear', actor + 921, 109.907, 'listen', 0.812, 0.069, -0.086, 0.013)
      continue
    }
    if (cycles === 'groom') {
      const frame = (tag, y, yaw, pitch = 0, f = 24.7, z = 0.819, x = 0, turn = 0) =>
        photo(tag + '-' + id, [id, 0.054, 0.193, 0, yaw, 0, pitch, turn, 0, [x, y, z, f]])
      await frame('three', 0.129, -0.531, -0.091)
      await frame('profile', 0.14, 1.513, 0.014)
      await frame('peak', 0.119, 0.619, 0.645)
      await frame('back', 0.113, 2.897, 0.089)
      await frame('fringe', 0.189, 0.077, 0.029, 17.42, 0.59)
      await frame('edge', 0.151, -1.996, 0.11, 19.88, 0.62, 0.016)
      await frame('move', -0.146, 2.847, -0.139, 29.412, 1.637, 0, -0.592)
      continue
    }
    if (cycles === 'macro') {
      const jaw = [0, 0.061, 0.499, 12.5],
        pupil = [0.028, 0.129, 0.433, 10.73]
      const focus = (name, lens, blink = 0, s = 0.12, part = 0.0, eye = 0.0) =>
        photo(name + '-' + id, [id, blink, s, part, 0, eye, 0, 0, 0, lens])
      await focus('jaw', jaw)
      await focus('speak', jaw, 0.084, 0.352, 0.927)
      await focus('grin', jaw, 0.163, 0.774, 0.03)
      await focus('iris', pupil)
      await focus('look', pupil, 0.471, 0.198, 0.19, -0.167)
      await focus('blink', pupil, 1)
      await focus('hair', [0.027, 0.185, 0.499, 18.9])
      await focus('neck', [0.026, -0.056, 0.511, 21.24])
      continue
    }
    await photo('face-' + id, [id])
    if (cycles === 'whole' || cycles === 'set') {
      await photo('walk-' + id, [id, 0.459, 0.11, 0, 0.631])
      await photo('back-' + id, [id, 0.095, 0.048, 0, 2.873])
      await photo('sit-' + id, [id, -2.043, 0.181, 0.272, -0.726])
      if (cycles === 'set') {
        await photo('step-' + id, [id, 0.782, 0.064, 0, -1.494])
        await photo('bench-' + id, [id, -3.601, 0.181, 0.272, 1.453])
        await photo('lap-' + id, [id, -1.801, 0.031, 0.37, 0.067])
      }
    }
    if (cycles === 'posture') {
      await photo('turn-' + id, [id, 0.07, 0.31, 0.17, 0.16, -0.07, 0.071, 0.99])
      await photo('up-' + id, [id, 0.041, 0.17, 0, 1.08, 0.18, -0.419, -0.38])
      await photo('bend-' + id, [id, 0.08, 0.33, 0, 0.614, 0.088, 0.373, 0.242, 0.181])
      await photo('rear-' + id, [id, 0, 0.2, 0, 2.7, 0, -0.3, -0.19, 0.039])
    }
    if (cycles === 'all' || cycles === 'more') {
      await photo('shut-' + id, [id, 1])
      await photo('eyes-' + id, [id, 0.53, 0.087, 0, 0.28, 0.113])
      await photo('smile-' + id, [id, 0, 0.74, 0.228, -0.371, -0.097])
      await photo('side-' + id, [id, 0, 0.23, 0.78, 1.201])
      if (cycles === 'more') {
        await photo('back-' + id, [id, 0.047, 0.348, 0, 2.47])
        await photo('profile-' + id, [id, 0.081, 0.124, 0, -1.514])
      }
    }
  }
} finally {
  await browser.close()
}
