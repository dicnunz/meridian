export const scene={
 name:"plane",title:"Haven Air",url:"visit=plane",fps:60,width:2304,duration:19.5,
 cuts:[7.05,13.6],preroll:.744, samples:[0,1,2,3.4,4.6,5.9,7,7.08,8,9.9,11.3,13,13.62,15,16.9,18.4,19.48],
 setup(){
  seek(29)
  p.now=5.6
  light(17.29,0,48)
  draw()
  tap('x')
  if(!p.plane)throw Error('Not in the floatplane')
  tap('r');tap('c')
  tick(312)
  if(!p.plane.outside||!p.cruise)throw Error('Not moving')
  return state()
 },
 control(i,t,dt){
  const q=p.plane
  if(i===423)tap('c')
  if(i===816)tap('c')
  hold('w',i>=427&&i<829)
  hold('e',i>=427&&i<655)
  hold('d',i>=442&&i<650)
  if(i>0)move(dt)
  if(i<423){
   q.lastLook=p.now
   p.yaw=p.heading-1.368+1.69*ease(-1.25,7.8,t)
   p.pitch=-.145+.057*ease(.45,4.02,t)-.053*ease(3.91,8,t)
   s.fov=47.4+7.3*ease(.25,5.3,t)
  }else if(i<816){
   p.yaw=p.heading+.035+.312*ease(7.4,10.6,t)-.276*ease(10.8,13.95,t)
   p.pitch=-.098+.077*ease(7.5,9.52,t)-.115*ease(9.8,13.9,t)
   s.fov=71
  }else{
   q.lastLook=p.now
   p.yaw=p.heading+.888+1.855*ease(12.4,20.27,t)
   p.pitch=-.31+.149*ease(13.55,19.48,t)
   s.fov=55-8.4*ease(13.6,19.55,t)
  }
  if(!q||q.port!==0||!Number.isFinite(p.x+p.z+p.y+p.v))throw Error('Bad flight')
  return [q.outside,+q.h.toFixed(3),+q.bank.toFixed(4),q.air,Math.round(q.rpm),+q.spray.toFixed(3)]
 }
}
