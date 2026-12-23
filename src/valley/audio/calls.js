// Thin voices carry across the valley. Each phrase has independent
// pressure, pitch, roughness and small timing errors. No voice runs as
// an oscillator between syllables.
import {TAU,finish,stream,make,band,sampleRate as rate} from './samples.js'
const {sin,cos,min,max,abs,exp,sqrt,round}=Math
const limit=x=>min(1,max(0,x))
const ramp=t=>{const u=limit(t);return u*u*(3-2*u)}
const lerp=(a,b,t)=>a+(b-a)*t
// Onset in seconds, duration, initial, peak and release frequency,
// fraction of the call at the peak, strength and rasp.
const phrases=[
 [[0,.141,2415,3421,2128,.718,.731,.14],[.176,.105,3160,3599,2767,.417,.6,.17],
  [.339,.081,1924,2756,3263,.31,.918,.22],[.442,.182,2147,2851,1527,.332,1,.319],
  [.642,.063,1728,2107,2310,.391,.528,.46]],
 [[0,.123,3871,4107,2589,.17,.841,.41],[.141,.06,3426,3113,2964,.381,.677,.33],
  [.231,.076,2113,3893,2389,.604,.894,.36],[.333,.073,2197,3882,2437,.621,1,.24],
  [.443,.091,2248,3913,2269,.476,.81,.19],[.781,.19,3427,2361,3510,.657,.487,.31]],
 [[0,.199,1784,2266,1846,.813,.71,.11],[.248,.126,1721,2609,2131,.234,1,.11],
  [.439,.217,1761,1533,2719,.394,.936,.21],[.896,.092,3219,3048,2115,.313,.679,.19]],
 [[0,.062,3899,3334,3892,.811,.781,.41],[.079,.123,4174,4381,3013,.13,.571,.31],
  [.398,.213,2531,2729,3483,.434,.879,.38],[.623,.123,3164,4147,2843,.495,.928,.25],
  [.817,.142,3071,3788,3476,.761,.691,.18],[.976,.058,3258,3043,2579,.432,.582,.14]],
 [[0,.106,1715,2434,2217,.814,.715,.61],[.187,.116,2147,2619,1629,.42,.932,.21],
  [.446,.079,2231,2712,2587,.48,.73,.24],[.544,.083,2267,2679,2531,.63,.721,.34],
  [.633,.06,2176,2641,2538,.79,.799,.49],[.806,.157,2903,2189,1540,.246,.417,.61]],
]
export function song(j){
 const phrase=phrases[j],r=stream(37151+17491*j)
 const x=make(1.159)
 for(const [t,d,a,b,c,peak,amp,rasp] of phrase){
   const start=round(t*rate)
   const n=round(d*rate)
   let phase=0,other=0,breath=0,grain=0,rapid=0,lower=0
   const beat=34+19*r(),detune=1.026+.027*r(),throat=1+.091*r()
   for(let i=0;i<n;i++){
     const time=i/rate,u=i/n
     const edge=u<peak?lerp(a,b,ramp(u/peak)):lerp(b,c,ramp((u-peak)/(1-peak)))
     const reed=sin(TAU*time*beat*(1+.064*u))
     breath+=.013*(r()-breath)
     rapid+=.259*(r()-rapid)
     lower+=.071*(rapid-lower)
     grain+=.724*(r()-grain)
     const tract=1+.007*sin(22.1*u)+.005*sin(41*u+1.612)
     const f=edge*(tract+.053*breath+.121*rasp*reed)
     phase+=TAU/rate*f
     other+=TAU/rate*f*detune*throat
     const attack=ramp(u*6.281)*ramp((1-u)*3.887)
     const amplitude=.81+rasp*.328*reed+.104*sin(8.618*u)
     const h=amp*amplitude*attack
     x[start+i]+=h*(sin(phase+.204*sin(u*14.2))+
       (.113+.084*rasp)*sin(2*phase+1.217)+.117*sin(other)*rasp+
       (f<3050?.041*sin(3*phase):0)+.129*grain*rasp+.18*(rapid-lower)*rasp)
   }
 }
 return finish(x,.124)
}

// Two coupled sound sources and a shifting tube. A coarse break in
// the long falling note, shorter yelps in flight.
export function gull(j){
 const x=make(1.82),r=stream(6113*82+j*537)
 const rows=[
   [[0,.168,713,1324,1211,.27,.321],[.233,.96,1227,1961,1090,.219,1]],
   [[0,.597,1073,1586,977,.247,.861],[.729,.268,1147,1536,1263,.36,.978],[1.052,.244,1191,1621,1262,.43,.831]],
   [[0,1.017,971,1662,779,.167,.977],[1.164,.371,866,1644,1178,.218,.474]]
 ][j]
 for(const [at,d,f0,f1,f2,peak,g] of rows){
    let phase=0,rasp=0,other=0,voice=0,bite=0,sibilance=0
    const offset=round(at*rate),span=round(d*rate)
    for(let k=0;k<span;k++){
       const u=k/span,time=k/rate
       const open=ramp(10*u)*ramp(3.61*(1-u))
       const yelp=ramp((u-peak)/(1-peak))
       const target=.781*(u<peak?lerp(f0,f1,ramp(u/peak)):lerp(f1,f2,.76*yelp+.24*ramp((u-.371)/.124)))
       const noise=r()
       rasp+=.066*(noise-rasp)
       sibilance+=.731*(noise-sibilance)
       bite+=.0051*(noise-bite)
       const f=target*(1+.022*sin(12.17*u)+.014*sin(48.1*time)+.118*bite+.053*rasp+.014*sin(78.1*time+.41*sin(26*u)))
       phase+=TAU*f/rate
       other+=TAU/rate*(f*.489+73*sin(8*u)+f*rasp*.161)
       const q=(1+sin(time*196+1.177*sin(time*31)))*.5
       const rough=.133+.131*q+.361*yelp+.337*(1-open)
       const a=(.91+.116*sin(18.91*u)+.061*q+1.316*bite)*(1-.49*yelp)
       const p=phase+rough*(.619*sin(other)+.261*sin(phase*.741)+rasp)
       const y=sin(p)*(.75+.21*yelp)+.273*sin(p*2-.33)+.103*sin(p*3+1.92)+.077*sin(p*3.99)
       voice+=.83*(y-voice)
       const hiss=sibilance-rasp
       x[offset+k]+=g*a*open*(.73*voice+rough*(.626*hiss+.579*sin(other)))
    }
 }
 return finish(x,.076,.571)
}

export function crickets(j){
 const r=stream(15473+j*331),x=make(1.679)
 let t=.012,phi=0
 for(let k=0;k<3+j;k++){
   const n=3+round(abs(r())*1.7)
   const hz=3967+231*j+87*r()
   const loud=.82+.16*r()
   const repeat=.041+.004*r()
   for(let i=0;i<n;i++){
     const time=t+i*repeat,at=round(rate*time)
     const d=.0131+.008*abs(r())
     const span=round(rate*d)
     for(let a=0;a<span&&at+a<x.length;a++){
       const u=a/span
       phi+=TAU/rate*(hz+47*sin(4*u)+29*r())
       x[at+a]+=loud*ramp(5*u)*ramp(1.811*(1-u))*
          (sin(phi)+.092*sin(phi*2-.41)+.088*r())
     }
   }
   t+=n*repeat+.197+.091*r()
 }
 return finish(x,.083)
}
export function pinion(j){
 const r=stream(31873+731*j),x=make(.719)
 const period= j===0?TAU/20.7:TAU/38.12
 for(let i=0;i<(j===0?2:4);i++){
   const t=period*i
   const g=(1-i*.109)*(.9+.12*r())
   for(let n=0;n<21;n++){
     const v=abs(r()),a=g*sin(3.14159*v),at=t+v*period*.63
     band(x,at,.096,r,164+81*r(),.976,1.294*a,.021)
     band(x,at+.012,.086,r,1167+714*r(),.768,.331*a,.014)
     band(x,at+.017,.065,r,2714+918*r(),1.476,.117*a,.012)
   }
 }
 return finish(x,.089,.614,111,1291)
}
