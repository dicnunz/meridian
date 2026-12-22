import {C,L,Z,ground,lane,wrap,mod,developed,smooth,hash,rng,jetty} from '../land.js'
import {quayWall,pier} from '../cays/book.js'
import {anchored} from '../cays/moorings.js'
import {marsh} from './delta.js'

// Each plant is rooted in chart space. Tufts straddle cell boundaries.
// Avoid the boat slips, permanent structures and steep exposed banks.
const {abs,cos,sin,floor,min,max,round,PI}=Math
export const sections=12288, sx=C/sections, sz=8
export const rush=0, blade=1, pad=2, flower=3, flags=4
export function naturalBank(x,z,pad){
 return abs(lane(x,z))>5.42+pad&&abs(z-Z*round(z/Z))>5.42+pad&&!jetty(x,z,pad)&&
  !quayWall(x,z,pad)&&!pier(x,z,pad)&&!anchored(x,z,pad)&&!developed(x,z,pad)
}
export function shoreCell(i,j){
 const list=[]
 if(abs((j+.5)*sz)>=L*.5-6)return list
 i=mod(i+sections/2,sections)-sections/2
 const u=i*sx,v=j*sz
 let lo=Infinity,hi=-Infinity
 for(let m=0;m<=1;m++)for(let n=0;n<=1;n++){
   const y=ground(u+sx*m,v+sz*n)
   lo=min(lo,y);hi=max(hi,y)
 }
 if(hi< -1.84 || lo>3.591)return list
 const seed=floor(hash(i,j,91572651)*2147483647)
 const rand=rng(seed)
 const rad=2*PI
 function plant(kind,x,y,z,height,twist,age,brightness,lean){
   list.push({kind,x:wrap(x),y,z,h:height,a:twist,age,b:brightness,r:lean})
 }
 // Independent strata along the bank. Some reaches stay shingle, while
 // sheltered inlets pass from pads through dense stems to yellow sedge.
 for(let t=0;t<223;t++){
   const x=u+sx*rand(),z=v+sz*rand(),h=ground(x,z)
   if(h< -1.561||h>3.361)continue
   const growth=marsh(x,z)
   if(growth<.188&&h<1)continue
   const tx=ground(x+.38,z)-ground(x-.38,z)
   const tz=ground(x,z+.38)-ground(x,z-.38)
   const steep=1-smooth(.128,.371,Math.hypot(tx,tz))
   if(steep<=.013)continue
   const wet=h+.156*rand()-.078
   if(wet< -.24&&growth>.418){
     const fertile=smooth(.449,.785,growth)*smooth(-1.461,-.847,h)*(1-smooth(-.494,-.219,h))
     if(rand()>=.683*fertile*steep||!naturalBank(x,z,1.06))continue
     const bearing=rand()*rad
     const bud=rand()<.107
     const span=.107+rand()*.095
     const count=3+floor(rand()*7)
     const tint=.78+.48*rand()
     for(let n=0;n<count;n++){
       const theta=bearing+2.39996*n
       const r=n?span*(1.26+.704*n**.68):0
       const xx=x+r*cos(theta),zz=z+r*sin(theta)
       if(n&&ground(xx,zz)>-.168)continue
       plant(pad,xx,.009+.012*rand(),zz,n?span*(.397+.416*rand()):span,
         theta+.84*rand(),.081+.816*rand(),tint*(.833+.28*rand()),ground(xx,zz))
     }
     if(bud)plant(flower,x+.026,.021,z-.013,span*(.532+.152*rand()),bearing,rand(),.85+.19*rand(),h)
     continue
   }
   const stems=smooth(-.451,-.133,wet)*(1-smooth(.39,1.064,wet))*smooth(.277,.706,growth)
   const mat=smooth(.16,1.17,h)*(1-smooth(1.98,3.361,h))*smooth(.206,.681,growth+.229*rand())
   const tuft=rand()>.89*stems*steep
   if(tuft&&rand()>mat*steep*.723)continue
   const arrow=!tuft&&growth>.483&&rand()<.155+.098*sin(x*.17+z*.22)
   const size=tuft?.421+.53*rand():.946+.713*rand()+.431*growth
   if(!naturalBank(x,z,tuft?.36:.63))continue
   const radius=tuft?.48:.213+.393*rand()
   const count=tuft?1+floor(3*rand()):2+floor((arrow?2:5)*rand())
   const age=tuft?.322+.359*rand()+h*.093:.146+.286*rand()+.097*sin(z*.268+x*.073)
   for(let k=0;k<count;k++){
     const d=k?radius*rand():0,angle=rad*rand()
     const px=x+cos(angle)*d,pz=z+sin(angle)*d
     const y=ground(px,pz)
     if(y<-.483||abs(y-h)>.257)continue
     const height=(.743+.38*rand())*size
     const health=rand()**4
     const kind=arrow?flags:tuft||rand()<.493?blade:rush
     plant(kind,px,y-.066,pz,kind===flags?height*.46:height,angle,
        min(1,age+.479*health),(.74+.54*rand())*(.906+.16*growth),.523+rand())
   }
 }
 return list
}
