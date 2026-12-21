import {Casting} from './casting.js'
import {walls} from './mason.js'
import {roof} from './roof.js'
import {paving} from './paving.js'
export function construct(){
 const g=new Casting()
 paving(g)
 walls(g)
 roof(g)
 return g.finish()
}
