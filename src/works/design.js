import {benches} from './furniture.js'
import {gantry} from './gantry.js'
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
export function construct(){
 const g=new Casting()
 paving(g)
 walls(g)
 roof(g)
 engines(g)
 plumb(g)
 typography(g)
 circuits(g)
 rails(g)
 gantry(g)
 benches(g)
 growth(g)
 const parts=g.finish()
 prepareMotion(parts)
 return parts
}
