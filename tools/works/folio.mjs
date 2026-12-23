import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {safety} from './safety.mjs'
import {waterside} from './waterside.mjs'
import {folio,bedHeight,bedWidth} from '../../src/works/folio.js'
import {drawing} from './drawing.mjs'
import {printshop} from './press.mjs'
import {carpet} from './carpet.mjs'
import {storesPress} from './storesPress.mjs'
import {deskPress} from './deskPress.mjs'
import {ceramic} from './ceramic.mjs'
const dir='qa/works/print'
mkdirSync(dir,{recursive:true})
const p=drawing(folio,336244)
ceramic(p)
printshop(p)
waterside(p)
safety(p)
deskPress(p)
carpet(p)
storesPress(p)
writeFileSync(dir+'/folio.svg',p.output(bedWidth,bedHeight))
execFileSync('inkscape',[dir+'/folio.svg','--export-filename='+dir+'/folio.png','--export-width='+bedWidth])
execFileSync('ffmpeg',['-loglevel','error','-y','-i',dir+'/folio.png','-c:v','libwebp','-quality','95','-compression_level','5','assets/folio.webp'])
execFileSync('convert',['assets/folio.webp','-resize','1112x1530',dir+'/folio.jpg'])
