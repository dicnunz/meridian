import {Vector4} from 'three'
import {embarkView,bySlip} from './valley/keel/boarding.js'
import {support} from './swell.js'
import {flotilla} from './valley/keel/display.js'
import {unpackYard} from './valley/keel/polished.js'
import {castVertex,castLight} from './valley/keel/varnish.js'
import {instrumentFaces} from './valley/keel/instruments.js'
import {windscreen} from './valley/keel/sight.js'
import {dockLine} from './valley/keel/warp.js'
import {skipperView} from './helm.js'
import {landingPier} from './floatPier.js'
import {piers,clamp} from './land.js'
import {Batch,solid} from './objects.js'
import {mesh,U,camera,shader,uni} from './render.js'

function jetty(B,d){
  B.origin(d.x,0,d.z,-d.yaw)
  landingPier(B)
  for(let k of [-1,1]){
    B.box(2.37*k,2.83,-5,.17,3.98,.17,0x79553e,1)
    B.box(2.37*k,1.25,-5,.203,.427,.203,0x384247)
    B.box(2.37*k,4.712,-5,.207,.226,.207,0x384247)
    B.beam([2.369*k,3.159,-5.117],[1.357*k,4.468,-5.143],.096,0x9b794f,1)
  }
  B.box(0,4.52,-5,5.15,.23,.52,0x925428,1)
  B.box(0,4.644,-5,5.18,.056,.565,0x445251)
  B.box(0,3.96,-5,3.91,1.11,.18,0x213d47)
  B.quad([-1.9,3.49,-4.88],[1.9,3.49,-4.88],[1.9,4.44,-4.88],[-1.9,4.44,-4.88],0xffffff,
    d===piers[0]?32:24)
}

export function harbour(){
  const mat=solid()
  const [skiff,pier,wheel,lever]=unpackYard(marineData)
  const fleet=flotilla(),boarding=embarkView()
  const controls=new Vector4()
  uni('marineMotion',controls)
  uni('marineType',instrumentFaces())
  const gloss=shader(castVertex,castLight,{mask:'void main(){gl_FragColor=vec4(1.);}'})
  const helm=skipperView(mat,gloss,wheel,lever)
  const lines=dockLine(mesh,gloss),glass=windscreen(gloss)
  const boat=mesh(skiff,gloss,1)
  boat.userData.kind='skiff'
  boat.userData.rigidRadius=4.741
  boat.layers.enable(1)
  const fixed=piers.map(d=>{
    const m=new Batch()
    jetty(m,d)
    const dock=mesh(m.build(),mat,0)
    dock.layers.enable(1)
    dock.userData.fastLimit=315
    const piles=mesh(pier,gloss,0)
    piles.position.set(d.x,0,d.z)
    piles.rotation.y=-d.yaw
    piles.userData.rigidRadius=59.8
    piles.userData.kind='harbour'
    piles.layers.enable(1)
    return piles
  })
  let turn=0,last=0
  return (p,t)=>{
    let nearest=Infinity
    for(const ob of fixed){
      const r=Math.hypot(p.x-ob.position.x,p.z-ob.position.z,p.y)
      ob.visible=r<1720
      nearest=Math.min(nearest,r)
    }
    const cuts=pier.userData.cuts
    pier.setDrawRange(0,nearest<67?cuts[2]:nearest<149?cuts[1]:cuts[0])
    const afloat=p.mode==='boat'
    const berth=afloat||p.y>258?null:bySlip(p,t)
    boat.visible=afloat||!!berth
    const heading=afloat?p.heading:berth?.heading
    if(afloat){
      boat.position.set(p.x,p.bob,p.z)
      boat.rotation.set(p.boat?.pitch||0,-heading,p.roll,'YXZ')
    }else if(berth){
      const {x,z}=berth,q=support(x,z,heading,t,p.storm)
      boat.position.set(x,q.lift,z)
      boat.rotation.set(q.pitch,-heading,q.heel,'YXZ')
    }
    const dt=clamp(t-last,0,.18)
    last=t
    if(boat.visible){
      const dist=Math.hypot(boat.position.x-p.x,boat.position.z-p.z,p.y)
      skiff.setDrawRange(0,skiff.userData.cuts[dist<41?2:0])
      const gas=afloat?Math.abs(p.boat?.throttle||0):0
      const r=afloat?clamp(.118+Math.abs(p.v)*.024+.293*gas+.007*Math.sin(t*8.591)):0
      turn=afloat?(turn+(1.881*p.v+5.4*gas)*dt)%(Math.PI*2):0
      const response=1-Math.exp(-dt*11.64)
      controls.x=afloat?p.boat?.steer||0:0
      controls.y+=(r-controls.y)*response
      controls.z+=((afloat?1:0)-controls.z)*response
      controls.w=turn
    }
    lines(boat,p,t,heading)
    helm(boat,p,t)
    boarding(p,t,U.eye.value,camera)
    glass(boat,p,t)
    fleet(p,t)
  }
}
