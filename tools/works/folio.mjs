import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {folio} from '../../src/works/folio.js'
import {drawing} from './drawing.mjs'
import {printshop} from './press.mjs'
import {ceramic} from './ceramic.mjs'
const dir='qa/works/print'
mkdirSync(dir,{recursive:true})
const p=drawing(folio,336244)
ceramic(p)
printshop(p)
writeFileSync(dir+'/folio.svg',p.output(2048))
execFileSync('inkscape',[dir+'/folio.svg','--export-filename='+dir+'/folio.png','--export-width=2048'])
execFileSync('ffmpeg',['-loglevel','error','-y','-i',dir+'/folio.png','-c:v','libwebp','-quality','95','-compression_level','5','assets/folio.webp'])
execFileSync('convert',['assets/folio.webp','-resize','1112x1112',dir+'/folio.jpg'])
