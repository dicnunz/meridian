import {shader,mesh} from '../../render.js'
import {waterSurface,support} from '../../swell.js'
import {fleetNear} from './traffic.js'
import {buildHull} from './yard.js'
import {windCloth,boatLight} from './light.js'
import {driftVertex,driftLight,imprint,wakeSheet} from './wake.js'
const {hypot,cos}=Math

export function flotilla(){
  const paint=shader(windCloth,boatLight,{mask:'void main(){gl_FragColor=vec4(1.);}'})
  const foam=shader(waterSurface+driftVertex,driftLight,{transparent:true,depthWrite:false})
  const pool=[],trails=[]
  let n,m,p,t
  function place(o){
    const distance=hypot(o.x-p.x,o.z-p.z,p.y-4)
    const grade=distance<56?3:distance<101?2:distance<237?1:0
    const hull=buildHull(grade,o.pattern,o.raised)
    let obj=pool[n]
    if(!obj){
      obj=mesh(hull,paint,1)
      obj.userData.rigidRadius=18
      obj.userData.kind='sailing'
      pool.push(obj)
    }
    n++
    obj.visible=true
    obj.geometry=hull
    const wave=support(o.x,o.z,o.heading,t,p.storm)
    obj.position.set(o.x,wave.lift,o.z)
    const heel=wave.heel+.0093*cos(1.183*t-.497*o.id)
    const load=1.+.161*(p.storm||0)
    obj.rotation.set(-wave.pitch*.673,Math.PI-o.heading,-.632*heel+load*o.heel,'YXZ')
    obj.scale.setScalar(o.scale)
    if(distance<190){
      let wake=trails[m]
      if(!wake){
        wake=mesh(wakeSheet(),foam,5)
        wake.userData.rigidRadius=41
        wake.userData.kind='waterline'
        trails.push(wake)
      }
      m++
      wake.visible=true
      imprint(wake,o)
    }
  }
  return (viewer,time)=>{
    p=viewer;t=time
    n=m=0
    if(p.y<1930)fleetNear(p.x,p.z,t,1750,place)
    for(let i=n;i<pool.length;i++)pool[i].visible=false
    for(let i=m;i<trails.length;i++)trails[i].visible=false
  }
}
