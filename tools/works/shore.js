import { surveyImage } from '../encode.js'
import { homeZ, shift, ground, setHeightMap } from '../../src/land.js'
setHeightMap(surveyImage().rgba)
const xs=Array.from({length:16},(_,i)=>-140+i*20)
const n=v=>String(Math.round(v)).padStart(4)
console.log("    z  rd x",xs.map(n).join(''))
for(let z=homeZ-500;z>=homeZ-790;z-=10)console.log(z,n(shift(z)),xs.map(x=>n(ground(x,z))).join(''))
