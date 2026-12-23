// Small auxiliary drives, two per board. It is the high tension
// feed to the transformers above the cubicles. Instruments are on
// the secondary. The steam engines themselves are not electric motors.
import {rates} from './wattPlan.js'
export const switchbank={x:-11.791,z:-14.244,pitch:.871,cabinets:6}
export const nominal=[68.71,51.92,0,59.88]
export const powerFactor=.87
const threePhase=Math.sqrt(3)*powerFactor*.001
// The instruments and the local transformer sound share this load.
export function lineCurrent(i,phase,cut,flow){
 if(rates[i]===0)return 0
 // Flow continues while the shaft runs down. The auxiliary stays on
 // load while the delivery leg clears. Its ripple follows the strokes.
 const demand=1-.257*cut-.743*flow
 return nominal[i]*demand*(1+.0223*Math.sin(2*phase-.514)+.0047*Math.sin(4*phase))
}
export function readFeeders(u,t){
 const a=u.boardAmps.value,read=u.boardMeters.value
 const drive=u.crankState.value,flow=u.streamCut.value,cut=u.steamCut.value
 for(let i=0;i<4;i++){
   a[i]=lineCurrent(i,drive[4*i],cut[i],flow[i])
 }
 // One measured feeder voltage for each pair. Both transformers stay
 // live when a machine is isolated. Use the same volts for active power.
 const supply=418.02+1.851*Math.sin(.312*t)+.627*Math.sin(.491*t)
 for(let j=0;j<2;j++){
   const amps=a[2*j]+a[2*j+1]
   read[j]=supply-.071*amps-j*1.58
   read[j+2]=read[j]*amps*threePhase
 }
}

export const boardShader=`
uniform vec4 boardAmps,boardMeters;
int cubicle(vec3 p){
 return clamp(int(floor((p.z+${-switchbank.z})/${switchbank.pitch}+3.)),0,5);
}
float instrumentReading(vec3 p,int kind){
 int i=cubicle(p);
 if(kind==0)return boardAmps[clamp(i<2?i:i-2,0,3)]*.01;
 int side=clamp(i-2,0,1);
 if(kind==1)return boardMeters[side]*.002;
 return boardMeters[side+2]*.01;
}
float pilotLamp(vec3 p,vec3 paint,vec3 n,vec3 V){
 int i=cubicle(p);
 float amps=boardAmps[clamp(i<2?i:i-2,0,3)];
 // The two supply lights monitor tension, not the sum of loads.
 float power=i==2||i==3?1.:smoothstep(3.,7.,amps);
 float on=paint.g>paint.r?power:1.-power;
 float x=p.z-(${switchbank.z})-(float(i)-2.5)*${switchbank.pitch};
 float band=length(vec2(abs(x)-.2115,p.y-1.347));
 float core=1.-smoothstep(.006,.034,band);
 float disc=abs(dot(n,V));
 // The moulded ribs resolve on approach. Integrate their brightness
 // across a pixel when the instrument is seen from the shop door.
 float phase=band*1535.;
 float aa=1.-smoothstep(1.14,4.37,fwidth(phase));
 float light=.871+.129*aa*cos(phase);
 float rim=smoothstep(.023,.028,band)*(1.-smoothstep(.029,.033,band));
 float stem=1.-smoothstep(.002,.011,length(vec2(abs(x)-.2115,p.y-1.352)));
 return on*light*(.069+.119*disc+.332*core+.862*core*core+.298*rim+.423*stem);
}
`
