import assert from 'node:assert/strict'
import {fleetNear} from '../../src/valley/keel/traffic.js'
import {audit as photograph} from './lakeSequence.js'

// Camera marks relative to the sailing rig at the specified time.
const marks={
 windward:[-17,1.65,1.53,0,4.46,.0,59],
 passing:[11.31,2.75,-3.88,0,2.48,.0,55],
 helm:[-3.12,2.478,-4.846,0,2.346,-4.053,44],
 cockpit:[-.683,3.857,-8.217,.0,2.275,-4.144,49],
 forestay:[.41,9.126,11.393,0,2.417,1.027,61],
 bow:[-2.71,2.087,10.041,0,1.224,2.068,52],
 thimble:[-8.434,12.913,-.538,.0,10.31,-.213,54],
 air:[-17.15,24.831,-18.723,0,.01,-.142,54],
 chase:[4.351,1.86,-18.264,0,3.745,-2.31,56],
 sun:[-32.164,2.168,-6.41,0,5.512,0,45],
 setting:[-34.29,2.14,-12.259,0,6.631,0,53,17.831],
 dark:[-15.892,1.894,-8.28,0,5.006,0,53,19.331],
 wet:[-12.561,2.76,6.682,0,3.946,0,62,15.28,3],
 dock:[-7.83,2.321,-7.974,0,1.993,-2.342,62,16.11,0,3264],
 cove:[14.15,4.23,-9.371,0,4.144,0,65,16.11,0,3266],
}
export async function audit(page,o={}){
 const poses=o.poses||Object.keys(marks)
 const custom={}
 for(let key of poses){
   if(!marks[key])continue
   const [x,y,z,a,b,c,fov,hour=16.11,weather=0,id=0]=marks[key]
   const time=o.time??33.731
   let ship
   fleetNear(40,-26000,time,385,v=>{if(v.id===id)ship={...v}})
   assert(ship)
   const {dx,dz}=ship
   const aimX=(a-x)*dz+(c-z)*dx,aimZ=-(a-x)*dx+(c-z)*dz
   custom[key]={at:[ship.x+x*dz+z*dx,ship.z-x*dx+z*dz],
     y,yaw:Math.atan2(aimX,-aimZ),pitch:Math.atan2(b-y,Math.hypot(aimX,aimZ)),hour,weather,time,fov}
 }
 const q=await photograph(page,{...o,custom,poses})
 const info=await page.evaluate(()=>{
    const parts=check.scene.children.filter(m=>m.userData.kind==='sailing'&&m.visible)
    return parts.map(o=>({mask:o.layers.mask,n:o.geometry.index.count/3,x:o.position.x,z:o.position.z}))
 })
 console.log('sailing drawables',info.length,'near',info.filter(o=>o.n>2000).length)
 assert(info.some(o=>o.n>2000&&Number.isFinite(o.x+o.z)))
 return q
}
