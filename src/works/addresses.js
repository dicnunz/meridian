import {bayLength} from './bounds.js'
// Source centres, lamp radii and local intensity. These are shared with
// their physical fittings and the off-line irradiance calculation.
export const electric=[]
const add=(kind,x,y,z,r,p,focus=0,kelvin='gold')=>{
 electric.push({kind,x,y,z,r,p,focus,kelvin})
}
for(let i=-3;i<=3;i++){
 add('pendant',5.39,7.738,i*bayLength,.316,10.68,.844)
 add('pendant',-4.422,8.84,i*bayLength,.316,9.471,.693,i===1?'soft':'gold')
}
for(let j=0;j<8;j++){
 const z=(j-3.5)*bayLength
 if(j%2===0||j===7)add('bay',9.336,3.762,z,.183,1.789,.296)
 if(j%2===1||j===0)add('bay',-9.336,3.762,z,.183,1.447,.326)
}
export const lampGas={
 gold:[1,.531,.216],
 soft:[1,.734,.411],
 mercury:[.682,.878,1.01]
}
