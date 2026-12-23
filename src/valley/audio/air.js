// Listener exposure. At the intake, sound from the lake and the trees
// enters through the actual doorways. Use the quay survey even though
// the terrain raster continues into deep water underneath its footings.
import {apron,orchard,shoreline as origin,width,length} from '../../works/bounds.js'
import {annex} from '../../works/walkways.js'
import {raw,woods,clamp,smooth,R} from '../../land.js'
import {lakeAt} from '../../swell.js'
import {stream} from './samples.js'
const {cos,sin,hypot,abs,min,max}=Math

// Close sources use a geometric opening, diffuse ones also receive
// transmission through windows. Never rely on a building's lobby state.
export function outsideEar(p,ear){
 const x=ear.x-origin.x,z=ear.z-origin.z,y=ear.y-origin.y
 const orbital=['helios','cassini','south'].includes(p.deck?.id)
 if(orbital||p.pod)return .011
 if(p.dive)return .007
 if(p.mode==='drive')return .276
 if(p.mode==='rail')return .261
 if(p.plane)return .172
 if(!p.sheltered)return 1
 if(abs(z)>length+2||x<annex.west-1||x>width+1||y>12.5)return .112
 if(x<annex.east+.18&&y<4.141){
   const front=hypot(x-annex.door,z+annex.end)
   const side=hypot(x-annex.west,min(abs(z),abs(z+21.6)))
   // At the north corner both doors carry pressure. Combine the
   // closed fractions so crossing their bisector makes no hard edge.
   return 1-.883*smooth(.373,5.72,front)*smooth(.373,5.72,side)
 }
 const side=hypot(x-width,z+7.2)
 const gate=hypot(x-4.73,abs(z)-length)
 const h=1-smooth(2.2,4.31,y)
 return .092+.908*h*(1-smooth(.813,6.43,min(side,gate)))
}
const skirt=Array.from({length:10},(_,i)=>[cos(i*.2*Math.PI),sin(i*.2*Math.PI)])
export function surroundings(ear,base=raw,foliage=woods){
 const {x,y,z}=ear
 const u=x-origin.x,v=z-origin.z
 // Shore normal in the listener's tangent plane. Beyond the north
 // edge the waves continue without the hard return from the wall.
 const w=max(apron.west-u,u-apron.east,apron.top-v,v-apron.bottom)
 const yard=1-smooth(1.68,14.21,w)
 let water=0,grass=0,dx=0,dz=0,bank=0,crown=0
 if(yard<1){
   if(y<24){
     for(const [a,b] of skirt){
       const near=1-smooth(-2.76,.281,base(x+6.1*a,z+6.1*b))
       const far=1-smooth(-3.81,.737,base(x+31*a,z+31*b))
       const weight=near*.712+far*.288
       water+=weight;dx+=a*weight;dz+=b*weight
     }
     const rim=hypot(dx,dz)
     water*=.1
     bank=clamp(rim*.341)
     dx/=max(1,rim);dz/=max(1,rim)
   }
   grass=smooth(.077,.714,foliage(x,z))*(1-smooth(.42,1,water))
 }
 if(yard){
    let rim=apron.top-v,ax=0,az=-1
    if(u-apron.east>rim){rim=u-apron.east;ax=1;az=0}
    if(apron.west-u>rim){rim=apron.west-u;ax=-1;az=0}
    const quiet=1-smooth(17,30,v)
    const near=smooth(-27,3,rim)*quiet
    water+=(.124+near*.733-water)*yard
    bank+=(quiet*(1-smooth(.83,13,abs(rim)))-bank)*yard
    dx+=(ax-dx)*yard;dz+=(az-dz)*yard
    grass*=1-yard
    for(const a of orchard){
       const d=hypot(u-a[0],v-a[1],y-origin.y-.74*a[2])
       crown=max(crown,1/(1+(d/6.756)**2))
    }
    grass+=crown*yard
 }
 const height=1-smooth(4,25,y)
 return {bank:bank*height,water:water*height,dx,dz,grass,quay:yard}
}

// The wind field and its derivatives must meet across the cylinder seam.
// Large pressure fronts carry smaller volumes of rough air.
export function turbulence(x,z,t){
 const slow=.5+.224*sin(306*x/R+.0138*z-.294*t)+.162*cos(621*x/R-.0566*z-.551*t)+
   .112*sin(1327*x/R-.029*z-.712*t)
 const eddy=.5+.204*cos(2901*x/R+.083*z-1.361*t)+.196*sin(1371*x/R-.23*z-1.576*t)+
   .10*sin(1713*x/R+.117*z+3.21*t)
 return {slow,eddy}
}
export function airValues(p,ear,v,time){
 const {slow,eddy}=turbulence(ear.x,ear.z,time)
 const storm=clamp(p.storm||0)
 const open=outsideEar(p,ear)
 const speed=min(178,abs(p.v||0))
 const breeze=slow*.727+eddy*.273
 const swell=v.water+.318*v.bank>.018?
   lakeAt(ear.x+v.dx*3.1,ear.z+v.dz*3.1,time,storm):null
 const crest=swell?clamp(.324+swell.height*6.72-2.81*swell.dz):0
 const spray=p.mode==='boat'?smooth(1.8,23,speed):0
 const waves=clamp(.912*v.water+.31*v.bank)
 const leaves=(p.snow?.21:1)*(.097+v.grass*.903)*(p.street?.61:1)*(.327+.681*breeze+storm*.57)
 const low=(.077+.096*breeze+.067*storm+speed*.00078)*(.241+.759*open)
 const rush=(.005+.036*breeze*breeze+.028*storm+.00283*min(73,speed))*open
 const rustle=(.014+.048*eddy*eddy)*leaves*open
 const surf=(.013+.034*crest+.053*storm)*(.17+.83*open)*waves+.117*spray
 const high=(.004+.019*crest*crest+.018*storm)*open*waves+.037*spray
 const windHz=136+211*breeze+storm*165+speed*2.81
 const bodyHz=507+471*eddy+speed*2.313
 const bankPan=.91*(v.dx*cos(p.yaw)+v.dz*sin(p.yaw))
 return {windHz,bodyHz,slow,eddy,crest,breeze,bankPan,low,rush,rustle,surf,high,open}
}

// Air and exposed water share the same non-tonal noise as the tyres
// and rain. Offsetting and continuously changing the speed of each
// playback source keeps the two sides from beating at the loop point.
export function airTape(ctx){
 const b=ctx.createBuffer(2,ctx.sampleRate*6,ctx.sampleRate)
 const random=stream(619237)
 for(let j=0;j<2;j++){
   const ch=b.getChannelData(j)
   for(let k=0;k<ch.length;k++)ch[k]=random()
 }
 return b
}
export function atmosphere(ctx,out,b,check=surroundings){
 const pan=ctx.createStereoPanner()
 pan.connect(out)
 function voice(f,q,phase,rate,lp=false,aimed=false){
    const n=ctx.createBufferSource(),band=ctx.createBiquadFilter(),vol=ctx.createGain()
    n.buffer=b;n.loop=true
    n.playbackRate.value=rate
    band.type=lp?'lowpass':'bandpass';band.Q.value=q;band.frequency.value=f
    vol.gain.value=0
    n.connect(band)
    if(lp){
      const bass=ctx.createBiquadFilter()
      bass.type='highpass';bass.frequency.value=31;bass.Q.value=-1
      band.connect(bass).connect(vol)
    }else band.connect(vol)
    vol.connect(aimed?pan:out)
    n.start(0,phase)
    return (t,w,hz,scale,speed)=>{
      vol.gain.setTargetAtTime(w,t,speed)
      band.frequency.setTargetAtTime(hz,t,.28)
      n.playbackRate.setTargetAtTime(rate*scale,t,.82)
    }
 }
 const low=voice(285,-2.89,.211,.916,true)
 const band=voice(721,.694,3.871,.987)
 const high=voice(2827,.813,5.01,.791)
 const water=voice(774,.947,3.117,.813,false,true)
 const air=voice(2841,1.61,1.417,.873,false,true)
 let zone,last=-999,survey=-999,ex=0,ey=0,ez=0,state
 function push(t,time,p,ear){
   if(t>=last&&t-last<.023)return state
   if(!zone||t<survey||t-survey>.614||(ex-ear.x)**2+(ez-ear.z)**2+(ey-ear.y)**2>1.34){
     zone=check(ear)
     ex=ear.x;ey=ear.y;ez=ear.z;survey=t
   }
   last=t
   const s=airValues(p,ear,zone,time)
   low(t,s.low,s.windHz,.951+.143*s.slow,.361)
   band(t,s.rush,s.bodyHz,.911+.273*s.eddy,.173)
   high(t,s.rustle,2119+1765*s.breeze,.763+.314*s.breeze,.163)
   water(t,s.surf,544+133*s.crest+145*s.eddy,.916+.153*s.crest,.247)
   air(t,s.high,1731+1113*s.crest+397*s.breeze,.813+.194*s.eddy,.111)
   pan.pan.setTargetAtTime(s.bankPan*.432*zone.bank,t,.213)
   state={...zone,...s}
   return state
 }
 return push
}
