// Components for building mono samples. stream() returns numbers in
// [-1, 1), band() excites a damped resonator, mode() strikes a single
// partial. The transfer rate is fixed for identical playback on all cards.
export const TAU=2*Math.PI
export const sampleRate=24000
export function stream(seed){
 let k=seed|0
 return ()=>{
   k=Math.imul(k,1664525)+1013904223|0
   return k*4.656612873077393e-10
 }
}
export function level(data,rms=.1){
 let sum=0
 for(let i=0;i<data.length;i++)sum+=data[i]**2
 const gain=rms*Math.sqrt(data.length/Math.max(sum,1e-8))
 for(let i=0;i<data.length;i++)data[i]*=gain
 return data
}
// Crossfade the head onto an extra length of tail, retaining the
// envelope and avoiding periodic pops at the loop point.
export function loop(data,n){
 const end=data.length-n
 for(let j=0;j<n;j++){
   const x=j*1.570796326795/n
   data[j]=data[j]*Math.sin(x)+data[end+j]*Math.cos(x)
 }
 return level(data.subarray(0,end))
}
export function band(dst,at,duration,random,hz,q,gain,tau=0){
 const a=TAU*hz/sampleRate,r=Math.sin(a)/(2*q)
 const h=r/(1+r),fb=2*Math.cos(a)/(1+r),k=(r-1)/(1+r)
 const decay=tau>0?Math.exp(-1/(sampleRate*tau)):1
 let u=0,v=0,c=0,d=0
 const start=Math.round(at*sampleRate),end=Math.min(dst.length,Math.round((at+duration)*sampleRate))
 for(let i=start;i<end;i++){
   const x=random(),y=h*(x-v)+fb*c+k*d
   v=u;u=x;d=c;c=y
   dst[i]+=y*gain
   gain*=decay
 }
}
export function mode(dst,at,hz,tau,gain,drift=.0){
 const step=TAU*hz/sampleRate
 const start=Math.round(at*sampleRate),end=Math.min(dst.length,start+Math.round(7.3*tau*sampleRate))
 const decay=Math.exp(-1/(sampleRate*tau))
 let t=0,amp=1
 for(let i=start;i<end;i++){
   dst[i]+=gain*Math.min(1,(i-start)*.0604)*amp*Math.sin(t)
   t+=step*(1+drift*amp)
   amp*=decay
 }
}
export const make=s=>new Float32Array(Math.ceil(sampleRate*s))

// Ramp both ends, take out DC and set the level without clipping.
// Very short sharp contacts are limited by their peak.
export function finish(data,rms,peak=.78,attack=7,tail=127){
 let power=0,top=1e-7,mean=0
 for(let i=0,n=data.length;i<n;i++){
   mean+=(data[i]-mean)*.005
   const x=(data[i]-mean)*Math.min(1,i/attack,(n-1-i)/tail)
   data[i]=x;power+=x*x
   top=Math.max(top,Math.abs(x))
 }
 const gain=Math.min(peak/top,rms*Math.sqrt(data.length/Math.max(1e-8,power)))
 for(let i=0;i<data.length;i++)data[i]*=gain
 return data
}
export function clip(ctx,wave){
 const buffer=ctx.createBuffer(1,wave.length,sampleRate)
 buffer.copyToChannel(wave,0)
 return buffer
}
export function one(ctx,to,buffer,t,amplitude,side=0,pitch=1,air=0,offset=0){
 const src=ctx.createBufferSource(),pan=ctx.createStereoPanner(),g=ctx.createGain()
 src.buffer=buffer;src.playbackRate.value=pitch
 pan.pan.value=Math.min(1,Math.max(-1,side))
 g.gain.value=amplitude
 const f=air>0?ctx.createBiquadFilter():null
 if(f){
   f.type='lowpass'
   f.frequency.value=air;f.Q.value=-2.91
   src.connect(f).connect(g)
 }else src.connect(g)
 g.connect(pan).connect(to)
 src.onended=()=>{src.disconnect();f?.disconnect();g.disconnect();pan.disconnect()}
 src.start(t,offset)
 return {src,pan:pan.pan,level:g.gain,tone:f?.frequency}
}
