const {min,max,sin,cos,atan2,hypot,round,PI}=Math
const start=200.42

export const scene={
 name:'orbit',title:'Escape Velocity',url:'site=32',fps:60,width:2304,duration:23.5,
 preroll:.192,cuts:[4.5,9.5,15.5],samples:[0,1.7,2.9,3.6,4.45,4.5,5.4,6.4,7.2,7.9,8.6,9.43,9.5,10.3,11.6,12.58,13.52,14.4,15.45,15.5,16,16.6,17.21,18.3,19.2,20,21,22,23,23.98],
 setup(){
  keys.clear(); if(p.pastime)tap('x')
  seek(32);light(15.186,0,67);p.now=start;p.flySpeed=85;p.zoom=1
  draw();tap('x')
  if(!p.pod?.gate)throw Error('No launch')
  return [state(),detail(p.pod.gate)]
 },
 control(i,t,dt){
   if(i===270)tick(217)
   if(i===570)tick(603)
   const q=p.pod
   if(i===930){tap('r');tap('c')}
   if(i>=930){
    s.fov=76-22*ramp(15.6,22.61,t)
    hold('s',true);hold('d',t<=17.917);hold('e',t<=17.04)
    hold('ShiftLeft',true)
    p.flySpeed=96-53*ramp(18.56,22.86,t)
    p.yaw=atan2(-q.x,q.z)+.056-.024*ramp(16.3,20.5,t)
    p.pitch=atan2(-q.y,hypot(q.x,q.z))+.018+.082*ramp(16.5,21.41,t)
   }else{
    s.fov=66+10*ramp(2.94,9.25,t)-8*ramp(11.7,15.5,t)
   }
   if(i)move(dt)
   return [q.gate?.stage||'exterior',round(q.x*10)/10,round(q.y*10)/10,round(q.z*10)/10,round(p.v),q.cabin]
 }
}
