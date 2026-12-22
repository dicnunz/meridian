// Fit the production meshes to a temporary neutral display so the real
// shader, exposure and UVs can be proofed without a complete JIT per change.
import { build } from 'esbuild'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const test = `
import {Batch} from './src/batch.js'
import {arrange} from './src/downtown/display/stock.js'
export function make(p,genre,n,offset,seed,side){
 const B=new Batch(true)
 const code=17*(seed+19)
 const card={genre,brand:'Hale',name:'Hale & Co.',trade:genre,code}
 const distance=n>2?3.77:2.81
 B.origin(p.x+side,p.y-1.029,p.z-distance,0)
 for(let j=0;j<n;j++){
  const x=(j-(n-1)*.5)*2.134, key=(10017+seed)*7+19*(offset+j)
  B.box(x,1.08,-.671,2.134,3.86,.39,0x2c3735,58)
  B.box(x,-.318,-.079,2.134,.405,1.369,0x504334,51)
  B.box(x,2.352,-.087,2.134,.41,1.384,0x453e35,51)
  for(let dir of [-1,1])B.box(x+dir*1.05,1.017,-.052,.033,2.45,.989,0x775731,14)
  if(!arrange(B,x,0,0,2.063,2.177,.816,0x894835,key,card,j+offset)) throw Error(genre)
 }
 for(let k=0;k<B.profiles.length;k++)B.profiles[k]=(243<<16)|(B.profiles[k]&65535)
 return B.build()
}
`
export async function audit(page, o) {
  const app = await build({
    stdin: { contents: test, resolveDir: process.cwd() },
    minify: true,
    write: false,
    bundle: true,
    platform: 'browser',
    format: 'iife',
    globalName: 'QAWindows',
  })
  await page.addScriptTag({ content: app.outputFiles[0].text })
  const out = o.out || 'booth'
  assert(/^[a-zA-Z0-9_.-]+$/.test(out))
  const dir = 'qa/' + out
  mkdirSync(dir, { recursive: true })
  const results = {}
  for (const id of o.ids.split(',')) {
    assert(/^[a-zA-Z0-9_.-]+$/.test(id))
    const [genre, offset = '0'] = id.split('.')
    const { image, ...log } = await page.evaluate(
      ({ o, genre, offset }) => {
        const { scene, p, stand, frame, settings: s, renderer: r } = check,
          gl = r.getContext()
        const t = 8.22
        const side = o.side || 0
        const count = o.n || 3
        const v = {
          at: [13284.16, -33126.56],
          yaw: Math.atan2(side, count > 2 ? 3.77 : 2.81),
          pitch: 0,
          hour: o.hour || 16.61,
          weather: 0,
          time: t,
          slug: 'proof',
        }
        stand(v)
        Object.assign(s, {
          scale: o.scale || 0.97,
          cycle: 0,
          fov: o.fov || (count > 2 ? 52.2 : 49.9),
          lamp: false,
        })
        const sample = scene.children.find((ob) => ob.userData.kind === 'porches')
        if (!sample) throw Error('missing porches')
        const mesh = new sample.constructor(
          window.QAWindows.make(p, genre, count, +offset, o.seed || 1327, side),
          sample.userData.complete || sample.material,
        )
        Object.assign(mesh.userData, {
          complete: mesh.material,
          reduced: sample.userData.reduced || mesh.material,
        })
        mesh.frustumCulled = false
        mesh.layers.enable(1)
        scene.add(mesh)
        try {
          const now = performance.now()
          frame(now, undefined, t)
          const image = r.domElement.toDataURL('image/jpeg', 0.978).slice(23)
          if (gl.getError() || gl.isContextLost()) throw Error('Test context lost')
          return {
            image,
            quads: mesh.geometry.getAttribute('position').count / 4,
            ms: Math.round(performance.now() - now),
          }
        } finally {
          scene.remove(mesh)
          mesh.geometry.dispose()
        }
      },
      { o, genre, offset },
    )
    results[id] = log
    writeFileSync(dir + '/' + id + '.jpg', Buffer.from(image, 'base64'))
  }
  return { summary: results }
}
