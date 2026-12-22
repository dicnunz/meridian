import fs from 'node:fs'
import path from 'node:path'
// Optional instrumentation for pacing.js. Costs do not include GPU time.
// Keep the shipped path free of timing reads and diagnostic state.
const phaseNames = {
  main: 'pollPad move liveLine resize world town plants blades turf grass wheat groundCover actors matches fieldwork cattle deer dry insects weather details cabin hall car game explorer rider terrace terraces rail ships spine terminal letterBox tram balloon planes draw hud ambience panorama visible skyLayer steam fibres mill fair islands aerial dogs station streets draw openStream',
  life: 'visitors traffic customers marketGuests parkedCars gulls environment',
  objects: 'edges water homes shops',
  nature: 'trees near gardenTrees',
}
const prelude = `
window.frameCosts = Object.create(null)
window.bootCosts = Object.create(null)
window.boot = function (name, callback) {
 const t=performance.now(), value=callback()
 const finish=v=>{window.bootCosts[name]=+(performance.now()-t).toFixed(2);return v}
 return value?.then ? value.then(finish) : finish(value)
}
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
      build.onLoad({ filter: /src\/(?:lettering|borough\/(?:display|roadside))\.js$/ }, (args) => {
        let src = fs.readFileSync(args.path, 'utf8')
        const names =
          /\b(makeGarden|roadside|shadowPlate|installPaintings|installElevations|installUtility|pots|canopyModel|fitShops|openBusinesses|directoryOfHouses|guildRooms|overhead|electric|avenueTrees|installStreetKit|makePlaces|surveyRoofs|installParks|publicPlaces|registerSurvey|installFootways|fitDawn|windowSurvey|plantStands|plantBeds|plateType|directories|makeLegends|cityGraphics)\(/g
        const samples = []
        for (const match of src.matchAll(names)) {
          const i = match.index
          if (src.slice(i - 10, i).includes('function')) continue
          let depth = 1,
            end = names.lastIndex || i + match[0].length
          while (depth && end < src.length) {
            const c = src[end++]
            if (c === '(') depth++
            if (c === ')') depth--
          }
          if (depth || end >= src.length) throw Error('Bad marker ' + match[1])
          samples.push([i, end, match[1]])
        }
        for (const [i, end, name] of samples.reverse())
          src =
            src.slice(0, i) + "window.boot('" + name + "',()=>" + src.slice(i, end) + ')' + src.slice(end)
        return { contents: src, loader: 'js' }
      })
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
          const timeCall = (name) => "window.boot('" + name.split('(')[0] + "',()=>" + name + ')'
          src = src
            .replace(
              /^( {2,4})(signs|terrain|outcrop|cascade|sky|seaWalls|input|preparePlaces)\(\)$/gm,
              (_, pad, name) => pad + timeCall(name + '()'),
            )
            .replace(/^( {2,4})(?:const )?\w+ = ([\w.]+\(.*?\)),?$/gm, (s, pad, call, index, full) =>
              index > full.indexOf('init() {') && index < full.indexOf('  let last = 0,')
                ? s.replace(call, timeCall(call))
                : s,
            )
            .replace(
              'await placeCity(baseCity, showStage)',
              'await ' + timeCall('placeCity(baseCity, showStage)'),
            )
            .replace('    service(streetPlan())', "    window.boot('junctions',()=>service(streetPlan()))")
            .replace('  await openWorks()', "  await window.boot('openWorks',openWorks)")
            .replace('    construct(),', '    ' + timeCall('construct()') + ',')
            .replace('    fittingRoom(),', '    ' + timeCall('fittingRoom()') + ',')
            .replace(
              'textures().then(signs)',
              timeCall('textures()') + '.then(()=>' + timeCall('signs()') + ')',
            )
            .replace('height.then(prepareCity)', 'height.then(()=>' + timeCall('prepareCity()') + ')')
            .replace(
              'async function init() {',
              "async function init() {\n  if(new URLSearchParams(location.search).has('calc')){renderer.initRenderTarget=renderer.copyTextureToTexture=renderer.render=renderer.setRenderTarget=()=>{}}",
            )
            .replace('      draw(\n', '      const drawBegan = performance.now()\n      draw(\n')
            .replace(
              '    }\n  }\n  if (test)\n    window.check',
              "      window.account('main.draw',drawBegan)\n    }\n  }\n  if (test)\n    window.check",
            )
          if (process.env.MERIDIAN_CAYS_PROOF) {
            // Local plate maker. Keep the same renderer and survey loaded
            // while iterating on the shape of a building or boat.
            src =
              "import * as testMaterials from './render.js'\nimport * as testLand from './land.js'\nimport * as testQueue from './streaming.js'\nimport * as testThree from 'three'\n" +
              src
                .replace(
                  /^\s+islands\s*=.*lightShips\(\).*,$/m,
                  '\n    islands=(p,t)=>window.sheetUpdate?.(p,t),',
                )
                .replace('window.check = {', 'window.check = {testMaterials,testLand,testQueue,testThree,')
            if (!src.includes('window.sheetUpdate')) throw Error('Proof view was not attached')
          }
          src = prelude + '\n' + src
        }
        return { contents: src, loader: 'js' }
      })
    },
  }
}
