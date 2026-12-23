import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
// Optional test build. Preserve the simulation, workers, world,
// obstruction structures and all mesh construction. Prepare the
// opening view without waiting for the first photograph to render.
export function calibrate(){
  assert.equal(process.env.MERIDIAN_BUILD, 'qa/works/tmp/practice')
  return {name:'practice',setup(builder){
    builder.onLoad({filter:/src\/(motion|main)\.js$/}, ({path})=>{
      let contents=readFileSync(path,'utf8')
      if(path.endsWith('motion.js')){
        contents=contents.replace('export function move(dt) {',
          'globalThis.marchParts={pace,glide,spring,eyeMotion};\nexport function move(dt) {')
          .replace(/\b(pace|glide|spring|eyeMotion)\(/g,'globalThis.marchParts.$1(')
        assert(contents.includes('globalThis.marchParts.pace('))
      }else{
        const anchor='  prepareEntry()\n  const parallel ='
        assert(contents.includes(anchor))
        contents=contents.replace(anchor,`  prepareEntry()
  if (test && params.has('practice')) {
    world(undefined, undefined, new Set())
    reveal()
    return
  }
  const parallel =`)
      }
      return {contents,loader:'js'}
    })
  }}
}
