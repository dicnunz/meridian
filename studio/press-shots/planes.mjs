import {sampleAirway,courseLength} from '../../src/airroute.js'
import{writeFileSync} from 'node:fs'
const items=[]
function air(id,port,a,pan,pitch,mm,hour,time,more={},outside=true,flight={}){
 const position=sampleAirway(port,a<0?courseLength(port)+a:a)
 const {x,z,h,v,yaw,roll,climb,pitch:angle,power}={...position,...flight}
 items.push({id,seat:{x,z,yaw:yaw+pan,pitch,plane:{port,heading:yaw,v,h,pitch:angle,bank:roll,vertical:climb,power:power||.856,rpm:2301,shaft:.6482,outside}},mm,hour,time,...more})
}
air('takeoff',0,150,2.671,-.198,45,16.66,48.17,{profile:0,focus:24})
air('taxi',0,114,1.975,-.112,46,9.1,48.1)
air('firstair',0,234,-2.328,-.254,46,9.17,53.33,{profile:0})
air('diving',0,395,1.429,-.377,39,8.7,55.4)
air('tail',0,855,-.221,-.321,43,15.29,79.211)
air('homecoming',0,-387,.483,-.212,39,17.423,293.194,{profile:0})
air('school',0,-611,-.218,-.474,29,16.123,280.123,{profile:0})
air('gilt',0,-2195,-1.112,-.213,45,17.834,249.153)
air('banks',0,8000,-1.429,-.312,46,8.461,98.167)
air('inland',0,14888,0,-.13,16,16.83,114.65,{f:9,focus:3.5},false)
air('highwing',0,8124,-1.25,-.11,17,16.78,116.4,{f:11,focus:7},false)
air('islands',1,1342,-2.48,-.293,37,16.57,22.37,{profile:0})
air('spitfire',1,798,2.745,-.158,48,17.495,76.07)
air('sunset',1,1288,2.28,-.226,48,18.222,72.153,{ev:.51,profile:4})
air('missed',1,-713,.133,-.284,41,18.94,87.16,{profile:7,ev:.68})
air('ferry',1,-1189,.866,-.197,47,8.72,91.313,{profile:0})
air('neon',1,-1165,-.029,-.259,47,18.873,77.431,{profile:4,ev:.68})
air('marina',1,-1396,.027,-.133,18.5,17.98,86.35,{f:11,focus:4.9},false)
air('flypass',1,-1000,.31,-.383,41,15.28,61.31,{profile:0},true,{h:207,roll:-.431,pitch:.017})
air('evening',1,-1203,.051,-.27,43,17.896,60.173,{profile:0},true,{h:181,roll:.29,pitch:.025})
air('banking',1,670,-2.707,-.49,44,17.146,88.12,{},true,{h:242,roll:-.331,pitch:.07})
air('bankingwest',1,670,2.309,-.19,47,7.46,110.12,{},true,{h:136,roll:.612,pitch:.08})
writeFileSync('studio/press-shots/plan/H.json',JSON.stringify({run:"film",width:1088,batch:"H",passes:1,defaults:{f:5.6,profile:4,wb:5310,ev:.257},items},null,1))
