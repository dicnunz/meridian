const {cos,sin,PI,hypot,round}=Math
export const scene={
 name:'tram',title:'The Lakeside Line',duration:17.8,url:'visit=tram',width:2112,fps:60,cuts:[3.6,13.3],preroll:.816,
 samples:[0,.74,1.7,2.4,3.52,3.6,4.25,5.25,6.81,7.8,8.65,9.11,10.73,11.8,13.19,13.3,13.7,14.1,14.6,15.1,15.6,16.1,16.5,16.94,17.3,17.78],
 setup(){
   keys.clear()
   if(p.pastime||p.derby)tap('x')
   p.now=18.51;c.landAtActivity({key:'tram',code:'D1',hour:18.531})
   light(18.531,3,67)
   draw();tap('x')
   if(!p.streetcar){tick(9);draw();tap('x')}
   if(!p.streetcar)throw Error('No streetcar')
   tick(95)
   const q=p.streetcar
   tick(round((q.event.departure+3.17)*60))
   if(q.event.here.index!==0||q.view)throw Error('Wrong departure')
   return [state(),detail(q),detail(q.event)]
 },
 control(i,t,dt){
  const q=p.streetcar
  if(!q)throw Error('Lost tram')
  if(i===216||i===798)tap('c')
  if(i===315)s.weather=5
  hold('w',i>12&&i<=167)
  if(i)move(dt)
  const h=q.pose.heading
  if(i<216){
   const a=ease(-.12,2.6,t)
   p.yaw=h+.428-.605*a+.274*ease(2.48,3.88,t)
   p.pitch=-.188+.229*ease(.48,2.67,t)-.138*ease(2.34,3.8,t)
   s.fov=68+3*ramp(.3,3,t)
  }else if(i<798){
   p.yaw=h-.121+.132*ramp(3.72,7.1,t)+.061*ease(7.73,9.2,t)-.179*ease(9.55,13.86,t)
   p.pitch=-.676+.624*ramp(3.87,8.04,t)+.082*ease(7.72,9.01,t)-.246*ease(9.22,12.84,t)
   s.fov=69.75+3*ramp(4.5,7.8,t)
  }else{
   s.fov=51.6
   p.yaw=h+2.598+.465*ease(13.06,18.14,t)
   p.pitch=-.202+.127*ease(13.32,17.5,t)
  }
  return [q.view,q.id,round(q.event.s*10)/10,round(q.event.velocity*10)/10,+q.z.toFixed(1)]
 },
 post(i,t){
   const eye=c.U.eye.value
   if(i>=798){
     const r=hypot(eye.x-p.x,eye.y-p.y,eye.z-p.z)
     if(r<10)console.log('REC: obstruction',i,round(r*10)/10)
   }
   if(i===519)console.log('REC: bolt',c.U.voltage.value, c.U.stormPulse.value.w)
 }
}
