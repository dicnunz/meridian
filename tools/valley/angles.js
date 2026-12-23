import {views as intake} from '../works/views.js'
import {shoreline} from '../../src/works/bounds.js'
// Real gameplay camera positions. Keep the same time, sun angle, renderer and
// exposure across builds so the differences are changes in game rendering.
import { locations, matchingView } from '../../lookouts/locations.js'
import { bell } from '../../src/bell/survey.js'
const place = (slug, data = {}) => ({ ...locations.find(x => x.slug === slug), ...data })
const clip = (slug, at, yaw, pitch, hour, time = 34.5, weather = 0, fov = 60) =>
  ({ slug, at, yaw, pitch, hour, time, weather, fov })
const street = (slug, x, z, ...rest) => clip(slug, [bell.x+x,bell.z+z], ...rest)
const stationCameras=Object.entries(intake).map(([slug,[from,to,fov,hour]])=>{
 const [x,y,z]=from,[a,b,c]=to
 const yaw=Math.atan2(a-x,z-c),pitch=Math.atan2(b-y,Math.hypot(a-x,c-z))
 const v=clip('plant-'+slug,[x+shoreline.x,z+shoreline.z],yaw,pitch,hour,3.731,0,fov)
 if(y>1.91||y<1.39)v.pose={y:shoreline.y+y}
 return v
})
export const views = [
 ...stationCameras,
 ...['intake','pier','yard'].map(key=>({...matchingView(new URLSearchParams({look:key})),fov:63})),
 place('court'),
 place('ridge',{yaw:-0.018,pitch:0.09,hour:15.62}),
 place('green'),
 place('glass'),
 place('rain'),
 place('hart'),
 clip('parlor',[30.46,-25219.45],2.22,-0.18,16.7),
 clip('window',[32.5,-25214.3],-0.907,-0.26,20.7),
 clip('gate',[8.37,-25185],1.15,-0.072,16.65),
 clip('barn',[37.5,-25256.5],2.83,-0.106,15.75),
 clip('road',[0,-25180.4],0.04,-0.09,14.01),
 clip('pavement',[1.25,-25180.4],-0.612,-0.755,16.12),
 clip('rainroad',[1.25,-25180.4],0.06,-0.51,18.17,40.25,3),
 clip('vehicle',[2.2,-25181.5],0,0,16.72,13.1,0,61),
 {...place('lake'),slug:'bridge',cab:true,hour:16.15},
 {...place('lake'),slug:'trail',chase:true,hour:16.15},
 street('clock',-0.88,12.4,.037,.268,16.2,38.1,0,49),
 street('platform',-17.74,25.4,-.087,.05,9.7),
 street('main',48.8,61.9,1.62,.07,15.65),
 street('front',78.026,-21.83,1.6158,-.039,15.2,24,0,54),
 street('cross',43.82,-62.35,-1.58,.018,15.72),
 street('late',42.18,-61.4,.574,-.081,19.15,21.14),
 street('tram',-26.19,-72.93,-1.48,.075,13.5,22.36,1),
 street('nave',-4.39,7.27,-.94,-.011,18.49,42.1),
 street('floor',2.41,26.35,-1.52,-.826,15.5,3.22),
 place('mill'), place('dock'),place('buoy'),place('citrine'),
 {...place('ridge'),slug:'storm',weather:3,hour:17.75},
 {...place('ridge'),slug:'dusk',weather:0,hour:19.39},
 {...place('ridge'),slug:'fog',weather:1,hour:8.1},
 {...place('ridge'),slug:'blue',weather:0,hour:20.3},
 {...place('ridge'),slug:'midday',weather:0,hour:12},
 {...place('ridge'),slug:'snow',weather:4,hour:10.13},
 {...place('rain'),slug:'port',weather:0,hour:16.65},
 {...place('court'),slug:'night',weather:1,hour:21.2,time:3.6}
]
