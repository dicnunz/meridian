const offset=118
function rudder(i){
 hold('w');hold('ShiftLeft');hold('d',(i>=211&&i<367)||(i>=657&&i<894))
}
export const scene={
 name:'skiff',title:'The Lantern Run',url:'visit=skiff',fps:60,width:2240,duration:18.45,cuts:[4.916666667,10.2],preroll:.72,
 samples:[0,.75,1.46,2.02,2.84,3.42,4.16,4.86,4.933,5.39,6.19,7.45,8.51,9.24,10.16,10.2,10.63,11.4,12.25,13.11,13.85,14.55,15.02,15.37,15.92,16.65,17.5,18.42],
 setup(){
   keys.clear()
   if(p.pastime||p.derby)tap('x')
   p.now=31.98;c.landAtActivity({code:'S5',key:'skiff',hour:16.39})
   light(16.47,0,68);draw();tap('k')
   if(!p.boat)throw Error('No skiff')
   rudder(0);tick(offset)
   return [state(),p.heading]
 },
 control(i,t,dt){
   if(i===295||i===612)tap('c')
   const step=i+offset-1
   rudder(step)
   if(i)move(dt)
   if(!(p.boat&&p.v>8.3))throw Error('Shallow water '+JSON.stringify([state(),i]))
   if(i<295) {
     p.pitch=-.234+.343*ease(.067,3.104,t)-.185*ease(3.441,5.01,t)
     p.yaw=p.heading+.023+.217*ease(-.3,1.608,t)-.247*ease(2.18,4.976,t)
     s.fov=69+5*ease(.43,3.1,t)
   }else if(i<612) {
     p.yaw=p.heading-1.249+1.661*ease(4.14,10.62,t)
     p.pitch=-.154-.284*ease(5.02,9.23,t)
     s.fov=48+8*ramp(5.494,10.63,t)
   }else{
     p.yaw=p.heading+.119-.122*ease(10.71,13.51,t)-.135*ease(15.66,18.66,t)
     p.pitch=-.139+.246*ease(12.45,15.097,t)-.234*ease(15.17,16.674,t)+.124*ease(17.18,18.96,t)
     s.fov=70.5+3.2*ease(13.081,15.2,t)-7*ease(15.46,18.92,t)
   }
   if(i===883&&(Math.abs((p.x+20056)-119)>.67||Math.abs(p.z-28903.1)>1.5))throw Error('Missed channel')
   return [Math.round(p.v*3.6),+(p.x+20056).toFixed(1),+(p.z-28922).toFixed(1),+p.heading.toFixed(3),p.boat.view]
 }
}
