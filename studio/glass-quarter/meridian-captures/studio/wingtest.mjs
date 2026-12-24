const {PI,sin,cos,round}=Math
let start
export const scene={
 name:'wings',title:'A Wingbeat',url:'visit=butterfly',width:2304,fps:60,duration:11.75,cuts:[],preroll:.528,
 samples:[0,.6,1.3,2.2,3,3.57,4.06,4.53,5,5.51,6.06,6.32,6.61,6.81,7.2,7.55,7.86,8.2,8.5,8.88,9.35,10.15,10.65,11.68],
 setup(){
   keys.clear();if(p.pastime||p.derby)tap('x')
   c.landAtActivity({code:'D18',key:'butterfly',hour:15.44})
   light(15.44,0,64); draw();tap('x')
   const a=p.pastime?.naturalist
   if(!a||a.k!==0)throw Error('Lens unavailable')
   const f=a.perch.phase
   start=(13.49*3.24-f)/(.973+.067*sin(f))
   Object.assign(a.goal,{az:1.42,el:1.297,zoom:3.234})
   tap('h')
   p.now=start-1;tick(60)
   return [state(),a.k,detail(a.current)]
 },
 control(i,t,dt){
   const a=p.pastime.naturalist
   a.goal.az=1.486-1.539*ease(-.645,5.17,t)-.741*ease(4.55,11.988,t)
   a.goal.el=1.33-1.197*ramp(-.735,3.946,t)+1.111*ramp(4.19,7.765,t)-.422*ramp(8.28,12.154,t)
   a.goal.zoom=3.236-.568*ramp(.113,3.544,t)-.6*ramp(3.95,5.81,t)+.832*ramp(7.158,10.854,t)
   if(i)move(dt)
   if(i===398)tap('Space')
   return [a.k,+a.current.az.toFixed(3),+a.current.el.toFixed(3),+a.current.zoom.toFixed(3),a.pose?.air]
 }
}
scene.samples=[0,.46,1.36,4.11,5.32,6.66,7.38,8.26,9.51,10.16,11.18,11.72]
