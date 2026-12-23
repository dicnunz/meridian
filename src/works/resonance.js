// The pump recordings are synthesized in memory. Use a separately
// seeded stream per part so each bearing has the same sound on return.
// Motion, stroke events and the positional renderer live in acoustics.js.
import {TAU,sampleRate,stream,level,loop,band,mode,make} from '../valley/audio/samples.js'
export {sampleRate}

export function jetSample(){
 const r=stream(14360541)
 const x=make(7.085)
 // Aerated water excites a broad hollow resonance under the walkway.
 band(x,0,7.1,r,186,.67,2.46)
 band(x,0,7.1,r,884,.615,.879)
 band(x,0,7.1,r,3131,.914,.461)
 band(x,0,7.1,r,6437,.985,.148)
 for(let j=0;j<2430;j++){
   const t=(1+r())*3.536
   const u=.5+.5*r(),d=.004+.027*u*u
   const pitch=312+4587*(1-u)**2
   const power=.08+.26*u+.12*r()
   mode(x,t,pitch,d,power,-.137-.113*u)
   band(x,t,.092,r,pitch*1.61,2.64,power*1.17,d*.461)
 }
 return loop(x,3814)
}

// A short pressure transient, then a shrinking, upward-pitched air
// bubble. Very small drops have almost no second resonance.
export function fallSample(index){
 const burst=stream(9217493+7301*index)
 const clip=make(.183),voice=1365+334*index
 band(clip,0,.057,burst,454,.86,1.633,.00541)
 band(clip,0,.061,burst,3541,1.33,.915,.00472)
 band(clip,.0004,.023,burst,6553,.67,.519,.00417)
 mode(clip,.0013,voice,.00659+index*.00054,.48+.19*burst(),-.31)
 mode(clip,.0017,voice*1.47,.00451,.141,-.16)
 for(let j=0;j<11;j++){
   const f=1.36+.61*burst()
   const start=.03+.074*burst()**2
   mode(clip,start,f*voice,.00232,.049+.04*burst(),-.137)
   band(clip,start,.027,burst,3317+1491*burst(),.71,.097,.00193)
 }
 const attack=1/23
 for(let i=0;i<23;i++)clip[i]*=attack*i
 return level(clip,.0612)
}
export const fallCount=7
// Quiet nucleation at the foot of a kettle and the broad hiss above
// it. Modes have a positive glide as vapour bubbles shrink in cooler
// water. The gain of the loop follows the thermal cycle at the spout.
export function boilingSample(){
 const r=stream(776833),x=make(6.517)
 band(x,0,6.52,r,403,3.7,.483)
 band(x,0,6.52,r,1327,2.44,.737)
 band(x,0,6.52,r,3287,1.637,.883)
 band(x,0,6.52,r,6392,1.071,.687)
 for(let i=0;i<1747;i++){
   const s=(r()+1)*.5,t=(r()+1)*3.259,f=681+3316*s*s
   const gain=(.119+.276*(1-s))*(.718+.564*r())
   mode(x,t,f,.0057+.0043*s,gain,-.27-.214*s)
   mode(x,t+.0028,f*1.86,.0027,gain*.326,-.183)
   band(x,t,.049,r,f*1.157,1.713,gain,.00948)
 }
 return loop(x,4947)
}
export function ventSample(){
 const r=stream(791307)
 const x=make(6.375)
 // Broad hiss at the throat with a little energy trapped in the bonnet.
 band(x,0,6.38,r,356,3.5,.363)
 band(x,0,6.38,r,1141,1.8,.691)
 band(x,0,6.38,r,2042,2.3,1.176)
 band(x,0,6.38,r,3713,1.34,1.292)
 band(x,0,6.38,r,6614,1.56,.626)
 band(x,0,6.38,r,8347,1.94,.274)
 let flutter=0,breath=0
 for(let i=0;i<x.length;i++){
    flutter+=.014*(r()-flutter)
    breath+=.001*(flutter-breath)
    x[i]*=Math.max(.57,1+1.86*flutter+6.43*breath)
 }
 return loop(x,5904)
}
// Broadband air rush with a pair of short iron duct resonances. The
// pressure envelope at the passing blades is applied by the listener.
export function draughtSample(){
 const r=stream(8436044),x=make(5.743)
 band(x,0,5.75,r,78,3.12,2.813)
 band(x,0,5.75,r,137,6.88,2.984)
 band(x,0,5.75,r,275,4.784,1.224)
 band(x,0,5.75,r,421,1.03,1.187)
 band(x,0,5.75,r,1302,.712,.227)
 band(x,0,5.75,r,3241,1.52,.124)
 let drift=0
 for(let i=0;i<x.length;i++){
   drift+=.00059*(r()-drift)
   const t=TAU*i/sampleRate
   x[i]+=.034*Math.sin(59.81*t+.067*Math.sin(.92*t)+drift)
    +.017*Math.sin(179.428*t+.127*Math.sin(.71*t)+2*drift)
 }
 return loop(x,6743)
}
// Fractional-horsepower shaded-pole motor. The short guard rings a
// little above 800 Hz. The deeper resonances belong to the upper bay.
export function ventilatorSample(){
 const random=stream(220374),x=make(4.287)
 band(x,0,4.29,random,151,2.4,.68)
 band(x,0,4.29,random,218,.70,.54)
 band(x,0,4.29,random,607,2.29,.44)
 band(x,0,4.29,random,838,9.1,.49)
 band(x,0,4.29,random,2402,.674,.153)
 band(x,0,4.29,random,4743,1.827,.067)
 let wobble=0
 for(let k=0;k<x.length;k++){
   const t=k/sampleRate
   wobble+=.0028*(random()-wobble)
   const phase=TAU*60.017*t+wobble*.029
   x[k]+=.051*Math.sin(2*phase)+.023*Math.sin(4*phase)
          +.018*Math.sin(2.624*phase+.67*Math.sin(TAU*2.325*t))
 }
 return loop(x,4561)
}

export function bearingSample(){
 const r=stream(9571341)
 const x=make(5.344)
 // A flywheel, two skirt guides and slow spur teeth on a common shaft.
 band(x,0,5.35,r,69,3.71,4.79)
 band(x,0,5.35,r,146,4.31,2.83)
 band(x,0,5.35,r,342,2.58,1.48)
 band(x,0,5.35,r,731,4.51,.629)
 band(x,0,5.35,r,1573,2.632,.092)
 for(let i=0;i<x.length;i++){
   const t=i/sampleRate
   const wobble=.265*Math.sin(TAU*1.2*t)+.119*Math.sin(TAU*.56*t)
   x[i]+=.086*Math.sin(TAU*46.32*t+wobble)+.059*Math.sin(TAU*92.64*t+wobble*2.1)
 }
 return loop(x,7125)
}
export function strokeSample(which){
 const r=stream(41351+which*7371),x=make(.792)
 const shift=1+r()*.048
 // Valve seat, frame, sleeve slosh and the faint return of the latch.
 for(const [hz,decay,g] of [
   [54,.113,.551],[81,.071,.514],[125,.142,.214],[260,.106,.312],
   [419,.088,.167],[741,.079,.141],[1078,.194,.134],[2613,.087,.074]
 ]){
   mode(x,.003,hz*shift,decay,g,.017)
   mode(x,.028+.006*r(),hz*shift*1.001,decay*.681,g*.31,.006)
 }
 band(x,.002,.08,r,1412,1.68,2.8,.014)
 band(x,.003,.136,r,174,.818,4.91,.036)
 band(x,.053,.238,r,372,1.2,1.31,.102)
 band(x,.115,.174,r,1417,3.96,.116,.102)
 // Exhaust at the end of a stroke. The non-return valve closes
 // against the retained head after the initial piston knock.
 const latch=.152+which*.034+r()*.022
 band(x,latch,.38,r,2176+113*which,.68,.284,.089)
 band(x,latch+.034,.46,r,794,.943,.236,.118)
 mode(x,latch,.52*1261*shift,.078,.216,.008)
 mode(x,latch,1360*shift,.101,.174,.003)
 mode(x,latch,1946*shift,.08,.094,.003)
 band(x,latch,.064,r,1504,2.16,.97,.007)
 band(x,latch+.012,.048,r,2906,.94,.478,.011)
 for(let i=0;i<44;i++)x[i]*=i/44
 for(let i=0;i<802;i++)x[x.length-1-i]*=i/802
 return level(x,.114)
}
// Stereo response with early image sources on the tiled floor,
// brickwork, opposing trusses and end walls. The diffuse tail darkens
// progressively as high frequencies are absorbed by steel and curtains.
export function roomResponse(rate,channel){
 const x=new Float32Array(Math.ceil(rate*2.33)),r=stream(15471+channel*8681)
 for(const [metres,value,offset] of [
   [3.48,.201,.14],[8.94,-.181,-.98],[13.13,.126,.74],[17.381,.119,-.52],
   [20.94,.182,-2.11],[23.871,.146,1.789],[27.174,-.125,.178],[33.41,.089,-1.54],
   [37.64,.119,1.51],[50.04,.081,-2.95],[63.14,-.081,2.27],[74.58,.064,-1.468]
 ]){
  const at=(metres+(channel?offset:-offset))*rate/343
  const i=Math.floor(at)
  x[i]+=value*(1-at+i);x[i+1]+=value*(at-i)
 }
 let u=0,v=0,lo=0,air=0
 const step=1/rate
 const a=1-Math.exp(-TAU*4770/rate),b=1-Math.exp(-TAU*1449/rate)
 const c=1-Math.exp(-TAU*317/rate),d=1-Math.exp(-TAU*39/rate)
 const g=1.29
 let early=1,mid=1,late=1
 const eh=Math.exp(-step*7.8),em=Math.exp(-step*4.23),eb=Math.exp(-step*3.28)
 for(let i=0;i<x.length;i++){
   const t=i*step
   const z=r()
   u+=a*(z-u);v+=b*(u-v);lo+=c*(v-lo);air+=d*(lo-air)
   const gain=g*Math.min(1,Math.max(0,(t-.019)*16.348))
   x[i]+=((u-v)*.019*early+(v-lo)*.028*mid+(lo-air)*.038*late)*gain
   early*=eh;mid*=em;late*=eb
 }
 return level(x,.606/Math.sqrt(x.length))
}

export function snapshots(rate){
 return [jetSample(),bearingSample(),strokeSample(0),strokeSample(1),strokeSample(2),strokeSample(3),roomResponse(rate,0),roomResponse(rate,1),ventSample(),draughtSample(),...Array.from({length:fallCount},(_,i)=>fallSample(i)),ventilatorSample(),boilingSample()]
}

// A take-up knock, the sound of a spindle drawing through its packing
// and a second impulse when the gland is seated. No file or loop.
// The speed of the rasp follows the derivative of the wheel position.
export function glandSample(closing,seconds,sweep=-Math.PI*2.449){
 const freq=closing?311.7:288.3
 const data=new Float32Array(Math.round((seconds+.387)*sampleRate))
 const noise=stream(closing?7461:7449)
 let grain=0,low=0,phase=0
 const knock=(a,k)=>a<0?0:(1-Math.exp(-a*3807))*(
   .102*Math.exp(-a*32)*Math.sin(k*TAU*a)+
   .066*Math.exp(-a*17)*Math.sin((1.779*k+14)*TAU*a+.016)+
   .037*Math.exp(-a*41)*Math.sin((3.721*k-18)*TAU*a+.721)+
   .021*Math.exp(-a*87)*Math.sin(6.391*k*TAU*a+1.4))
 for(let i=0;i<data.length;i++){
    const t=i/sampleRate,u=Math.min(1,t/seconds)
    const speed=4*u*(1-u)
    const x=(u*u*(3-2*u))*(closing?1:-1)
    const edge=noise()
    grain+=.51*(edge-grain)
    low+=.077*(grain-low)
    phase+=TAU/sampleRate*(176+124*speed+17*Math.sin(43*x)+8*low)
    const grainRate=.036+.014*Math.sin(8.77*x)+.014*Math.cos(43.7*x)
    const scrape=(grain-low)*grainRate+.007*Math.sin(phase)*Math.sin(8.51*x)+
                      .003*Math.sin(3.371*phase+.78*Math.sin(phase))
    const slop=knock(t-.008,freq)+.347*knock(t-.066,freq*1.43)
    const seat=knock(t-seconds+.029,freq*.814)+.631*knock(t-seconds-.008,freq*1.13)
    data[i]=slop*(closing?.622:1)+seat*(closing?1:.516)+speed*scrape
 }
 // Leather catches on the handle. The small nut in the spinner
 // takes the side load first, then the grip closes over it.
 const cloth=stream(closing?7631:98224)
 const onset=closing?.0148:.0186
 band(data,0,.211,cloth,474,1.56,.106,.074)
 band(data,0,.116,cloth,1663,.717,.087,.053)
 band(data,onset,.11,cloth,3061,2.069,.109,.0161)
 for(let i=0;i<21;i++){
   const u=cloth()*.5+.5
   const at=.018+u*.183
   band(data,at,.042,cloth,2617+1041*cloth(),3.7,.043,.007)
 }
 const free=closing?.63:1
 // Through the body of the casting and down the copper line. Packed
 // washers close in a short succession of unevenly spaced contacts.
 for (const [t,g,side] of [[onset+.011,free*.8,-1],[seconds-.028,closing?1:.65,1]]){
   mode(data,t,88.14,.068,.139*g,.161)
   mode(data,t+.008,147.9,.115,.084*g,.037)
   mode(data,t+.033,383.3,.073,.039*g,.075)
   mode(data,t+.056,69.47,.088,.062*g,.067)
   band(data,t,.164,cloth,233,1.75,1.082*g,.026)
   band(data,t+.005,.197,cloth,3459,.93,.243*g,.017)
   band(data,t+.056,.169,cloth,547,1.76,.474*g,.048)
   for(let i=0;i<17;i++){
     const u=cloth()*.5+.5,f=2441+1584*cloth()
     const at=t+.0011+.129*u*u
     const w=(1-u)*(.64+.31*cloth())*g
     mode(data,at,f,.004+.029*u,.041*w,.005*side)
     band(data,at,.04,cloth,f*1.97,2.74,.194*w,.0036)
   }
 }
 for(const [hz,a,tau] of [[217,.136,.043],[832,.059,.043],[1372,.031,.067],[2897,.029,.057],[3760,.018,.047],[5036,.011,.052]]){
   mode(data,onset+.017,hz,tau,.9*a*free,.002)
   mode(data,seconds-.027,hz*.967,tau,a*(closing?1:.618),.001)
   mode(data,seconds+.009,hz*1.009,tau*.734,a*.394,-.003)
 }
 // The packing drags at certain spindle angles. Consecutive
 // stick-slip pulses bunch up at speed and ease off at the limits.
 let theta=0,bend=0,creak=0,catching=0,sector=-5,peak=0,rasp=0
 const origin=closing?0:sweep
 for(let i=0;i<data.length;i++){
    const u=Math.min(1,i/(seconds*sampleRate))
    const speed=4*u*(1-u)
    const angle=origin+u*u*(3-2*u)*(closing?sweep:-sweep)
    const k=Math.floor(Math.abs(angle-origin)*8.912)
    if(k!==sector){sector=k;catching=.57+.41*cloth()}
    const vibration=cloth()
    bend+=.0047*(vibration-bend)
    catching*=.9943
    const pressure= Math.max(0,Math.cos(angle*2.47-.857)+.24*Math.sin(angle*5.19))**3
    const tension=(.618+.382*pressure)*(.104+1.5*catching)*speed
    const f=(closing?1157:1071)+24*speed+34*Math.sin(angle*2.13)+26*catching+516*bend
    theta+=TAU*f/sampleRate
    creak+=TAU*(f*.781+27*Math.cos(4.911*angle))/sampleRate
    const chirp=Math.sin(theta+.215*Math.sin(2.43*creak))+.44*Math.sin(theta*1.994)+.316*Math.sin(creak)
    const hiss=(vibration-rasp)
    rasp+=.303*hiss
    const tone=tension*(.017*chirp+.098*rasp)+(.029+.137*pressure)*speed*
       (.069*chirp+.094*hiss)
    const x=1.23*data[i]+tone
    data[i]=x;peak=Math.max(peak,Math.abs(x))
 }
 const gain=Math.min(1.516,.425/peak)
 for(let i=0;i<data.length;i++)data[i]*=gain*Math.min(1,i/13,(data.length-1-i)/181)
 return data
}
