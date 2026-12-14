import { chromium } from 'playwright'
import { build } from 'esbuild'
import { launchOptions } from './chromium.js'
import assert from 'node:assert/strict'
// Link material pairs without constructing the world or loading textures.
// Use the same preamble and defines that the application uses.
const names = process.argv.slice(2)
const configs = names.length
  ? names
  : [
      'borough/clay,elevationVertex,elevationSurface',
      'borough/clay,elevationVertex,exchangeSurface',
      'borough/bitumen,roadVertex,roadSurface',
    ]
const code = configs.map((entry, i) => {
  const [file, v, f] = entry.split(',')
  if (!/^[\w/]+$/.test(file) || !/^\w+$/.test(v) || !/^\w+$/.test(f))
    throw Error('Use path,vertexName,surfaceName')
  return `import {${v} as v${i},${f} as f${i}}from './src/${file}.js';test('${f}',v${i},f${i});`
})
const contents = `
import {shader,renderer,camera}from './src/render.js'
import {Scene,Mesh,BoxGeometry} from 'three'
window.results=[]
function test(name,v,f){
 const full=shader(v,f)
 for(const m of [full,full.economy]){
   const scene=new Scene()
   const o=new Mesh(new BoxGeometry(),m)
   o.frustumCulled=false
   scene.add(o)
   renderer.compile(scene,camera)
   const p=renderer.properties.get(m).currentProgram
   const gl=renderer.getContext()
   const linked=gl.getProgramParameter(p.program,gl.LINK_STATUS)
   if(!linked)throw Error(name+' compile failed '+gl.getProgramInfoLog(p.program)+' '+gl.getShaderInfoLog(p.fragmentShader))
   const maps=p.getUniforms().seq.filter(u=>[gl.SAMPLER_2D,gl.SAMPLER_CUBE,gl.SAMPLER_3D].includes(u.type)).map(u=>u.id)
   window.results.push({name,detail:m===full?'high':'economy',maps})
 }
}
${code.join('\n')}
`
const js = await build({
  stdin: { resolveDir: process.cwd(), contents },
  bundle: true,
  write: false,
  target: 'es2020',
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (err) => errors.push(err.stack))
  await page.addScriptTag({ content: js.outputFiles[0].text })
  const r = await page.evaluate(() => window.results)
  assert(!errors.length, errors.join('\n').slice(-3800))
  assert.equal(r.length, configs.length * 2)
  for (let p of r) {
    console.log(p.name, p.detail, p.maps.length, p.maps.join(' '))
    assert(p.maps.length <= 16)
  }
} finally {
  await browser.close()
}
