// Survey locations of the five drain shoes. Share the bore, exit axis
// and mouth with the cast ironwork, ballistic sheet and splash emitter.
// t runs down a tube from its outer end toward the rolled rim.
import {length as L,porte} from './bounds.js'
import {columnZ,front,span} from './portico.js'
const {sqrt,hypot,min,max,exp,sin}=Math
const description=[
 // type, x, y, z, dy, dz, outside radius, catchment in m², grate size
 ...[-1,1].map(s=>[0,s*8.6,.184,-L-.816,0,-1,.081,244,.427,.383]),
 ...[-1,1].map(s=>[1,front+s*(span+.229),.073,columnZ+.394,-1,0,.047,18.4,.284,.276]),
 [2,porte.x+4.321,.124,L+.711,-.13,.081,.061,23.2,.307,.329]
]
export const drains=description.map(([kind,x,y,z,dy,dz,r,area,width,depth],i)=>{
 const k=1/hypot(dy,dz)
 dy*=k;dz*=k
 const lip=r*.321,bore=.831*r
 const deck=kind===2?-.0205:-.0045
 const shoe=kind===0?z-.093:kind===1?z:z+.063
 const grate=deck+(kind===0?.036:.031)
 const X=x,Y=y+dy*lip,Z=z+dz*lip
 return {kind,i,x,y,z,dy,dz,r,area,width,depth,lip,bore,deck,shoe,grate,X,Y,Z}
})
export const gRain=9.81
export function conditions(now,rain,water,pipe,out){
 // A full squall on the main roof corresponds to about 4.5 L/s.
 // Drain slowly after the last showers, with occasional surges as
 // the head of water changes behind a downpipe bend.
 const phase=pipe.i*2.873
 const wave=1+.089*sin(3.153*now+phase)+.037*sin(8.931*now+phase*1.7)+.054*sin(now*.794+phase*2.631)
 const residual=max(0,water-rain)
 const supply=min(1,rain*.924+.144*residual*residual+.076*rain*water)
 const flux=wave*supply*pipe.area*67/3600000
 const flat=pipe.kind===0
 const velocity=flat?.203+.738*sqrt(supply)*sqrt(wave):.481+.983*sqrt(supply)*wave
 const size=flux/velocity
 const bore=pipe.bore
 let chord=0
 if(flat){
    // Invert the area of a circular segment with its floor at the
    // lip. The stream has a flat upper face at release. Each side
    // narrows as gravity accelerates the water through the air.
    let lo=0,hi=bore*2
    for(let i=0;i<17;i++){
       const m=(lo+hi)*.5,k=bore-m
       const a=bore*bore*Math.acos(k/bore)-k*sqrt(max(0,bore*bore-k*k))
       if(a<size)lo=m
       else hi=m
    }
    chord=flux>0?(lo+hi)*.5:0
 }else chord=min(bore,sqrt(size/Math.PI))
 const Y=pipe.Y+(flat?chord*.436-bore:0)
 const vy=pipe.dy*velocity,vz=pipe.dz*velocity
 const lift=Y-pipe.grate
 const flight=(vy+sqrt(vy*vy+2*gRain*lift))/gRain
 out.supply=supply;out.flux=flux
 out.velocity=velocity;out.chord=chord
 out.vy=vy;out.vz=vz;out.Y=Y;out.flight=flight
 out.hit=pipe.Z+vz*flight
 out.speed=hypot(vy-gRain*flight,vz)
 out.gain=1-exp(-supply*14)
 return out
}
