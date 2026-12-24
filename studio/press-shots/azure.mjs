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
pin('skipper',34.34,[-21,39.21,-14.36],[0,0.41,.65],33.6,16.01,{ev:.13})
pin('deep',34.3,[-17.1,34.62,-10.86],[0,.1,-.35],31.5,15.92,{profile:0,ev:.11})
pin('engine',34.1,[-18.685,33.6,-14.34],[.54,1.02,.314],27.3,16.2,{ev:.13,profile:4})
pin('slant',33.812,[-19.61,35.44,-13.68],[1.30,.651,.04],29.6,16.64,{ev:.172,wb:5400})
pin('slalom',33.778,[-18.784,36.972,-16.53],[1.09,.791,-.29],30,16.264,{ev:.16,wb:5610})
pin('alpine',34.148,[-22.211,42,-15.904],[.4,.036,-.816],39,15.8,{ev:.216,profile:0})
pin('sport',34.357,[-20.37,37.361,-13.7],[1.21,.14,-.343],34,16.321,{ev:.144,profile:4})
pin('speed',34.721,[-14.445,36.116,-9.722],[.192,.01,-.62],31.5,15.383,{ev:.231,wb:5410})
pin('whitetip',35.315,[-12.491,30.927,-8.008],[.693,.01,-1.01],31,15.135,{ev:.173,profile:0})
pin('drift',35.61,[-9.221,28.62,-4.791],[.893,.031,-.85],33,14.32,{ev:.234,profile:4})
pin('navy',34.633,[-8.293,37.24,-5.166],[.085,.053,-.616],46,14.142,{ev:.179,profile:4})
pin('sails',34.36,[-9.497,43.46,-6.18],[.842,.01,-.84],52,14.031,{ev:.13,profile:0})
pin('biscay',34.71,[-10.66,32.272,-6.39],[.892,.01,-1.282],36,15.356,{ev:.08,profile:4})
pin('glimmer',32.89,[-32.117,1.056,-10.36],[1.401,6.27,5.439],21.9,17.777,{ev:.076,profile:0})
pin('cutwater',34.44,[-42.25,1.216,-16.013],[.8,5.99,5.219],32.5,17.925,{ev:-.025,profile:4})
pin('grand',34.22,[-37.19,1.69,-13.62],[.5,5.63,5.621],29.11,18.153,{profile:0,ev:.068})
pin('fast',33.76,[-30.35,1.153,-9.691],[1.51,5.87,4.742],22.2,16.91,{profile:4,ev:.175})
pin('spar',34.71,[-23.514,.644,4.363],[1.11,5.41,1.4],17,15.5,{profile:4,ev:.041})
pin('squall',33.83,[-27.775,.78,5.931],[0,5.367,2.1],18.6,16.73,{profile:7,ev:.45,weather:3})
pin('onshore',33.53,[-29.341,1.187,5.12],[0,5.35,3.15],21.3,16.37,{profile:4,ev:.15,weather:2})
pin('castle',32.36,[-17.216,1.37,3.234],[.273,4.117,.398],13.3,17.539,{ev:.18})
pin('cascades',33.14,[-23.177,1.465,-14.668],[1.406,5.268,3.721],20.3,17.073,{profile:0,ev:.206})
pin('falls',39.915,[-45.52,.896,-34.597],[.592,5.38,11.928],40.45,16.678,{profile:0,ev:.183})
pin('rimlight',45,[-8.443,2.14,-9.316],[0,2.07,-1.124],41,17.531,{ev:.17,wb:5610,f:2.8,focus:11})
pin('life',43.719,[-7.46,2.098,-7.92],[.13,2.326,-.44],41,17.892,{ev:.072,profile:4,f:2.5,focus:9.32})
pin('flares',48.32,[-9.38,1.703,-8.26],[.143,2.136,-.09],48,17.473,{ev:.26,f:3.24,focus:10.857,profile:0})
writeFileSync('studio/press-shots/plan/N.json',JSON.stringify({run:'film',batch:'N',width:1088,passes:1,defaults:{profile:4,ev:.15,wb:5330,f:5.6},items},null,1))
