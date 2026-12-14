import fs from 'node:fs'
import path from 'node:path'
// Optional instrumentation for pacing.js. Costs do not include GPU time.
// Keep the shipped path free of timing reads and diagnostic state.
const phaseNames = {
  main: 'pollPad move liveLine resize world town plants blades turf grass wheat groundCover actors matches fieldwork cattle deer dry insects weather details cabin hall car game explorer rider terrace terraces rail ships spine terminal letterBox tram balloon planes draw hud ambience',
  life: 'visitors traffic customers marketGuests parkedCars gulls environment',
  objects: 'edges water homes shops',
  nature: 'trees near gardenTrees',
}
const prelude = `
window.frameCosts = Object.create(null)
window.account = function(name,start){
 let d = performance.now()-start
 const o = window.frameCosts[name] ||= {total:0,max:0,count:0,above:[]}
 o.total+=d
 o.max=Math.max(o.max,d)
 o.count++
 if(d>4)o.above.push([window.frameNumber,+d.toFixed(1)])
}`
export function instrument() {
  return {
    name: 'pacing',
    setup(build) {
      build.onLoad({ filter: /src\/(main|life|objects|nature)\.js$/ }, (args) => {
        const file = path.basename(args.path, '.js')
        const names = phaseNames[file].split(' ')
        let src = fs.readFileSync(args.path, 'utf8')
        const pattern = new RegExp('^( +)(' + names.join('|') + ')(\\([^;\n]*?\\))$', 'gm')
        src = src.replace(pattern, (match, indent, call, params) => {
          if (params.includes('{') && !['traffic', 'parkedCars', 'draw'].includes(call)) return match
          if (params.includes('return (') || params.includes('function ') || params.includes(') {'))
            return match
          return (
            indent +
            '{let at=performance.now();' +
            call +
            params +
            ';window.account("' +
            file +
            '.' +
            call +
            '",at)}'
          )
        })
        if (file === 'main') {
          src =
            prelude +
            '\n' +
            src.replace(
              '  await textures()',
              "  if(new URLSearchParams(location.search).has('calc')){renderer.render=()=>{};renderer.setRenderTarget=()=>{}}\n  await textures()",
            )
        }
        return { contents: src, loader: 'js' }
      })
    },
  }
}
