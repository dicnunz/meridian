import { meshBytes } from '../../archive.js'
import { Cutting } from './cutting.js'
import { fieldLeg,fieldSleeve } from './workwear.js'
import { fieldBoot } from './boots.js'

import { fieldGlove,gripLamp } from './hands.js'
import { fieldCoat } from './coat.js'

function exposure(){
 if(typeof wardrobeData==='undefined'||!Array.isArray(wardrobeData)||!wardrobeData[4])return null
 return meshBytes(wardrobeData[4])
}
export function fieldKit(shade=exposure()){
 const g=new Cutting()
 for(let k=0;k<2;k++){
    fieldLeg(g,k)
    fieldBoot(g,k)
    fieldSleeve(g,k)
    fieldGlove(g,k)
 }
 fieldCoat(g)
 gripLamp(g)
 const coat=g.finish()
 if(shade){
    const cuts=coat.attributes.stitch
    const {count}=cuts
    const meta=new DataView(shade.buffer,shade.byteOffset,8)
    if(shade.length!==count+8||meta.getUint32(0,true)!==count||meta.getUint32(4,true)*3!==coat.index.count)
       throw new Error('Stale field clothing')
    for(let i=0;i<count;i++){
       const light=shade[i+8]/63
       cuts.setZ(i,cuts.getZ(i)*(.253+.747*light))
    }
 }
 return coat
}
