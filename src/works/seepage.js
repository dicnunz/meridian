// Main sources wetting the flagstones. All positions are in metres
// relative to the same datum as the paving. Zero is the finished surface.
import {bearings} from './bounds.js'
import {delivery} from './delivery.js'
import {rates} from './crank.js'
const {cos,acosh,exp,PI}=Math
export const poolSurvey=Object.freeze({width:704,height:1664,resolution:32})
export const weeps=[]
const add=(part,x,y,z,period,shift,radius,load)=>{
 const id=weeps.length
 // Large drops flatten under drag and approach terminal velocity.
 const vt=9.34*(1-exp(-.58*radius*2000))
 const fall=vt/9.81*acosh(exp(9.81*y/(vt*vt)))
 weeps.push({id,part,x,y,z,period,shift,radius,load,fall,vt})
}
// Condensation collecting on the lower flange of the roof ties.
function roof(x,z,period,shift,radius,load){
 const y=10.58+1.184*cos(x*PI/20.49)-.118
 add('ties',x,y,z,period,shift,radius,load)
}
roof(3.43,18,1.213,.214,.0041,.871)
roof(3.571,18.067,3.101,1.093,.0031,.246)
roof(6.852,3.6,2.01,.821,.0036,.493)
roof(5.142,-10.8,1.71,1.187,.0042,1.06)
roof(3.43,-18,3.224,.875,.0034,.386)
// Water from the valve gland collects on the underside of the pipe,
// out beyond the plinth. No water at the isolated engine.
for(const [i,z] of bearings.entries()){
 if(rates[i]===0)continue
 add('delivery',-.213,.905-delivery.jacket,z+delivery.z,1.679-.216*i,.917*i,.0041,.861)
}
add('delivery',-7.398,6.1423,-9.61,1.693,.429,.0036,.533)
