import {route,gate,up,across,angleAt} from './turn.mjs'
let r=route({x:6.1,y:143.66,z:-25180},{x:-42099,y:35,z:-27200})
console.log(r.a,r.b,r.residual,angleAt(r,up),angleAt(r,across))
for(let i=60;i<=gate;i+=60)console.log(i/60, r.data[i-1].map(Math.round).join(' '),r.speed[i])
console.log(r.data.at(-1),Math.max(...r.speed))
