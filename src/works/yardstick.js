import {footway,handrail,gateN,gateS,eastLip} from './pierWay.js'
import {bayCover,entranceCover} from './rainCover.js'
import {porticoCover,porticoWall} from './portico.js'
import {rampElevation,edgeContact,endLine} from './slope.js'
import {yardHull} from './dockplan.js'
import {roadside} from './paddock.js'
import {turnpike} from './gateplan.js'
import {ahead,coveredShop,footLevel} from './walkways.js'
import {branchFootprints} from './borderline.js'
import {tubEdge} from './beds.js'
import {handwheel,closedSet} from './admission.js'
import {kitObstacle} from './floorplan.js'
import { shoreline,closeWorks,bearings,bayLength as B,width as W,length as L } from './bounds.js'
import {apron,tail,orchard,quayExtension} from './bounds.js'
import {freightHull} from './dispatch.js'
const top=shoreline.y, inside=(u,a,b,p=0)=>u>a-p&&u<b+p
const southEdge=apron.bottom, landing=endLine
export function pumpFoot(x,z,level,ground){
 if(!closeWorks(x,z,17))return null
 x-=shoreline.x;z-=shoreline.z
 if(x>=apron.east&&x<=eastLip){
   const h=footway(x,z)
   if(h!=null)return top+h
 }
 if(!inside(x,apron.west,apron.east))return null
 if(inside(z,apron.top,southEdge))return level==null?top:top+footLevel(x,z,level-top)
 if(z>=southEdge&&z<=landing)return top+rampElevation(x,z)
 return null
}
export function pumpReserve(x,z,r=0){
 if(!closeWorks(x,z,r+18))return false
 return inside(x-shoreline.x,apron.west,apron.east,r)&&inside(z-shoreline.z,apron.top,landing,r)
}
const plantCover=[shoreline.x,top+5.91,shoreline.z,W+.326,6.18,L+.381]
export function pumpRoof(p){
 const z=p.z-shoreline.z
 if(z< -L-.089)return porticoCover(p.x-shoreline.x,p.y-top,z)
 if(z>L+.089)return entranceCover(p)||bayCover(p)
 const x=p.x-shoreline.x,y=p.y-top
 if(Math.abs(x)<W+.196&&y>-.3&&y<12.0+.42*(W-Math.abs(x)))return plantCover
 return coveredShop(x,y,z)
}
export const pumpInterior=p=>pumpRoof(p)!==null
export function pumpBlocks(x,y,z,r=.29,driving=false){
 if(buildingBlocks(x,y,z,r,driving))return true
 const a=x-shoreline.x,b=y-shoreline.y,c=z-shoreline.z
 if(tubEdge(a,b,c,r))return true
 if(a<7.613-r||a>10.132+r||b<.51||b>3.12||Math.abs(c)>25+r)return false
 // Permit the player under hanging branches. The firm stems and
 // shoulder-height crowns keep the camera out of the growing tips.
 const radius=r+.036,rr=radius*radius
 for(let j=Math.max(0,Math.floor(25+c-radius));j<=Math.min(49,Math.floor(25+c+radius));j++){
    const tips=branchFootprints[j]
    for(let k=0;k<tips.length;k+=2){
        const dx=a-.001*tips[k],dz=c-.001*tips[k+1]
        if(dx*dx+dz*dz<rr)return true
    }
 }
 return false
}
export function buildingBlocks(x,y,z,r=.29,driving=false){
 if(roadside(x,y,z,r,driving))return true
 if(!closeWorks(x,z,r+18))return false
 x-=shoreline.x
 z-=shoreline.z
 y-=top
 if(x>apron.east-.079-r&&handrail(x,y,z,r))return true
 if(y<-1.3&&inside(x,apron.west,apron.east,r)&&inside(z,apron.top,apron.bottom,r))return true
 if(y>18.73||y<-1.3)return false
 if(z< -L&&porticoWall(x,y,z,r))return true
 const over=(x0,x1,z0,z1)=>inside(x,x0,x1,r)&&inside(z,z0,z1,r)
 // Along the open water the masonry quay has a perimeter handrail.
 if(over(apron.west-.12,apron.west+.12,apron.top,apron.bottom)||
    over(apron.east-.12,apron.east+.12,apron.top,gateN+.041)||
    over(apron.east-.12,apron.east+.12,gateS-.041,apron.bottom)||
    over(apron.west,apron.east,apron.top-.12,apron.top+.12))return true
 if(y<2.968&&(
    over(-20.37,-20.138,4.176,4.878)||over(11.373,12.064,-31.83,-31.557)||
    over(15.335+quayExtension,15.631+quayExtension,-13.041,-12.348)))return true
 if((x>13.44-r||z< -28.293+r)&&y<4.82){
   for(let [a,b] of orchard)if(Math.abs(z-b)<.87+r&&Math.hypot(x-a,z-b)<.793+r)return true
 }
 if(x>W+.931-r&&Math.abs(x-12.091)<.302+r&&y<2.18){
   const j=Math.round(z/B+3.5)
   if(j>0&&j<7&&Math.hypot(x-12.091,z-(j-3.5)*B)<.302+r)return true
 }
 if((y<3.217&&edgeContact(x,z,r))||yardHull(x,y,z,r)||turnpike(x,y,z,r)||ahead(x,y,z,r)||freightHull(x,y,z,r)||kitObstacle(x,y,z,r))return true
 if(over(-18.409,-17.772,7.054,7.344)&&y<5.931)return true
 if(Math.abs(x)>W+2+r||Math.abs(z)>L+2+r)return false
 if(Math.abs(Math.abs(z)-L)<.683+r&&Math.abs(x)<W+.37+r){
   const half=z>0?3.256:1.935
   if(y>(z>0?4.731:2.781)||Math.abs(x-4.73)>half-r-.187)return true
 }
 if(y<3.81&&x>0&&Math.abs(x-W)<.676+r&&Math.abs(z+B)>1.725-r&&Math.abs(z)<L+.102+r)return true
 if(Math.abs(Math.abs(x)-W)<.55+r&&Math.abs(z)<L+.47+r){
   if(x<0&&y>4.493){
     if(y>6.829||Math.abs(Math.abs(z)-2*B)>1.011-r)return true
   }else{
     const door=x>0?Math.abs(z+B)<1.695-r-.048:
      Math.min(Math.abs(z),Math.abs(Math.abs(z)-3*B))<1.584-r-.048
     if(!door||y>(x>0?3.94:3.29))return true
   }
 }
 if(Math.abs(Math.abs(x)-W)<1.13+r){
   const j=Math.round(z/B+3.5)
   if(j>=0&&j<=7&&Math.abs(z-(j-3.5)*B)<.741+r)return true
 }
 if(y<10.78){
   for(let bay=0;bay<bearings.length;bay++){
     const c=bearings[bay]
     if(over(-7.51,-.611,c-3.458,c+3.458))return true
     // The eccentric grip protrudes beyond the gauge bank. Allow for
     // its entire travel, so turning the spindle while crouching cannot
     // push the body back out between two simulation ticks.
     if(bay!==closedSet&&y<3.21&&z>c+3.458&&z<c+handwheel.z+.094+r){
       const dx=Math.max(0,Math.abs(x-handwheel.x[bay])-handwheel.r)
       const dz=Math.max(0,z-c-handwheel.z-.07)
       if(dx*dx+dz*dz<(r+.024)*(r+.024))return true
     }
     if(y<7.64&&over(-.832,.193,c-3.218,c+3.218))return true
     if(y<3.05&&over(-.921,1.324,c+3.049,c+3.461))return true
   }
 }
 // The raised end of the regulator hose hangs against the tank.
 if(y<2.34&&over(7.838,8.504,-1.278,-1.066))return true
 if(y<2.81&&over(8.028,9.188,8.161,11.317))return true
 if(y>.9&&y<10.273&&over(7.981,8.165,5.513,5.673))return true
 if(y<2.52&&over(.314,.722,-5.277,-4.516))return true
 if(y<2.96&&over(2.817,3.118,11.851,12.497))return true
 if(y<3.46&&over(tail.left-.203,tail.right+.197,-L,L)){
   for(const c of tail.ports)if(Math.abs(c-z)<1.126-r)return false
   return true
 }
 return false
}
