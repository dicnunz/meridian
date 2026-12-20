// Compile the real offscreen and display materials before loading a
// survey. This also covers history, synthetic depth and the motion light
// pass, which aren't members of the landscape scene.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { launchOptions } from '../chromium.js'
import assert from 'node:assert/strict'
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {renderer,camera,lens,U} from './src/render.js'
import {Mesh,Scene,WebGLRenderTarget} from 'three'
const gl=renderer.getContext()
const found=[]
const target=new WebGLRenderTarget(1,1,{depthBuffer:false})
for(const fast of [true,false]){
  const seen=lens.firstExposure(fast,true)
  for(const which of ['sun','view']) for(const [material,shape] of seen[which]){
    const scene=new Scene()
    scene.add(new Mesh(shape,material))
    renderer.setRenderTarget(which==='sun'?target:null)
    renderer.compile(scene,camera)
    const program=renderer.properties.get(material).currentProgram
    if(!gl.getProgramParameter(program.program,gl.LINK_STATUS)){
      throw Error(gl.getProgramInfoLog(program.program)+' '+gl.getShaderInfoLog(program.fragmentShader))
    }
    const maps=program.getUniforms().seq.filter(u=>u.type===gl.SAMPLER_2D)
    if(maps.length>gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS))throw Error('Too many samplers')
    for(const u of program.getUniforms().seq){
      if(!material.uniforms[u.id])throw Error('No uniform '+u.id)
    }
    found.push({fast,which,samplers:maps.map(m=>m.id),lines:material.fragmentShader.split('\\n').length})
  }
}
window.opticalChecks=found
`,
  },
  bundle: true,
  write: false,
  target: 'es2020',
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const result = await page.evaluate(() => window.opticalChecks)
  assert(!errors.length, errors.join('\n').slice(-2700))
  assert(result.length >= 9)
  console.log(result)
} finally {
  await browser.close()
}
