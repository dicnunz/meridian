// The open-air kit is made from short pressure pulses. Generate on a
// separate thread. Browsers that block workers take one sample per
// idle turn, so no single foreground task builds the entire bank.
import {swash,canvas,bowWash,tackle,bumper} from './wash.js'
export const map={swash:[8,swash],tackle:[3,tackle],canvas:[3,canvas],bumper:[3,bumper],wash:[1,bowWash]}
export function voices(){
 const list=[]
 for(const [name,[count,create]] of Object.entries(map)){
   for(let i=0;i<count;i++) list.push({name,create,index:i})
 }
 return list
}
export function audioFrames(){
 return voices().map(v=>v.create(v.index))
}
