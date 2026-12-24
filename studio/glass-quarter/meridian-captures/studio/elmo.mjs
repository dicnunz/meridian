const start=246,when=18.397
export const scene={
 name:'elmo',title:'Saint Elmo',url:'visit=skiff',fps:60,width:3840,out:[3840,2160],duration:16,preroll:.71,cuts:[],
 samples:[0,.5,1.11,1.81,2.42,2.99,3.56,4.41,5.18,6.25,7.16,8.11,9.09,10.01,10.71,11.29,11.92,12.43,12.66,12.94,13.51,14.08,14.96,15.92],
 setup(){
    keys.clear()
    if(p.pastime||p.derby)tap('x')
    p.wakeClock=0;p.now=374.731;c.landAtActivity({code:'S5',key:'skiff',hour:when})
    light(when,0,70)
    draw();tap('k')
    if(!p.boat)throw Error('No skiff')
    hold('w');hold('ShiftLeft');tick(start)
    return [state(),p.heading]
 },
 control(i,t,dt){
   const a=i+start-1
   hold('a',a>=354&&a<401)
   if(i)move(dt)
   const x=p.x+20056,z=p.z-28922
   if(!p.boat||p.v<20.4||(i===760&&(Math.abs(x+82.5)>.3||Math.abs(z+400)>1)))throw Error('Channel blocked '+[x,z,p.v])
   p.yaw=p.heading+.164*(1-ease(.1,1.92,t))-.153*Math.sin(Math.PI*ease(.33,2.31,t))+.382*Math.sin(Math.PI*ease(3.118,7.92,t))-.104*Math.sin(Math.PI*ease(13.52,17.66,t))
   p.pitch=-.176+.298*ease(-.16,1.75,t)-.197*ease(1.955,3.13,t)+.283*Math.sin(Math.PI*ease(3.37,7.765,t))-.068*ease(6.89,8.543,t)+.258*ease(8.88,12.184,t)-.286*ease(12.2,13.467,t)+.29*ease(13.49,16.32,t)
   s.fov=70.13+3.384*ease(.074,4.994,t)-6.932*ease(5.454,9.89,t)+8.24*ease(9.923,12.72,t)-10*ease(13.241,16.29,t)
   return [+(x.toFixed(3)),+(z.toFixed(3)),+(p.v*3.6).toFixed(1),+p.heading.toFixed(4)]
 }
}
