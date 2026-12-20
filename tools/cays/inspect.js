// Link the island programs with the production shader library without
// waiting for all the unrelated assets. The full browser test also
// exercises them with the lake mirror, foliage and three depth paths.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { launchOptions } from '../chromium.js'
const script = (
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {slips} from './src/cays/slips.js'
 import {scene,camera,renderer} from './src/render.js'
 import {pose} from './src/cays/lots.js'
 window.result=()=>{
  const unit=slips()
  unit.add('inspect',f=>{f.box(0,0,0,1,1,1,0xffffaa);f.light(0,1,0,1)},[pose(0,0,0)],[105])
  unit.link()
  const reports=[]
  const gl=renderer.getContext()
  for(const key of ['complete','reduced','caster']){
   const models=scene.children.filter(o=>o.userData.kind?.startsWith('cays-'))
   for(const ob of models){
    const m=key==='caster'?ob.userData.complete.caster:ob.userData[key]
    if(!m)continue
    ob.material=m
    const group={traverse(fn){fn(ob)},traverseVisible(fn){fn(ob)},background:null,environment:null}
    renderer.compile(group,camera,scene)
    const p=renderer.properties.get(m).currentProgram
    const ok=p&&gl.getProgramParameter(p.program,gl.LINK_STATUS)
    const result={key,program:ob.userData.kind,ok}
    if(!ok){
      result.log=p?gl.getProgramInfoLog(p.program):'missing'
      if(p){
       for(const shader of [p.vertexShader,p.fragmentShader]){
        let log=gl.getShaderInfoLog(shader)
        if(log){
         const pos=Number(log.match(/ERROR: \\d+:(\\d+)/)?.[1])
         const source=gl.getShaderSource(shader)
         result.error=log+' '+source.split('\\n').slice(pos-3,pos+2).join('\\n')
        }
       }
      }
    }
    reports.push(result)
   }
  }
  return reports
 }
`,
    },
    bundle: true,
    write: false,
    minify: false,
    target: 'es2020',
  })
).outputFiles[0].text
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e))
  await page.addScriptTag({ content: script })
  const q = await page.evaluate(() => window.result())
  console.log(q)
  assert.equal(q.length, 5)
  assert(q.every((x) => x.ok))
} finally {
  await browser.close()
}
