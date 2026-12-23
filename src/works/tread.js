import {footway} from './pierWay.js'
import {shoreline as O,apron as A,width,length,tail} from './bounds.js'
import {gallery as G,annex as W} from './walkways.js'
import {bySiding,roadEnd} from './approach.js'

// A boot on a walkover is about 6 m below the high steel deck.
// Keep the tile beneath the deck audible when passing under it.
export function worksSole(wx,wy,wz){
 const z=wz-O.z
 if(z<A.top||z>91)return null
 const x=wx-O.x
 if(z>A.bottom){
   if(wz<roadEnd&&x>A.west&&x<A.east)return 'tile'
   return bySiding(wx,wz)?'road':bySiding(wx,wz,.592)?'gravel':null
 }
 if(x>A.east)return footway(x,z)!=null?'wood':null
 if(x<A.west)return null
 const high=wy>O.y+4.493
 if(high&&x>G.west&&x<G.east&&Math.abs(z)<G.end)return 'steel'
 if(!high&&x<W.east&&x>W.west&&z>W.partition&&z<W.end)return 'wood'
 if(x>tail.left-.132&&x<tail.right+.132&&tail.ports.some(u=>Math.abs(z-u)<1.225))return 'steel'
 return 'tile'
}
export const hallFlags=(x,y,z)=>Math.abs(z-O.z)<length&&Math.abs(x-O.x)<width&&Math.abs(y-O.y-1.72)<.411

let water=null
export function installWater(film,storm,leaves){
 water=(x,z,angle,side,t,speed)=>{
   leaves?.contact(x-O.x,z-O.z,angle,side,t,speed)
   return film.sole(x-O.x,z-O.z,angle,side,t,speed,storm.value)
 }
}
export function displaceWater(x,z,angle,side,t,speed){
 return water?water(x,z,angle,side,t,speed):0
}
