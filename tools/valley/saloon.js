// Isolated production geometry, animation and shaders under controlled
// light. The whole in-game route must also pass in manoeuvre.js.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { launchOptions } from '../chromium.js'
import { rawPacket } from '../encode.js'
process.env.MERIDIAN_MESA ??= '1'
const [dir = 'booth', width = '1136', models = '5', views = 'entry,focus,side,vent,steer', hours = '12'] =
  process.argv.slice(2)
if (!/^[a-zA-Z0-9_-]+$/.test(dir)) throw Error('check path')
const out = 'qa/' + dir
mkdirSync(out, { recursive: true })
const task = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {scene, camera, U, renderer, uni} from './src/render.js'
import {cockpit} from './src/cockpit.js'
import {driverView} from './src/motors/occupant.js'
import {setHeightMap,smooth} from './src/land.js'
import * as T from 'three'
const rig=cockpit()
const sun=U.sun.value
const p={mode:'drive',driveCam:0,x:35.141,y:4.346,z:-25800.86,v:0,trip:0,roll:0}
const oak=new T.TextureLoader().load(window.timber)
oak.wrapT=oak.wrapS=T.RepeatWrapping
uni('oak_wood_planks',oak)
setHeightMap(new Uint8Array(2048*2048*4))
U.fast.value=true
U.movingLens.value=true
renderer.setSize(innerWidth,innerHeight)
camera.aspect=innerWidth/innerHeight
camera.fov=63
camera.updateProjectionMatrix()
renderer.setClearColor(0x96abc3)
window.picture=(id,hour,options,frame)=>{
  Object.assign(p,{model:id,paint:[3,5,4,9,14,13,8,0][id],rpm:740,now:17+frame*.017,heading:3.164,yaw:0,pitch:-.089,steer:0,trip:32541},options)
  const angle=(hour-12.5)*Math.PI/12
  let elev=Math.cos(angle)
  U.day.value=smooth(-.24,.29,elev)
  U.gold.value=1-smooth(0,.99,elev)
  U.clock.value=p.now
  U.eye.value.set(p.x,p.y,p.z)
  p.rain=options.rain===true
  sun.set(Math.sin(angle),Math.max(.14,elev*.76),-.48).normalize()
  const before=performance.now()
  rig(p,hour,p.now,0,p.rain?3:0,driverView({},p,1))
  const built=performance.now()-before
  camera.rotation.set(p.pitch,-p.heading-p.yaw,0,'YXZ')
  for(const ob of scene.children)if(ob.userData.cabin&&ob.visible)ob.material=options.fast?ob.userData.reduced:ob.userData.complete
  if(options.ink)return {image:U.dialInk.value.image.toDataURL('image/png').split(',')[1]}
  renderer.render(scene,camera)
  const image=renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]
  const gl=renderer.getContext()
  const programs=renderer.info.programs.map(t=>t.diagnostics?.runnable).filter(x=>x===false)
  return {image,ms:performance.now()-before,built,error:gl.getError(),faults:programs.length,tris:renderer.info.render.triangles}
}
`,
  },
  bundle: true,
  platform: 'browser',
  write: false,
  target: 'es2022',
})
const args = launchOptions()
args.args = args.args.filter((v) => v !== '--no-sandbox' && v !== '--disable-dev-shm-usage')
const browser = await chromium.launch(args)
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: +width, height: Math.round((+width * 9) / 16) } })
  page.on('pageerror', (e) => {
    errors.push(e)
    console.error(e.stack?.slice(0, 1051))
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('VALIDATE_STATUS')) {
      errors.push(msg.text())
      console.error(msg.text().slice(0, 2100))
    }
  })
  await page.route('**/*', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html', body: '<!DOCTYPE html><body></body>' }),
  )
  await page.goto('https://booth.invalid/?logdepth')
  const oak = 'data:image/jpeg;base64,' + readFileSync('assets/oak_wood_planks.jpg').toString('base64')
  await page.evaluate(
    ([c, t, h]) => {
      window.palmShade = h
      window.cabinLight = c
      window.timber = t
    },
    [process.env.ROUGH === '1' ? null : rawPacket('cabin.bin'), oak, rawPacket('palm.bin')],
  )
  await page.addScriptTag({ content: task.outputFiles[0].text })
  const presets = {
    ink: { ink: true },
    entry: {},
    shelf: { yaw: -0.339, pitch: -0.102 },
    high: { yaw: -1.073, pitch: 0.251 },
    lower: { yaw: -1.611, pitch: -1.136 },
    belt: { yaw: -1.774, pitch: -0.338 },
    reach: { yaw: 1.78, pitch: -0.162 },
    head: { yaw: 0.58, pitch: 0.406 },
    steer: { steer: 0.867, pitch: -0.326 },
    side: { yaw: -0.97, pitch: -0.448 },
    vent: { yaw: 0.672, pitch: -0.4 },
    focus: { pitch: -0.454 },
    near: { pitch: -0.759 },
    gear: { yaw: 0.395, pitch: -0.897 },
    door: { yaw: -1.387, pitch: -0.662 },
    seat: { yaw: 1.44, pitch: -0.716 },
    crown: { yaw: 0.413, pitch: 0.223 },
    wet: { rain: true },
    wetted: { yaw: -1.063, pitch: -0.067, rain: true },
    cabin: { yaw: 1.341, pitch: -0.22 },
    fast: { fast: true },
  }
  let count = 0
  for (let id of models)
    for (let hour of hours.split(','))
      for (let label of views.split(',')) {
        if (!(label in presets)) throw Error('unexpected label')
        const got = await page.evaluate(
          ([i, t, o, f]) => picture(i, t, o, f),
          [+id, +hour, presets[label], count++],
        )
        assert(!got.error && !got.faults && errors.length === 0)
        const name = id + '-' + hour.replace('.', '_') + '-' + label
        writeFileSync(
          out + '/' + name + (label === 'ink' ? '.png' : '.jpg'),
          Buffer.from(got.image, 'base64'),
        )
        console.log(name, got.tris, Math.round(got.ms), Math.round(got.built))
      }
} finally {
  await browser.close()
}
