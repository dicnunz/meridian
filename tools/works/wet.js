// Run from the repository root. "install" publishes to the local asset
// directory only. Rendering tools can also use a temporary study.
import {poolSurvey,weeps} from '../../src/works/seepage.js'
import {resolve} from 'node:path'
import {mkdirSync,copyFileSync,statSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const file=resolve(process.argv[2]||'qa/works/tmp/wet')
mkdirSync(file,{recursive:true})
const target=resolve('assets/cistern.webp')
const path=resolve('assets/foundry.webp')
const source=resolve('tools/works/wet.cpp')
const run=(cmd,args,opts={})=>execFileSync(cmd,args,{cwd:file,stdio:['pipe','pipe','inherit'],maxBuffer:1<<24,...opts})
const {width,height,resolution}=poolSurvey
if(width!==704||height!==1664||resolution!==32)throw Error('Check wet.cpp plate size')
run('g++',['-O3','-std=c++17','-ffp-contract=off','-Wall','-Wextra',source,'-o','wet'])
const ff=(...args)=>run('ffmpeg',['-threads','2','-v','error','-y',...args])
ff('-i',path,'-vf','crop=960:960:960:1920','-f','rawvideo','-pix_fmt','rgb24','stone.rgb')
const input=[weeps.length,...weeps.map(({x,z,load})=>[x,z,load].join(' '))].join('\n')+'\n'
const output=run('./wet',[],{input})
if(output.length!==width*height*3)throw Error('Incomplete survey')
writeFileSync(file+'/plate.raw',output)
ff('-f','rawvideo','-s',width+'x'+height,'-pix_fmt','rgb24','-i','plate.raw',
 '-vcodec','libwebp','-compression_level','6','-quality','96','cistern.webp')
console.log(statSync(file+'/cistern.webp').size,'bytes')
if(process.argv.includes('install'))copyFileSync(file+'/cistern.webp',target)
