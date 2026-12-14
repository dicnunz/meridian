import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { readFileSync } from 'node:fs'
const bin = readFileSync('assets/furnishings.dat').toString('base64')
const pigment = readFileSync('assets/velvet.webp').toString('base64')
const r = await build({
  stdin: {
    contents: `
import * as T from 'three'
import {unpack} from './src/packed.js'
async function main(){
 const models=unpack(Uint8Array.from(atob('${bin}'),c=>c.charCodeAt(0)),Array(21))
 const tx=await new T.TextureLoader().loadAsync('data:image/webp;base64,${pigment}')
 tx.colorSpace=T.SRGBColorSpace
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const size=309
 renderer.setSize(7*size,3*size)
 renderer.setClearColor(0x474849)
 document.body.appendChild(renderer.domElement)
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(-.5,.5,.5,-.5,.02,30)
 const mat=new T.MeshStandardMaterial({map:tx,side:T.DoubleSide,alphaTest:.38})
 const light=new T.DirectionalLight(0xffeed0,2.34)
 light.position.set(.4,.81,.6)
 scene.add(light,new T.HemisphereLight(0xdce5ff,0xffe9db,1.68))
 renderer.setScissorTest(true)
 for(let [id,m] of models.entries()){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(m.positions,3))
  g.setAttribute('normal',new T.BufferAttribute(m.normal,3,true))
  g.setAttribute('uv',new T.BufferAttribute(m.uv,2,true))
  g.setIndex(new T.BufferAttribute(m.indices.slice(0,m.near),1))
  const item=new T.Mesh(g,mat)
  item.position.set(0,-.5*m.dims[1],0)
  scene.add(item)
  camera.zoom=.805/Math.max(...m.dims)
  camera.position.set(3,3.9,7.3)
  camera.lookAt(0,0,0)
  camera.updateProjectionMatrix()
  renderer.setViewport((id%7)*size,(2-Math.floor(id/7))*size,size,size)
  renderer.setScissor((id%7)*size,(2-Math.floor(id/7))*size,size,size)
  renderer.render(scene,camera)
  scene.remove(item)
 }
 window.done=true
}
main()
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  minify: true,
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 2163, height: 927 } })
  page.on('pageerror', console.log)
  await page.setContent('<body style="margin:0"></body>')
  await page.addScriptTag({ content: r.outputFiles[0].text })
  await page.waitForFunction(() => window.done, {}, { timeout: 90000 })
  await page.screenshot({ path: process.argv[2] || '/tmp/tableau.jpg', quality: 96 })
} finally {
  await browser.close()
}
