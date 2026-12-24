const hour=18.604
export const scene={
 name:'fair',title:'Peach Oaks at Dusk',url:'visit=horse',width:2176,fps:60,duration:18.75,
 cuts:[3.65,6.45,8.95,11.95,14.66666667,15.95],preroll:.896,
 samples:[0,.62,1.46,2.3,3.12,3.6,3.65,4.4,5.02,5.66,6.4,6.45,7.32,8.05,8.85,8.95,9.61,10.35,11.17,11.89,11.95,12.66,13.57,14.5,14.68,15.51,16.15,16.25,17.31,18.62],
 setup(){
   keys.clear(); if(p.pastime||p.derby)tap('x')
   p.now=43.61;p.fairOffset=null
   c.landAtActivity({code:'F3',key:'horse',hour});light(hour,0,64);draw();tap('x');tap('h')
   const q=p.pastime?.fair
   if(q?.ride!==1)throw Error('Carousel unavailable')
   return [state(),detail(q)]
 },
 control(i,t,dt){
   if(i===219)tap('2')
   if(i===387)tap('5')
   if(i===537){
     tap('x');p.now=205
     c.landAtActivity({code:'F2',key:'wheel',hour}); light(hour,0,65)
     draw();tap('x');tap('h');tap('e');tap('r');tap('r');tap('3')
     tick(102)
   }
   if(i===717)tap('1')
   if(i===880)tap('2')
   if(i===957)tap('4')
   if(i)move(dt)
   const q=p.pastime.fair
   if(i<219){
    q.pan=-.626+.768*ease(-.42,3.27,t);q.rise=-.048+.142*ease(.57,3.41,t)
   }else if(i>=537&&i<717){
    q.pan=-.039+.084*ease(8.89,11.85,t)
    q.rise=-.033
   }else if(i>=717&&i<880){
    q.pan=.258-.479*ease(11.6,14.8,t); q.rise=-.096
   }else if(i>=880&&i<957){
    q.rise=.03
   }else if(i>=957){
    q.rise=-.128-.018*ease(15.95,18.8,t);q.scale=.947
   }
   return [q.ride,q.slot,q.view,+q.progress.toFixed(3),q.factor,+q.clock.toFixed(2)]
 }
}
scene.samples=[0,2.3,6.41,8.77,9.17,11.83,12.53,14.5,15.4,15.95,16.85,17.7,18.7]
