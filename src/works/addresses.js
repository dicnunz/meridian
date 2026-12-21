import {bayLength,bearings} from './bounds.js'
// Source centres, lamp radii and local intensity. These are shared with
// their physical fittings and the off-line irradiance calculation.
export const electric=[]
const add=(kind,x,y,z,r,p,focus=0,kelvin='gold')=>{
 electric.push({kind,x,y,z,r,p,focus,kelvin})
}
for(let i=-3;i<=3;i++){
 add('pendant',5.39,7.738,i*bayLength,.316,10.68,.844)
 add('pendant',-8.351,7.836,i*bayLength,.316,9.471,.693,i===1?'soft':'gold')
}
for(let j=0;j<8;j++){
 if(j===0||j===7)continue
 const z=(j-3.5)*bayLength
 if(j%2===0)add('bay',9.336,3.762,z,.183,1.789,.296)
 if(j%2===1)add('bay',-9.336,3.447,z,.183,1.447,.326)
}
for(let i=0;i<4;i++){
 const z=bearings[i]+3.566
 for(let sign of [-1,1])add('bench',-2.624+.49*sign,2.415,z,.061,.173,.794,'soft')
}
for(let s of [-1,1]){
 add('door',4.73+3.914*s,4.183,26.03,.228,4.763,.451)
 add('door',4.73+2.527*s,3.214,-26.03,.228,3.904,.462)
}
export const lampGas={
 gold:[1,.531,.216],
 soft:[1,.734,.411],
 mercury:[.682,.878,1.01]
}
