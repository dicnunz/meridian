import {benchWall} from './benchWall.js'
import {mooring} from './warps.js'
import {landing} from './landing.js'
import {crestWall} from './outfallWall.js'
import {packetPier} from './packetPier.js'
import {incline} from './ramp.js'
import {stores} from './receiving.js'
import {civic} from './civic.js'
import {lodge} from './gates.js'
import {inventory} from './inventory.js'
import {pressureLine} from './line.js'
import {gravelField} from './scree.js'
import {freight} from './freight.js'
import {publicArt} from './artwork.js'
import {electrics} from './electrics.js'
import {archiveRoom} from './records.js'
import {shop} from './shop.js'
import {access} from './bridge.js'
import {benches} from './furniture.js'
import {gantry} from './gantry.js'
import {slip} from './catwalk.js'
import {rails} from './rails.js'
import {growth} from './growth.js'
import {plumb} from './delivery.js'
import {circuits} from './circuits.js'
import {typography} from './indicators.js'
import {engines} from './engines.js'
import {prepareMotion} from './crank.js'
import {Casting} from './casting.js'
import {walls} from './mason.js'
import {roof} from './roof.js'
import {paving} from './paving.js'
import {gullies} from './grilles.js'
export function construct(){
 const g=new Casting()
 paving(g)
 walls(g)
 packetPier(g)
 crestWall(g)
 landing(g)
 mooring(g)
 access(g)
 shop(g)
 archiveRoom(g)
 electrics(g)
 roof(g)
 engines(g)
 plumb(g)
 typography(g)
 circuits(g)
 rails(g)
 slip(g)
 lodge(g)
 civic(g)
 stores(g)
 incline(g)
 gantry(g)
 benches(g)
 pressureLine(g)
 inventory(g)
 publicArt(g)
 freight(g)
 gravelField(g)
 growth(g)
 gullies(g)
 benchWall(g)
 const parts=g.finish()
 // The glazing has no lightmap. Preserve its corner coordinates so
 // condensation and rain can stop against the rebate of each sash,
 // even on an open leaf which has turned away from the wall.
 for(const part of parts)if(part.options.glass){
    for(let j=0;j<part.count*4;j++){
       const i=j%4,offset=j*14
       // Phase the rain independently per rectangular pane. Keep
       // triangulated fan lights on one continuous sheet.
       const a=(j-i)*14
       const fan=part.data[a]===part.data[a+42]&&part.data[a+1]===part.data[a+43]&&part.data[a+2]===part.data[a+44]
       const id=part.name==='leaded'&&!fan?1+((j>>2)%4093):0
       part.data[offset+12]=id*2+(i===1||i===2?1.05:.05)
       part.data[offset+13]=i>=2?1:0
    }
 }
 prepareMotion(parts)
 return parts
}
