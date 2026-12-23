import {hoists} from './dockplan.js'
import {bridgePosts} from './pierWay.js'
import {lightPosts} from './gateplan.js'
import {bayLength,bearings,tail,gantryPosition} from './bounds.js'
import {delivery} from './delivery.js'
// Source centres, lamp radii and local intensity. These are shared with
// their physical fittings and the off-line irradiance calculation.
export const electric=[]
const add=(kind,x,y,z,r,p,focus=0,kelvin='gold',axis=null)=>{
 const fixture={kind,x,y,z,r,p,focus,kelvin,axis}
 electric.push(fixture)
 return fixture
}
for(let i=-3;i<=3;i++){
 add('pendant',5.39,7.738,i*bayLength,.316,10.68,.844)
 add('pendant',-8.351,7.836,i*bayLength,.316,9.471,.693,i===1?'soft':'gold')
}
for(let j=0;j<8;j++){
 if(j===0||j===7)continue
 const z=(j-3.5)*bayLength
 if(j%2===0)add('bay',9.336,3.762,z,.183,1.789,.296)
 if(j%2===1)add('bay',-9.336,3.133,z,.183,1.447,.326)
}
for(let i=0;i<4;i++){
 const z=bearings[i]+3.566
 for(let sign of [-1,1])add('bench',-2.624+.49*sign,2.415,z,.061,.173,.794,'soft')
}
for(let s of [-1,1]){
 add('door',4.73+3.914*s,4.183,26.03,.228,4.763,.451)
 add('door',4.73+2.527*s,3.214,-26.03,.228,3.904,.462)
}
for(let i=0;i<7;i++){
 const z=-21.49+6.142*i
 add('shop',-13.46,3.189,z,.257,3.348,.643,i%3?'soft':'gold')
}
add('office',-14.729,3.157,21.292,.25,5.339,.592,'soft')
add('rise',-15.71,6.26,12.427,.211,5.13,.618)
add('gate',-18.351,3.243,.085,.188,3.282,.289)
add('gate',-18.351,3.201,-21.517,.188,3.282,.289)
// Fitted to the enamel shade and the filament in the survey mesh.
// The axis points from the open rim toward the socket.
export const task=add('task',-13.24959,1.60347,23.87606,.049,1.531,.989,'soft',
 [.47114567,.87689425,.09527976])
export const portable=add('hand',gantryPosition.x,gantryPosition.h-1.391,gantryPosition.z,.069,1.758,.729,'soft',[0,1,0])
export const extension=add('drop',8.482,1.821,9.937,.057,1.416,.976,'soft',
 [Math.sin(.267),Math.cos(.267),0])
export const shelfLight=[-.294,0,.294].map(d=>add('stores',-12.211,2.473,-3.7+d,.064,.817,.811,'soft',
 [-Math.sin(.407),Math.cos(.407),0]))
const drillAngle=-.211
export const drillLamp=add('drill',-16.481,1.632,-8.136,.059,1.433,.979,'gold',
 [Math.sin(drillAngle),Math.cos(drillAngle)*Math.cos(.173),Math.cos(drillAngle)*Math.sin(.173)])
export const inspectionSlope=.572
export const benchLamp=bearings.flatMap(z=>[1,-1].map(s=>add('crank',-4.013,5.183,z+1.454*s,.133,s>0?5.318:4.472,.971,s>0?'soft':'gold',
 [0,Math.cos(inspectionSlope),s*Math.sin(inspectionSlope)])))
export const inspection=bearings.map(z=>add('drain',tail.left+.124,-.167,
 z+delivery.z-.628,.093,.186,.081,'mercury'))
for(const [x,y,z] of hoists)add('pickup',x,y,z,.141,3.683,.721)
for(const [x,y,z] of lightPosts)add('beacon',x,y,z,.209,5.679,.216)
// Portable caged lamp hanging over the pattern trolley. The glass,
// shadow casting wire guard, baked light and lobe have one origin.
export const trouble=add('trouble',-16,2.235,-12.946,.079,3.628,.328,'gold')
for(const p of bridgePosts)add('slip',...p,.138,1.817,.331)
export const lampGas={
 gold:[1,.531,.216],
 soft:[1,.734,.411],
 mercury:[.682,.878,1.01]
}
