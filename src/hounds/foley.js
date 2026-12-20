import { hash, rng, smooth, clamp } from '../land.js'
// Short acoustic events in mono. A cached waveform can be placed and
// pitched again at another dog's actual angle, height and distance.
const {cos,sin,PI,floor,hypot,abs,max,min,exp}=Math
const tau=2*PI
export const rate=24000
function band(f,bw){
 const decay=exp(-PI*bw/rate),b=2*decay*cos(tau*f/rate),a=decay*decay
 let x=0,y=0
 return input=>{
    const out=(1-decay)*input+b*x-a*y
    y=x;x=out
    return out
 }
}
const timed=(t,x,y,z)=>smooth(0,x,t)*(1-smooth(y,z,t))
export function yip(id=0) {
 const r=rng(1471+id*8169)
 const total=.416
 const v=new Float32Array(floor(total*rate))
 const ratio=[.913,1.169,.829][id]
 const low=band(527*ratio,213),throat=band(834*ratio,271)
 const mouth=band(1278*ratio,327),nose=band(2141*ratio,468)
 const rasp=band(3631,1477)
 let phase=0,fuzz=0,peak=0,pressure=0
 for(let i=0;i<v.length;i++){
    const t=i/rate*ratio
    const who=t/.319
    const swell=timed(t,.042,.047,.242)
    const edge=timed(t,.012,.05,.127)
    const voice=timed(t,.024,.09,.311)
    const raw=2*r()-1
    fuzz=.9341*fuzz+.0659*raw
    const shudder=sin(96.7*t+2.891*sin(37.22*t))
    const pitch=154+197*swell+24*edge+37*shudder+66*fuzz
    phase+=pitch*tau/rate
    const click=max(0,cos(phase)+.349*sin(phase*.492+1.19*t))**3-.24
    const growl=.31*sin(.496*phase+1.47*shudder)+.19*sin(.747*phase)
    const wave=(.861+.196*sin(153.41*t))*(growl+click)
    const pulse=voice*wave+(.421*voice+.663*edge)*raw
    const larynx=throat(pulse),formant=mouth(pulse)
    const vocal=low(pulse)*.341+larynx*(.291+.46*swell)+formant*(.361+.742*edge)+nose(pulse)*(.143+.71*edge)
    const wind=rasp(raw)*(.64*edge+.231*voice)
    const chest=(.379*larynx+.111*formant)
    pressure=.176*pressure+.824*(vocal+wind+chest)
    v[i]=Math.tanh(pressure*1.47)*timed(t,.003,.274,.336)
    peak=max(peak,abs(v[i]))
 }
 for(let i=v.length-1;i>=0;i--)v[i]=.88*(v[i]+(i>1357?v[i-1357]*.093:0)+(i>2002?v[i-2002]*.041:0))/max(.01,peak)
 return v
}
export function piece(kind,id=0) {
 if(kind==='bark')return yip(id)
 const r=rng(37411+id*27889+kind.charCodeAt(0))
 const v=new Float32Array(rate)
 let end=0
 function brush(at,f,bw,volume,attack,length,sweep=0,pitch=false) {
    let phase=r()*tau
    const pass=band(f,bw)
    const first=floor(at*rate),n=floor(length*rate)
    for(let i=0;i<n;i++){
      const u=i/n,t=i/rate
      const rise=smooth(0,attack,t)
      const amp=volume*rise*exp(-(pitch?5.1:3.17)*u)*(1-smooth(.67,1,u))
      phase+=tau*(f+sweep*u)/rate
      v[first+i]+=amp*(pitch?sin(phase):pass(2*r()-1)*3.28)
    }
    end=max(end,first+n)
 }
 const note=(t,f,level,d,sweep=0)=>brush(t,f,1,level,.0024,d,sweep,true)
 switch(kind){
 case 'jingle':
   for(let [t,m] of [[0,1],[.054,.691],[.083,.27]]) {
     const detune=1+r()*.037
     for(let f of [2802,3461,4968,6798])note(t,f*detune,.11*m,.083+559/f,-33)
     brush(t,3769,2704,.073*m,.0003,.051)
   }
   break
 case 'step':
   brush(0,314,266,.253,.0041,.109)
   brush(.009,1303,1861,.132,.0018,.073)
   brush(.023,3661,4014,.151,.0014,.061)
   brush(.061,2679,1482,.083,.0012,.036)
   break
 case 'bounce':
   note(0,204,.593,.142,-107)
   note(.003,479,.246,.073,-244)
   brush(.002,867,711,.253,.0007,.067)
   brush(.004,3443,4711,.14,.001,.057)
   break
 case 'crunch':
   for(let i=0;i<13;i++){
     const start=.149*r()**2
     brush(start,1371+3911*r(),630+1211*r(),.278-.96*start,.0006,.031+r()*.044)
   }
   brush(.013,604,417,.172,.003,.146)
   break
 case 'tap':case 'catch':
   for(let t of [0,.034]){
     brush(t,427,461,.113,.002,.106)
     brush(t,2138,1922,.147,.002,.051)
     note(t,246,.171,.047,-123)
   }
   break
 case 'rub':
   for(let i=0;i<5;i++){
      const start=i*.127
      brush(start,751+1143*r(),1351,.19,.061,.23)
      brush(start+.032,3134+1171*r(),2921,.184,.051,.213)
   }
   break
 case 'pant':{
   const c=1+r()*.176
   brush(0,843*c,314,.136,.042,.219)
   brush(.007,1822*c,916,.101,.061,.191)
   brush(.171,1391*c,337,.085,.058,.161)
   brush(.158,2541*c,613,.109,.053,.183)
   break
 }
 case 'praise':
   note(0,880,.16,.481)
   note(.054,1320,.112,.452)
   note(.127,1977,.109,.517)
   break
 case 'snap':
   for(let t of [0,.088]){
      note(t,229,.224,.046,-27)
      brush(t,2231,1766,.366,.001,.048)
   }
   break
 default:
   brush(0,576,777,.379,.082,.231)
   brush(.043,1929,1593,.14,.097,.242)
 }
 return v.slice(0,end)
}
export function playfield(ctx,bus){
 const buffers=new Map()
 const volume={bark:.306,step:.202,pant:.233,flit:.219,toss:.23,bounce:.267,catch:.299,rub:.289,crunch:.241,snap:.229,praise:.191,tap:.276,jingle:.196}
 function play(k,id,strength,seed,x,y,z,ear,yaw){
    const dx=x-ear.x,dz=z-ear.z,d=hypot(dx,dz,y-ear.y)
    if(d>18)return
    const key=k+id
    if(!buffers.has(key)){
       const v=piece(k,id)
       const b=ctx.createBuffer(1,v.length,rate)
       b.copyToChannel(v,0)
       buffers.set(key,b)
    }
    const source=ctx.createBufferSource()
    const g=ctx.createGain(),pan=ctx.createStereoPanner()
    pan.pan.value=.955*(dx*cos(yaw)+dz*sin(yaw))/(d+.47)
    g.gain.value=volume[k]*strength*(1-smooth(9,18,d))/(1+.141*d)
    source.buffer=buffers.get(key)
    source.playbackRate.value=.933+seed*.136
    source.connect(g).connect(pan).connect(bus)
    source.onended=()=>{
       source.disconnect()
       pan.disconnect()
       g.disconnect()
    }
    source.start()
 }
 let last=0,lastDog=null,beat,breath=0,jangle=0
 return function update(p,t,ear) {
    const events=p.pastime?.fetch?.events
    if(events){
       for(let {what,id,t:time,x,y,z,strength} of events)play(what,id,strength,hash(floor(time*971),id),x,y,z,ear,p.yaw)
       events.length=0
    }
    const d=p.canine
    if(!d||t-last<.008)return
    const emit=(k,w)=>play(k,d.shape,w,hash(floor(t*53),d.shape),d.x,d.y+.486,d.z,ear,p.yaw)
    const now=floor(d.phase*2)
    if(lastDog===d&&now!==beat&&d.speed>.417&&!events)emit('step',.599)
    if(t>jangle&&d.speed>1.124){
       jangle=t+1.031+2.744*hash(floor(t*34),d.shape)
       emit('jingle',.419)
    }
    if(!d.hold&&t>breath&&(d.gape??.761)>.53&&d.lower<.34){
       breath=t+.42+.184*hash(floor(t*973),d.shape)
       emit('pant',.611)
    }
    lastDog=d;last=t;beat=now
 }
}
