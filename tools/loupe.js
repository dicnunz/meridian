import { writeFileSync, mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import { catalogue } from '../src/borough/stores/wares.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import assert from 'node:assert/strict'
const [out = 'qa/inspect', keys = '', s = '626', adj = '{}'] = process.argv.slice(2)
const opt = JSON.parse(adj)
let width = Number(s)
const pageCode = (
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
import {Vector3} from 'three'
import {carousel} from './src/borough/stores/loupe.js'
window.capture=()=>{
  let surface=document.querySelector('canvas')
  const stage=carousel(surface,new Vector3(4.93,1.02,3.26))
  let num=0
  window.snap=(row)=>{
    const start=performance.now()
    stage.resize(${width},${width},1)
    stage.present(row)
    stage.set(row)
    const prep=performance.now()
    stage.show()
    const gl=stage.renderer.getContext()
    const raster=new Uint8Array(surface.width*surface.height*4)
    gl.readPixels(0,0,surface.width,surface.height,gl.RGBA,gl.UNSIGNED_BYTE,raster)
    const elapsed=performance.now()-start
    let occupied=0
    let minX=1e5,maxX=0,minY=1e5,maxY=0
    for(let i=3,j=0;i<raster.length;i+=4,j++){
        if(raster[i]<185)continue
        let x=j%surface.width,y=Math.floor(j/surface.width)
        minX=Math.min(minX,x);maxX=Math.max(maxX,x)
        minY=Math.min(minY,y);maxY=Math.max(maxY,y)
        occupied++
    }
    const margin=Math.min(minX,minY,surface.width-maxX,surface.height-maxY)/surface.width
    const mem=stage.renderer.info.memory
    return {elapsed,margin,occupied,gl:gl.getError(),count:++num,prep:prep-start,mem}
  }
}
`,
    },
    write: false,
    bundle: true,
    minify: true,
  })
).outputFiles[0].text
const prog = await chromium.launch(launchOptions())
const error = [],
  metrics = []
mkdirSync(out, { recursive: true })
try {
  const page = await prog.newPage({ viewport: { width, height: width } })
  page.on('pageerror', (e) => {
    console.error(e)
    error.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text())
      error.push(m.text())
    }
  })
  await page.setContent(
    '<body style="margin:0;background:radial-gradient(circle at 48% 51%,#56625a 0%,#253835 55%,#10252a 100%)"><canvas style="width:100%;height:100%;display:block"></canvas></body>',
  )
  await page.addScriptTag({ content: pageCode })
  await page.evaluate(() => capture())
  const names = keys ? keys.split(',') : Object.keys(catalogue)
  for (let name of names) {
    let [kind, v, y, z] = name.split('@')
    assert.ok(kind in catalogue)
    let variant = Number(v ?? names.indexOf(name) + 1)
    const row = { kind, variant, ...opt }
    if (y != null) row.yaw = +y
    if (z != null) row.pitch = +z
    const result = await page.evaluate((a) => snap(a), row)
    metrics.push({ name, ...result })
    console.log(
      name,
      Math.round(result.elapsed),
      result.margin.toFixed(4),
      result.occupied,
      result.mem.geometries,
      result.gl,
    )
    assert.ok(result.occupied > 100)
    assert.equal(result.gl, 0)
    assert.equal(error.length, 0)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 96 })
  }
  writeFileSync(out + '/result.json', JSON.stringify({ metrics, error }))
} finally {
  await prog.close()
}
