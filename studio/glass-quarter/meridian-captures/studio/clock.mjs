import {lead,steps,approach} from './stride.mjs'
const epoch=181.10902
const when=15.46
export const scene={
 name:'clock',title:'Under the Clock',url:'visit=orrery',duration:16,width:3840,out:[3840,2160],fps:60,cuts:[],preroll:.648,
 samples:[0,.56,1.27,2.15,2.72,3.28,3.83,4.44,4.96,5.45,5.96,6.51,7.05,7.71,8.26,8.78,9.1,9.46,9.89,10.32,10.79,11.14,11.83,12.45,13.41,14.19,14.75,15.3,15.94],
 setup(){
   keys.clear()
   if(p.pastime||p.derby)tap('x')
   c.landAtActivity({code:'D0',key:'orrery',hour:when})
   light(when,0,61.6)
   p.now=epoch-(steps+approach)/60
   p.yaw=0; p.pitch=.11
   hold('s');tick(steps)
   hold('s',false);hold('w');tick(approach)
   if(p.mode!=='walk')throw Error('Need Palm Court')
   p.yaw=lead(0).yaw
   draw()
   return [state(),p.vz]
 },
 control(i,t,dt){
   const v=lead(i)
   hold('q',v.slow);hold('w',v.w);hold('a',v.a);hold('s',v.s)
   p.yaw=v.yaw; p.pitch=v.pitch; s.fov=v.fov
   if(i)move(dt)
   const x=p.x+12.5*Math.PI*3e4/64, z=p.z-8593.75
   const label=document.querySelector('#liftlabel')
   if(i===535) {
     draw()
     if(!label.textContent.match(/Wind fountain/i))throw Error('Missing handwheel '+JSON.stringify([state(),x,z]))
     tap('x')
   }
   if(i===563&&!label.textContent.match(/Close valve/i))throw Error('Orrery')
   if(i===533&&Math.hypot(x-3.812,z+.311)>.081)throw Error('Walk '+x+' '+z)
   return [+x.toFixed(3),+z.toFixed(3),+p.v.toFixed(3),label.textContent]
 }
}
