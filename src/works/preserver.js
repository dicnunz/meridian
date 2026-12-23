// Chlorinated rubber shell with a heat-welded joint, attached line and
// four reflective slings. Dimensions follow a 750 mm outer envelope.
import {PI,TAU,X,Y,Z,plus,radial,blend,sub,norm} from './casting.js'
import {M,colour,tone} from './material.js'
import {bedHeight,bedWidth,folio} from './folio.js'
import {nut,tube} from './fittings.js'

const {cos,sin,abs,max,min,exp}=Math
const R=.307,r=.068,depth=.058
const frame=colour(M.green,0x235353)
const latch=colour(M.iron,0x484440)
const leather=colour(M.rubber,0x6f4531)
const pair=[-1,1]
const axis=t=>radial(X,Y,t)
const polar=(angle,s,d=0)=>[s*cos(angle),s*sin(angle),d]
const tan=t=>[-sin(t),cos(t),0]
export const cord=(gauge,c=0xb39b6c)=>({...colour(M.braid,c),repeat:TAU*gauge})

// The heat-weld runs around both the outer and the inner diameter.
// Each reflective belt sits just proud of the casing.
function shell(g,id){
 const [x,y,w,h]=folio.lifesaving
 const far=id>0
 const dye=[colour(M.ringSkin,0xf8eee3),colour(M.ringSkin,0xf5faff),colour(M.ringSkin,0xf9edd8),colour(M.ringSkin,0xebdfcf)][id]
 const ribs=far?[0,.125,.248,.257,.33,.385,.436,.5,.564,.615,.67,.743,.752,.875,1]:
    [0,.045,.094,.14,.184,.221,.235,.247,.25,.253,.265,.282,.311,.347,.382,.412,.442,.472,.5,
      .528,.558,.588,.618,.653,.689,.718,.735,.747,.75,.753,.765,.779,.816,.86,.906,.955,1]
 const n=far?7:15
 const stroke=[]
 for(let i=0;i<n;i++)stroke.push(.39*i/n)
 stroke.push(.39,.404,.41,.442,.471,.5,.529,.558,.59,.596)
 for(let i=0;i<n;i++)stroke.push(.61+.39*i/n)
 const pt=(u,v)=>{
   const a=PI-TAU*u,k=TAU*(v-.5)
   const t=abs(4*u-Math.floor(4*u)-.5)
   const band=min(1,max(0,(.097-t)*180))
   const weld=.00214*exp(-1637*cos(k)*cos(k))
   const ridge=weld*(1.-band)+.0024*band
   const q=polar(a,R+(r+ridge)*sin(k),(depth+ridge)*cos(k))
   const normal=norm(polar(a,sin(k)*depth,cos(k)*r))
   const uv=[(x+3+u*(w-6))/bedWidth,1.-(y+3+(1-v)*(h-6))/bedHeight]
   return {q,normal,uv}
 }
 let old=null
 for(let j=0;j<=4*stroke.length;j++){
    const u=(Math.floor(j/stroke.length)+stroke[j%stroke.length])*.25
    const row=ribs.map(v=>pt(u,v))
    if(old){
       for(let k=0;k<ribs.length-1;k++){
          const a=old[k],b=row[k],c=row[k+1],d=old[k+1]
          g.face(a.q,b.q,c.q,d.q,dye,[a.normal,b.normal,c.normal,d.normal],[a.uv,b.uv,c.uv,d.uv])
       }
    }
    old=row
 }
}

// All four eyes are through the woven webbing. The tucks and splices
// terminate in short turns of darker twine. Gravity pulls the bottom
// bight a little farther down than the one at the top.
function guideLine(g,id){
 const braid=cord(.0096,[0xc8af81,0xc4b592,0x939d83,0xb09d83][id])
 const radius=.398
 const m=id?10:21,points=[]
 for(let j=0;j<4;j++){
    const theta=PI*.25+.5*PI*j
    const normal=axis(theta),pivot=polar(theta,radius)
    const fastener=id===3?M.copper:M.bronze
    g.torus(pivot,tan(theta),.0179,.0054,fastener,id?11:20,id?5:8,0,TAU,normal)
    g.rod(polar(theta,.376),polar(theta,.381),.0161,leather,11,true,.0127)
    g.rod(polar(theta,.381),polar(theta,.383),.0127,M.brass,11,true,.0101)
    for(let i=0;i<m;i++){
       const f=i/m
       const t=theta+PI*.5*f
       const weight=sin(PI*f)
       const flex=(j===0?.043:j===2?.031:.051)+.009*sin(id+theta)
       const stretch=flex*weight
       const p=polar(t,radius+stretch,.017*(.581+sin(t*3.141+id))*weight)
       p[1]-=(.027+.006*cos(theta+id))*weight
       points.push(p)
    }
 }
 points.push(points[0])
 g.sweep(points,.0096,braid,id?8:12)
 const tie=(j,l,mat)=>{
    const a=points[j],b=points[j+1]
    const o=blend(a,b,.46),z=norm(sub(b,a))
    g.rod(plus(o,z,-l),plus(o,z,l),.0117,mat,9,true)
    if(!id)for(let k=-3;k<=3;k++){
       g.torus(plus(o,z,l*k*.311),z,.0117,.0012,tone(mat,k%3?.913:1.084),9,4)
    }
 }
 tie(2*m+1,.0128,leather)
 tie(2*m+2,.0135,latch)
}

function brackets(g,id,top,mid,offset){
 const c=.086
 for(let side of pair){
    const x=side*c
    const mount=(y,z)=>[x,y,z]
    const back=-offset+.039
    const base=colour(M.green,id===1?0x395249:0x2b534d)
    const h=top-mid+.047
    g.bevel(x,mid+.5*(top-mid),back,.045,h,.012,.0025,base)
    for(let y of [top,mid]){
       const r=id?(y===top?.034:.021):(y===top?.033:.021)
       // Split saddles follow the two different rail gauges.
       g.ring(mount(y,-offset),X,r+.004,.009,.037,latch,12)
       if(r<.03)g.box(x,y,-offset+.032,.034,.026,.017,frame)
       g.rod(mount(y,back-.009),mount(y,back+.009),.018,M.iron,9,true)
       nut(g,mount(y,back+.007),Z,.0094,M.brass)
    }
    // Turn a pair of round-ended cradle hooks up inside the opening,
    // leaving the grab line and the lettering unobstructed.
    const contact=.211
    const path=[mount(contact+.072,back+.003),mount(contact,back+.003),
                mount(contact,.071),mount(contact+.056,.071)]
    tube(g,path,.011,latch,.035,id?8:12,5)
    g.rod(mount(contact,-.043),mount(contact,.036),.012,leather,11,true)
    g.lathe(mount(contact+.051,.071),Y,[[-.014,.012],[.002,.012],[.008,.011],
      [.012,.008],[.013,.004],[.013,0]],M.bronze,12)
    g.box(x,contact+.056,back+.006,.033,.058,.011,latch)
    for(let y of [.04,.071])nut(g,mount(contact+y,back+.013),Z,.0061,M.steel)
 }
 const span=mid+.037
 g.bevel(0,span,-offset+.047,c*2-.007,.032,.008,.0015,frame)
 for(let x of [-.039,.039])nut(g,[x,span,-offset+.052],Z,.0059,M.bronze)
}

export function belt(g,x,y,z,orientation,id,offset){
 const base=id?.008:.084,lift=id?1.095:.934
 const top=base+lift-y,mid=base+.522*lift-y
 g.yaw([x,y,z],orientation,()=>{
   brackets(g,id,top,mid,offset)
   g.roll([0,0,0],[.023,-.071,.052,-.038][id],()=>{
      shell(g,id)
      guideLine(g,id)
   })
 })
}
