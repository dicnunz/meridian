// Camera planning around the existing sailboat. Her crew follow the live route.
import {fleetNear} from '../../src/valley/keel/traffic.js'
import {writeFileSync} from 'node:fs'
const items=[]
function pin(id,t,relative,mark,mm,hour,props={},shipId=0){
 let v
 fleetNear(40,-26000,t,865,s=>{if(s.id===shipId)v={...s}})
 if(!v)throw Error('no sailboat at '+t)
 const absolute=([x,y,z])=>[v.x+x*v.dz+z*v.dx,y,v.z-x*v.dx+z*v.dz]
 items.push({id,time:t,from:absolute(relative),to:absolute(mark),mm,hour,...props})
}
pin('silk',33.731,[-35.06,1.18,-12.94],[6,6.69,0],22.8,17.831,{ev:0.06,profile:0})
pin('longsun',34.44,[-44.25,1.017,-18.02],[1.1,5.10,2.8],32,18.09,{profile:4,ev:0.05})
pin('seafoam',34.32,[-22,0.6,2.7],[0,5.56,.67],15.5,15.98,{profile:0,ev:0})
pin('brig',40.55,[13.52,1.16,-4.06],[.1,2.98,-1.33],27,16.38,{ev:0.39})
pin('stern',32.65,[8.38,2.38,-8.7],[-.31,2.11,-2.24],43,16.1,{profile:0,f:2.2})
pin('helmsman',40.093,[-3.64,2.27,-5.37],[-.10,2.27,-3.57],29,17.6,{profile:4,ev:0.15,focus:3.63,f:2})
pin('aloft',43.61,[-.70,3.258,-8.285],[.22,2.42,-1.166],27,16.93,{focus:4.31,f:1.4})
pin('sundog',45,[-4.6,1.87,-7.12],[-.65,2.38,-3.46],37,17.967,{f:1.8,focus:4.67,profile:0})
pin('rainbow',126.5,[-4.21,3.08,-7.27],[.43,2.61,-2.76],31,16.91,{f:2.6,focus:5.36,time:126.5})
pin('bluebird',33.731,[-17.15,24.831,-18.723],[0,.01,-.142],19.7,16.11,{ev:0.18})
pin('race',34.34,[-20,38.151,-13.72],[1,.31,-1.14],30,16.43,{profile:4,ev:0.31})
pin('wind',23.690,[-9.19,34.19,-4.11],[.94,0,-1.72],28,14.39,{profile:0,ev:0.13})
pin('atlas',47.11,[-8.51,29.26,3.2],[1.78,0,.479],25,14.71,{profile:0,ev:0.02})
pin('ironside',33.731,[-16.64,1.19,8.24],[0,4.38,.17],20,15.45,{profile:0,weather:3})
pin('landmark',42.14,[4.45,1.269,-19.65],[2,4.47,-1.24],20,16.82,{ev:0.21,profile:0})
pin('morningwake',60.22,[8.3,1.06,18.53],[.13,4.33,1],25,7.44,{ev:0.29,profile:0})
pin('orange',30.9,[-13.3,1.487,1.68],[.53,3.27,.37],23,17.88,{profile:4,weather:2})
pin('cruising',38.3,[-17.115,2.21,5.321],[0,3.58,.227],26,18.09,{profile:5,ev:.37})
writeFileSync('studio/press-shots/plan/C.json',JSON.stringify({run:'film',batch:'C',width:1040,passes:1,defaults:{profile:4,ev:.15,wb:5330,f:5.6},items},null,2))
