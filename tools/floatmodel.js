// Isolate the cabin, glazing and animated linkages from the landscape.
import { build } from 'esbuild'
import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [name = 'floatmodel', width = 1016] = process.argv.slice(2)
const output = 'qa/' + name
fs.mkdirSync(output, { recursive: true })
const test = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import {U,renderer,textures,camera,scene} from './src/render.js'
    import {aircraft} from './src/lark.js'
    import {boardFloat,airView,trimFlight,flyFloat} from './src/flying.js'
    import {ports} from './src/airroute.js'
    async function run(){
      await textures()
      const plane=aircraft(),p={now:0,dist:0}
      boardFloat(p,ports[0])
      const gl=renderer.getContext()
      const w=${+width},h=Math.round(w*.58)
      renderer.setClearColor(0x9aa7a9)
      renderer.setSize(w,h)
      U.day.value=1
      U.gold.value=.165
      U.fast.value=true
      U.sun.value.set(-.568,.945,-.43).normalize()
      U.pixels.value.set(w,h)
      camera.aspect=w/h
      trimFlight(p)
      window.pose=(cabin,yaw=0,pitch=-.124,fov=59,clock=0)=>{
        p.plane.outside=!cabin
        p.yaw=p.heading+yaw
        p.pitch=pitch
        camera.fov=fov
        camera.updateProjectionMatrix()
        if(clock)for(let j=0;j<clock*60;j++){
          p.now+=1/60
          flyFloat(p,1/60,0,0,0,0)
        }
        p.yaw=p.heading+yaw
        p.pitch=pitch
        plane(p,p.now)
        const reverse=scene.children.find(o=>o.userData.kind==='plane').material.defines.INVERSE_Z
        if(reverse)renderer.state.buffers.depth.setReversed(true)
        renderer.render(scene,camera)
        if(reverse)renderer.state.buffers.depth.setReversed(false)
        return [renderer.domElement.toDataURL('image/jpeg',.978).split(',')[1],gl.getError(),renderer.info.render.triangles]
      }
      window.ready=true
    }
    run().catch(e=>{console.error(e.stack);window.ready='error'})
  `,
  },
  target: 'es2020',
  minify: true,
  bundle: true,
  write: false,
})
const files = {
  'height.png': 'data:image/png;base64,' + fs.readFileSync('assets/height.png').toString('base64'),
}
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ offline: true, viewport: { width: +width, height: +width } })
  let failures = []
  page.on('pageerror', (e) => {
    console.error(e)
    failures.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      failures.push(m.text())
      console.error(m.text().slice(0, 1289))
    }
  })
  await page.setContent('<!doctype html><html><body></body></html>')
  await page.addScriptTag({
    content: 'const files=' + JSON.stringify(files) + ';' + test.outputFiles[0].text,
  })
  await page.waitForFunction(() => window.ready, {}, { timeout: 135000 })
  assert.equal(await page.evaluate(() => window.ready), true)
  for (let [name, ...args] of [
    ['rear', false, 0, -0.17, 44],
    ['front', false, 2.581, -0.226, 35],
    ['cockpit', true, 0, -0.074, 65],
    ['profile', false, 1.632, -0.199, 34],
    ['plan', false, 0.019, -1.228, 55],
    ['face', false, 3.14, -0.132, 38],
    ['wing', true, -1.168, 0.103, 72],
    ['bezel', true, 0.376, -0.417, 46],
    ['top', false, 2.373, -0.67, 51],
    ['under', false, 0.761, 0.271, 38, 54],
    ['flight', true, 0, -0.087, 65],
    ['rearview', false, 0, -0.211, 55, 22],
    ['turn', false, -1.16, -0.118, 43, 31],
    ['bank', true, 0, -0.068, 65],
  ]) {
    const [data, err, n] = await page.evaluate((args) => pose(...args), args)
    assert.equal(err, 0)
    assert.equal(failures.length, 0)
    fs.writeFileSync(output + '/' + name + '.jpg', Buffer.from(data, 'base64'))
    console.log(name, n)
  }
} finally {
  await browser.close()
}
