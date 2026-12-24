// Score different starting seconds to leave room between the player
// and people heading for the desk. Use the released station data.
import { stationMeshes } from '../../meridian2/src/bell/model.js'
import { collider, relocate } from '../../meridian2/src/bell/clearance.js'
import { navigator } from '../../meridian2/src/bell/paths.js'
import { footTraffic } from '../../meridian2/src/bell/footTraffic.js'
import { bell } from '../../meridian2/src/bell/survey.js'
import {path} from './stride.mjs'
const pieces=stationMeshes()
const solid=collider()
for(let [g,,tag] of pieces)if(g.userData.bounds?.length)solid.register(relocate(g.userData.bounds,tag.repeat))
const graph=navigator(pieces[0][2].nav,solid)
const {player,simulate,fixed}=footTraffic(pieces[0][2].journeys,graph)
const {min,max,abs,cos,sin}=Math
const track=path()
const conflicts=track.map(([u,v])=>solid.test(u,1.72,v,.28)).filter(x=>x).length
console.log('conflict frames',conflicts,'loc500',track[500])
function test(start,step){
    let worst=80,worstAt=-1,zone=[],cost=0,clear=0,visits=new Set()
    for(let i=0;i<track.length;i+=step){
        const [x,z,yaw]=track[i]
        Object.assign(player,{x,h:0,z})
        let near=999
        for(const a of simulate(start+i/60)){
            if(abs(a.h)>.34)continue
            const u=a.x-x,v=a.z-z,d=(u*u+v*v)**.5
            const front=(u*sin(yaw)-v*cos(yaw))/d
            if(d<5&&front>.52)visits.add(a.person.index)
            if(front<0||d>3.6)continue
            const dist=d+max(0,.68-front)*2.7
            if(dist<.92)return null
            if(dist<worst){worst=dist;worstAt=i}
            near=min(near,dist)
            cost+=max(0,3.2-dist)**2
        }
        if(near<3)clear+=step
        if(near<1.5)zone.push(i)
    }
    const round=x=>+x.toFixed(3)
    const score=min(2.2,worst)*12-cost*step*.031-min(1,abs(clear-321)/321)+min(visits.size,7)
    return {start,score:round(score),clear,vis:visits.size,at:worstAt,gap:round(worst)}
}
const list=[]
for(let j=0;j<500;j++){
 const r=test(7.19+j*1.47389,12)
 if(r)list.push(r)
}
const fine=list.sort((a,b)=>b.score-a.score).slice(0,20).map(a=>test(a.start,1)).filter(x=>!!x)
console.log('good seconds',list.length,fine.sort((a,b)=>b.score-a.score).slice(0,8))
