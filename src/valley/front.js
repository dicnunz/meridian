// A forecast in station coordinates. Broad banks roll down the valley
// obliquely, and the two showers along the front break up independently.
// Azimuthal harmonics must be whole numbers on this cylinder. A car can
// outrun a patch of rain and return to the road where it already fell.
import {R,clamp,smooth} from '../land.js'
import {stormLevel} from '../swell.js'
import {rainy} from '../tempest.js'
const {sin,cos,exp,min,floor}=Math
export const period=1128
const pulse=(v,a,b,c,d)=>smooth(a,b,v)*(1-smooth(c,d,v))
function intensity(v,phase,power,tail){
 if(v<=-121||v>=114||!power)return 0
 const passage=.274*pulse(v,-121,-86,-78,-32)+
    .902*pulse(v,-76,-32,11,73)+tail*pulse(v,24,65,83,114)
 const gust=.901+.139*sin(phase+v*.126)+.053*cos(v*.493+1.628)+.034*sin(phase*2+v*.938)
 return clamp(passage*gust*power)
}
// Surface reservoir at a particular patch of the street. Estimate recent
// rainfall back along that patch's own history, not the player's path.
// Integrate the local filling and evaporation equation exactly over each
// interval, including the rising edge. No convergence
// period on a camera cut, no large per-sector histories to persist.
function reservoir(v,phase,power,tail,seconds,sun){
 if(!power||v<=-121)return 0
 const since=Math.max(0,(v-114)*seconds)
 if(since>=411)return 0
 const dry=.0113+.0076*sun
 const now=min(114,v)
 let w=0
 // Anchor the quadrature to the moving patch. Once the last shower
 // has passed, the remaining solution is pure exponential recession.
 // 2.75 seconds resolves the shortest fluctuation in the rain.
 const dt=2.75
 for(let i=floor((now+121)*seconds/dt);i>=0;i--){
   const t=now-(i+.5)*dt/seconds
   const water=intensity(t,phase,power,tail)
   const fill=water*.162
   const loss=dry*(1-.653*water)
   const gain=1-exp(-(loss+fill)*dt)
   w+=gain*(fill/(loss+fill)-w)
 }
 return clamp(w)*exp(-dry*since)*(1-smooth(359,411,since))
}
// Static cameras, shared fixed-weather shots and the free-running sky
// all supply the same values to the renderer, tyres, ear and wiper motor.
export function front(out,x,z,t,hour,weather=0,auto=true){
 out.storm=stormLevel(weather)
 out.rainLevel=out.roadWater=rainy(weather)?1:0
 out.showers=out.prism=0
 out.weatherCode=weather
 if(!auto||weather!==0||!Number.isFinite(t))return out
 const band=floor(t/period)
 const u=t-band*period
 if(u<6||u>1102)return out
 const a=x/R,b=(z+25831)/R
 const k=band*2.399963229729
 const bend=sin(3*a+1.423*b+k)
 const duration=1+.091*sin(k+4*a-6.54*b)
 const contour=66*bend+27*sin(4.519*b-7*a+k*.67)+10*sin(11*a+10.42*b-k)
 const v=(u-417-45*sin(k)-contour)/duration
 if(v<=-236||v>=567)return out
 const pocket=.752+.228*cos(7*a-8.167*b+k*1.187)+.097*cos(19*a+13*b-k)
 const power=clamp(clamp(.748+.362*cos(2.716*k)+.216*sin(k*.871)-.126*(1-bend))*pocket)
 const tail=.27+.204*cos(8*a+5.1*b+k*.721)
 const phase=32*a-18*b+1.527*k
 const rain=intensity(v,phase,power,tail)
 const sun=smooth(-.24,.29,cos((hour-12.5)*Math.PI/12))
 const wet=reservoir(v,phase,power,tail,duration,sun)
 const cover=pulse(v,-236,-92,11,171)
 const core=pulse(v,-158,-43,21,95)
 const depth=clamp(.391*cover+.368*core+.053*rain+.083*power*core+.052*sin(v*.062+phase)*cover)
 const trailing=pulse(v,31,75,112,148)
 out.storm=min(.886,depth)
 out.rainLevel=rain
 out.roadWater=wet
 // The trailing edge can let low sunlight reach the receding spray.
 out.prism=trailing*sun*power*smooth(.068,.36,tail)*(1-smooth(.29,.614,depth))
 out.showers=trailing*power
 const thunder=power>.67&&v> -42&&v<40
 out.weatherCode=thunder?5:rain>.0001?3:depth>.318?2:0
 return out
}
