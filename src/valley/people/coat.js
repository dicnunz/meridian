import {canvas,denim,reed,binding,rib,brass,brassRim,thread,hide,steel,liner,
  turn,station,ease,signPower,blend} from './cutting.js'
const {max,min,pow,sin,cos,PI,abs,acos,asin,exp,sqrt}=Math
const chest=[
 [-68,157,103,-5,.592],[-48,194,124,-6,.796],[-22,204,132,-7,.891],
 [-5,206,136,-5,.893],[61,196,134,-5,.857],[89,181,123,-5,.903],
 [138,173,122,-7,.918],[194,181,131,-7,.973],[276,194,144,-4,1],
 [326,211,146,-1,.992],[387,227,139,0,.97],[411,221,131,-2,.961],
 [434,209,118,-3,.97],[447,192,112,-2,.972],[466,166,107,0,.978],
 [486,129,99,2,.921],[498,99,86,1,.832],[511,77,77,0,.796]
]
function point(a,y,r=0){
   const x=sin(a),z=cos(a)
   const w=station(chest,y),d=station(chest,y,2),offset=station(chest,y,3)
   const wave=sin(a*9+.006*y+.91*sin(a*2-.027*y))+.47*cos(a*6-.018*y)
   const lock=abs(a)<1.35?1-ease(.0,.463,abs(a)):.0
   const gathered=1-ease(43,173,abs(y-76))
   const ridge=y-.263*x*122+11*cos(4*a+.44)
   const draw=5.11*cos(.119*ridge)*gathered+1.671*sin(7*a-.035*y)+
      1.47*sin(5*a+.031*y)+cos(.152*ridge)*.57
   const amount=(2.11*wave+draw)*(1-.83*lock)
   const side=ease(.366,.949,abs(x))
   const radius=amount+r
   return [(w+radius)*signPower(x,.843),y,offset+(d+radius)*signPower(z,.823),
     179*a,y,station(chest,y,4)*(1+.014*min(0,amount)-.116*side),min(179*abs(a),194*abs(abs(a)-1.633))]
}
function onFront(x,y,r){
   const w=station(chest,y)
   const a=asin(max(-.995,min(.995,signPower(x/w,1/.843))))
   return point(a,y,r)
}
const charcoal=0x293233, gunmetal=0x565755
function zip(g){
   // Tape, fly and teeth are all lifted from the middle of the same
   // moving pattern. The slider and dangling pull catch the key light.
   g.surface(0,binding,0x392f2a,6,47,(u,v)=>{
      const y=-39+438*v
      const x=(u-.5)*31
      const p=onFront(x,y,4.6+.53*sin(v*31))
      return [...p.slice(0,3),x,y,.79+.17*sin(u*PI),min(u,1-u)*31]
   })
   const path=[]
   for(let j=0;j<=60;j++)path.push(onFront(0,-36+431*j/60,6.26).slice(0,3))
   g.cord(0,brassRim,0xa78156,8,path,4.2)
   for(const s of [-1,1]){
      g.surface(0,denim,s<0?0xae4e29:0xc75c2b,5,52,(u,v)=>{
        const y=-38+435*v+2*sin(18*v)
        const x=s*(7.63+26*u)
        const p=onFront(x,y,2.65+8.16*exp(-4*u))
        return [...p.slice(0,3),u*26,y,p[5],u*26]
      })
      g.surface(0,brass,0xb48f5d,3,68,(u,v)=>{
        const y=-39+438*v
        const x=s*(1+6*u)
        const p=onFront(x,y,7+3*sin(u*PI))
        return [...p.slice(0,3),x,y,.88+.12*sin(u*PI)]
      })
   }
   const latch=onFront(0,400,14)
   g.disc(0,brass,0xb38856,latch,[0,.26,1],10,11,9)
   const pull=[[-4,402],[-5,396],[-8,385],[-5,373],[5,373],[8,384],[5,397],[4,402]]
   g.cord(0,brass,0xaa8259,6,pull.map(([x,y])=>onFront(x+1,y,23).slice(0,3)),2.49)
   g.cord(0,hide,0x72482c,7,[[2,378,164,2,2],[3,372,169,6.6,4],
     [9,356,165,7,4],[11,335,158,7.2,4],[14,328,154,5,3]],6)
}
function flatPatch(g,type,shade,w,h,divisions,shape,minAO=.757){
   const [a,b]=divisions
   g.surface(0,type,shade,a,b,(u,v)=>{
     const x=(u-.5)*w,d=w*min(u,1-u),end=h*min(v,1-v)
     const dist=min(d,end)
     const [xx,yy,zz,gain=1]=shape(u,v,x,dist)
     return [xx,yy,zz,x,v*h,gain*blend(minAO,1,ease(0,3,dist)),dist]
   })
}
function pocket(g,s){
   // The two flaps sit at different heights. A stud closes the left
   // one. The right carries a small folded loop beside the seam.
   const y=s<0?205:221
   const path=(u,v,x,r)=>{
     const k=s*(92+x)
     const d=y+v*132+.04*x
     return onFront(k,d,r).slice(0,3)
   }
   flatPatch(g,denim,s<0?0xb75830:0xb9552c,93,132,[10,14],(u,v,x,d)=>
     path(u,v,x,1.24+8*ease(0,8,d)+1*sin(x*.19+2*v)))
   flatPatch(g,denim,0xa34d2b,99,47,[11,8],(u,v,x,d)=>{
     const dy=y+98+v*47-8.1*sin(PI*u)*(1-v)+.061*x
     return onFront(s*(92+x),dy,12.41+3.12*ease(0,3,d)).slice(0,3)
   })
   const front=onFront(92*s,y+112,16)
   g.disc(0,brass,0x957555,front,[.29*s,.132,1],7.6,6)
}
function collar(g){
   // Inner wool has room to fold behind the two outside lapels.
   // Close the neck with dark ribbing. Keep all the zip teeth under it.
   g.rings(0,liner,0x423d36,47,[
    [377,91,89,0,5,.571],[393,106,112,0,8,.631],
    [412,122,124,0,11,.78],[425,129,126,0,12,.884],[432,131,127,0,12,.96],
    [436,129,122,0,12,.824],[441,131,123,0,12,.91],[449,129,125,0,12,1],
    [463,123,121,0,12,.977],[471,121,116,0,13,.931],[474,118,114,0,13,.836],
    [481,117,116,0,13,.955],[491,111,117,0,13,.94],[496,106,114,0,12,.947],
    [501,94,103,0,11,.828],[508,82,89,0,9,.674],[509,68,74,0,6,.471],
    [504,45,53,0,2,.329],[506,9,16,0,-3,.26],[500,1,1,0,0,.215]
   ],(p,x,z,j,a)=>{
     const pleat=sin(7*a+.141*j)+.42*sin(11*a-.226*j)
     p[0]+=1.27*pleat
     p[1]-=19*max(0,z)**3*(1-ease(8,18,j))+1.79*pleat
     p[2]+=1.81*cos(.417*j+7*a)+11*ease(.51,1,z)*(1-ease(9,17,j))
     p[3]=a*102
   })
   for(const s of [-1,1]){
      flatPatch(g,denim,0xb85a2c,57,151,[9,17],(u,v,x,d)=>{
        const y=375+v*114+13*(u-.5)
        const r=8+24.2*sin(PI*u*.89)*(.4+.6*v)
        return onFront(s*(18+68*v+x*.821),y,r).slice(0,3)
      })
      const line=[]
      for(let j=0;j<15;j++){
        const v=j/14
        line.push(onFront(s*(1+68*v),372+114*v,14).slice(0,3))
      }
      g.cord(0,reed,0x794327,7,line,2.23)
   }
}
function shoulder(s,v,u=.5){
   const a=-.196+v*2.412
   const arc=ease(.662,1,v)
   const q=2*u-1
   const lower=1-ease(.0,.31,v)
   const x=(137.5+12.2*sin(a*2.31+.23*s)-21*arc+2.061*s+20*lower)*s
   const xx=x+q*(28+4*v)
   const y=86+381*min(1.,v*1.366)+41.7*sin(PI*arc)-62.2*arc-31*lower
   const w=station(chest,y)
   const d=station(chest,y,2)
   const r=pow(max(.0,1-pow(abs(x)/w,2/.843)),.4115)
   const front=d*r+13+12*sin(v*PI)-7*lower
   const z=blend(front,-98,arc)
   return [xx,y,z-4*q*q-q*s*(14+6*cos(.3+v*6))*(1-arc)]
}
function straps(g){
   for(const s of [-1,1]){
     // Full rolled binding, slightly raised middle and two parallel
     // rows of topstitching along the edge of the padded canvas.
     g.surface(0,binding,0x303d3d,24,47,(u,v)=>{
       const a=turn*(u-.5)
       const q=signPower(sin(a),.39)
       const [x,y,z]=shoulder(s,v,.5+.5*q)
       const up=11.5*signPower(cos(a),.63)
       const rotation=PI*ease(.679,.955,v)
       const seam=19*abs(abs(a)-.913)
       return [x,y+up*sin(rotation),z+up*cos(rotation),a*21,v*671,.72+.28*ease(-.329,.415,cos(a)),seam]
     },true)
     for(const edge of [0,1]){
       const path=Array.from({length:38},(_,j)=>shoulder(s,j/37,edge))
       g.cord(0,reed,0x4a5351,8,path,3.977,[1,0,0])
     }
     const support=shoulder(s,.361)
     const at=shoulder(s,.52)
     for(const [i,p] of [support,at].entries()){
         const [x,y,z]=p
         const outline=[[-21,-12],[-17,-14],[16,-14],[20,-11],[20,11],[16,14],[-17,14],[-21,11],[-21,-12]]
         g.cord(0,steel,i===0?gunmetal:charcoal,8,outline.map(([a,b])=>[x+a,y+b,z+15.3-.219*s*a]),3.8,[0,0,1])
         g.cord(0,brass,0xa38965,7,[[x-18,y,z+17.3+4*s],[x+18,y,z+17.3-4*s]],2.6,[0,1,0])
     }
   }
   const left=shoulder(-1,.361),right=shoulder(1,.361)
   const center=169
   flatPatch(g,binding,0x404b48,right[0]-left[0],25,[33,6],(u,v,x,d)=>{
     const bow=pow(sin(PI*u),.812)
     const depth=blend(blend(left[2],right[2],u)+19,center,bow)
     return [blend(left[0],right[0],u),blend(left[1],right[1],u)+25*(v-.5)-6*bow,
       depth+1.26*sin(PI*v),.9+.097*bow]
   })
   // Pressed release clasp just to one side of the centreline.
   const y=left[1]-5.61,z=center-1.3
   g.rings(0,steel,0x323837,16,[
     [y-17,19,4,35,z-1,.89,0,.565],[y-14,23,7,35,z,.97,0,.36],
     [y+14,23,7,35,z,1,0,.36],[y+17,19,4,35,z-1,.93,0,.55]
   ])
   for(let j=0;j<4;j++){
      const x=24+j*6
      g.cord(0,rib,0x535752,6,[[x,y-6,z+7],[x,y+6,z+7]],1.511,[1,0,0])
   }
}
export function fieldCoat(g){
   g.rings(1,reed,0x414a49,32,[
     [-63,117,93,0,0,.57],[-44,159,113,0,0,.614],[-9,186,121,0,0,.713],
     [31,178,117,0,0,.832],[67,166,108,0,0,.916]
   ])
   g.surface(0,canvas,0xab552c,51,60,(u,v)=>{
     const a=turn*(u-.5)
     const p=point(a,-68+579*v)
     const pull=ease(398,511,p[1])*ease(.18,.89,cos(a))
     p[1]-=87*pull
     p[2]-=51*pull
     return p
   },true)
   zip(g)
   collar(g)
   for(let s of [-1,1])pocket(g,s)
   straps(g)
}
