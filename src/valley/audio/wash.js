// A wave wall, a breaking bow and loose canvas each have their own
// excitation. Synthesis only. No captured water or sailing recordings.
import {make,finish,mode,band,stream,loop,sampleRate as rate,TAU} from './samples.js'
const {min,max,abs,sin,cos,exp,sqrt}=Math

// A population of bubbles follows a short rush of air. Smaller radii
// divide into higher and briefer partials. The trapped bubble starts
// flat and rises toward its unloaded resonance as it separates.
function plume(x,r,n,t,spread,power,size){
 for(let j=0;j<n;j++){
   const q=abs(r()),a=q*q
   const radius=(.443+size*(.575+5.948*abs(r())**2))
   const hz=min(8530,3254./radius)
   const decay=.0011+3.85/hz
   const strength=(1-.73*a)*(1+.49*r())*(.33+.136*radius)*power
   const at=t+spread*a
   mode(x,at,hz,decay,strength,-.245+.088*r())
   if(j%2===0)band(x,at,decay*4,r,min(9621,hz*(1.71+.47*r())),1.472,strength*1.577,decay*.713)
 }
}
function breakAt(x,r,t,g,wide){
  band(x,t,.117*wide,r,315,1.237,1.25*g,.027*wide)
  band(x,t+.007,.303*wide,r,911,.707,.747*g,.055*wide)
  band(x,t+.013,.426*wide,r,3156,.911,.38*g,.083*wide)
  plume(x,r,74,t+.011,.273*wide,g*.222,1.23*wide)
}
export function swash(j){
 const r=stream(12717+j*72499)
 const x=make(1.642)
 const scale=.897+.357*r()
 // The swell arrives in a front of variable length, followed by
 // a long tail of individual drops running down the edge.
 const length=.59+abs(r())*.68
 const roll=make(1.387)
 band(roll,0,1.414,r,118,.964,1.116)
 band(roll,0,1.414,r,374,.843,.471)
 band(roll,0,1.414,r,1677,.728,.099)
 band(roll,0,1.414,r,4684,1.271,.042)
 for(let i=0;i<roll.length;i++){
   const t=i/rate,u=t/length
   const rise=1-exp(-43*u*u)
   x[i]=roll[i]*(rise**1.28)*exp(-4.33*u)*(.613+.276*cos(t*13+2.11*j)+.097*sin(t*67+j))
 }
 for(let a=0;a<117;a++){
    const u=abs(r()),v=sin(u*3.14)**.714
    const time=length*u*u+.041*r()+.07
    const power=(1.071-u)*(.47+.397*r())*v*(j%2?.92:1.223)
    const f=366+894*abs(r())+557*u
    band(x,time,.162,r,f,1.413,.167*power,.022)
    plume(x,r,7,time,.113,power*.103,scale*1.192)
 }
 const rush=.108+abs(r())*.372
 for(let k=0;k<4;k++) {
    const at=rush+abs(r())*.436
    const g=.103+abs(r())*.396
    const tone=1.17+abs(r())*.894
    for(let i=0;i<19;i++){
       const u=abs(r()),t=at+u*.113
       const hz=217+317*abs(r())
       mode(x,t,hz,.019, .137*g, -.176)
       plume(x,r,3,t,.153,(1.2-u)*.11*g,tone)
    }
 }
 // Small drops rather than a second hard collision.
 for(let i=0;i<18;i++){
    const u=abs(r())
    const f=(1247+811*r())/scale
    const a=(1-u)**1.03*(.037+.119*abs(r()))*(j%3===0?.746:j%3===1?.331:.192)
    const at=.247+u*1.214
    mode(x,at,f,.0057+.0034*r(),a,-.228)
    band(x,at+.003,.021,r,1341,.827,a*.773,.0031)
    plume(x,r,4,at+.006,.033,.137*a,.921)
 }
 let low=0
 for(let i=0;i<x.length;i++){
   low+=.38*(x[i]-low)
   const a=3.*low+x[i]
   x[i]=a/sqrt(1+a*a)
 }
 return finish(x,.071,.568,430,2701)
}
export function bowWash(){
 const r=stream(252111)
 const data=make(4.911),n=data.length
 // The stem is always in the water. Whole sheets occasionally
 // break away from the bow and land farther aft against the hull.
 band(data,0,5,r,99,1.148,1.61)
 band(data,0,5,r,441,.879,.784)
 band(data,0,5,r,1296,1.117,.248)
 band(data,0,5,r,3729,.912,.135)
 for(let j=0;j<25;j++)breakAt(data,r,.1+4.26*abs(r()),.271+.198*r(),.914+.334*r())
 for(let j=0;j<83;j++)plume(data,r,63,4.727*abs(r()),.222,.141,1.107+.649*r())
 for(let i=0;i<n;i++){
   const t=i/rate
   data[i]*=.781+.115*sin(6.121*t)+.138*cos(3.217*t)+.129*cos(1.94*t)
 }
 return loop(data,14231)
}
export function canvas(j){
  const r=stream(8831+j*1289)
  const x=make(.987)
  let t=.111
  const count=j===0?2:j===1?4:6
  for(let i=0;i<count;i++){
     const a=(1-.673*(i/count)**1.5)*(.927+.358*r())
     const width=.974+.283*r(),tight=1+.321*r()
     const pulse=make(.392)
     band(pulse,0,.247,r,147*tight,.91,2.622,.044*width)
     band(pulse,.003,.183,r,418*tight,1.271,.982,.039*width)
     band(pulse,.016,.132,r,1217*tight,1.322,.413,.027*width)
     band(pulse,.028,.18,r,2704*tight,1.04,.172,.037*width)
     for(let k=0;k<21;k++){
        const u=abs(r())**1.311
        band(pulse,u*.107,.027,r,2809+2227*r(),1.93,(.331-.296*u)*abs(r()),.0041)
     }
     const from=Math.round(t*rate)
     for(let k=0;k<pulse.length&&from+k<x.length;k++){
        x[from+k]+=pulse[k]*min(1,k/(rate*(.044+.02*cos(k*.00037+j))))*a
     }
     t+=.127+.081*r()
     band(x,.014+abs(r())*.38,.377,r,1477+813*r(),.817,.104,.126)
  }
  // Air passing over and below the slack folds precedes a snap.
  for(let i=0;i<17;i++){
     const u=abs(r()),a=u*.611
     const g=(.663+.337*r())*sin(u*3.14)
     band(x,a,.361,r,176+51*r(),.94,1.117*g,.096)
     band(x,a,.33,r,1054+357*r(),1.24,.274*g,.071)
  }
  let last=0
  for(let i=0;i<x.length;i++){
    last+=.05*(x[i]-last)
    const a=(x[i]-.74*last)*4.61
    x[i]=a/sqrt(1+a*a)*min(1,i/(.211*rate))
  }
  return finish(x,.088)
}
export function tackle(j){
  const r=stream(116113+j*431)
  const x=make(1.016)
  const scale=.71+j*.076
  // Compression on each side of the sheave follows load, with short
  // slips in the bearings at slightly irregular intervals.
  const t0=.115+.061*r()
  let phi=0,whine=0,pull=0,bend=0
  for(let i=0;i<x.length;i++){
    const t=i/rate
    const u=min(1,max(0,(t-t0)/(.542+.069*j)))
    const w=sin(Math.PI*u)**1.172
    const v=r()
    bend+=.0081*(v-bend)
    pull+=TAU/rate*(47+23*w+260*bend+13*sin(61*u))
    const load=.211+.789*max(0,cos(pull+.473*sin(t*113)))**4
    phi+=TAU/rate*(926+27*j-34*w+579*bend+31*load)
    whine+=TAU/rate*(1324+115*j-56*w+913*bend+89*load)
    x[i]=w*load*(.073*sin(phi)+.041*sin(whine)+.013*sin(2.78*whine)+.071*v)
  }
  for(let i=0;i<83;i++){
    const u=abs(r())
    const at=t0+.42*u+.079*abs(r())
    const a=.513*sin(u*3.141)*(.83+.636*r())
    band(x,at,.051,r,419+277*r(),1.324,.267*a,.0114)
    band(x,at,.034,r,2353+1007*r(),2.179,.147*a,.0078)
    mode(x,at,516+92*r(),.007,.054*a,.044)
  }
  const at=.361+.216*r()
  for(let k=0;k<5;k++){
    const t=at+.0187*(k*k)+.008*r(),a=(j===2?.288:.574)*exp(-.518*k)
    mode(x,t,371*scale,.027,a*.153,.065)
    mode(x,t,746*scale,.021,a*.091,.009)
    mode(x,t,1017*scale,.026,a*.067,.005)
    mode(x,t,3842*scale,.026,a*.017,.001)
    band(x,t,.116,r,1958,1.62,.552*a,.0067)
    band(x,t+.005,.098,r,127,1.427,2.133*a,.013)
    const bounce=.014+.008*abs(r())
    band(x,t+bounce,.087,r,2213,1.627,.147*a,.006)
  }
  return finish(x,.053,.604)
}
export function bumper(j){
 const r=stream(71317+j*3479)
 const x=make(1.36)
 const size=1+.121*r()
 // Rubber compression, bolts, gunwale, the larger cavity underfoot,
 // then unsecured fittings and the break of the displaced water.
 for(const [f,a,tau] of [[58,.74,.096],[83,.487,.117],[155,.353,.174],[391,.237,.074],[811,.118,.053]]){
    mode(x,abs(r())*.008,f*size,tau,a,.131)
    mode(x,.044+abs(r())*.037,f*1.031*size,tau*.69,a*.484,.047)
 }
 band(x,.011,.419,r,148,1.17,6.83,.079)
 band(x,.001,.171,r,789,1.12,2.47,.039)
 band(x,.003,.143,r,3648,.81,.794,.016)
 for(let i=0;i<19;i++){
   const u=abs(r())
   const t=.026+.494*u**1.28,a=1-u
   const f=1866+1128*r()
   mode(x,t,f,.026,.129*a)
   band(x,t,.084,r,f,.868,.531*a,.009)
 }
 breakAt(x,r,.118,.58,1.32)
 breakAt(x,r,.341,.41,1.43)
 plume(x,r,361,.343,.827,.041,.786)
 band(x,.127,.869,r,315,.767,1.34,.28)
 band(x,.167,.843,r,3117,.921,.266,.21)
 return finish(x,.084,.634)
}
