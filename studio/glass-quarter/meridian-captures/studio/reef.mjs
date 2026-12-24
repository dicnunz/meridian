import {swimplan} from './reef-steer.mjs'
const plan=[195.06851,-1.47565,-2.16987,1.97638,6.331,-.47953,.20935,.19799,1.42019,3.37182,6.01694,9.16101,.78109]
export const scene={
 name:'reef',title:'Sunfish Shoal',duration:16.25,url:'visit=reef',fps:60,width:2304,cuts:[],preroll:.56,intermediate:true,
 samples:[0,.5,.92,1.53,2.17,2.88,3.52,4.06,4.53,5.16,5.87,6.51,7.12,7.73,8.43,9,9.76,10.21,10.73,11.15,11.45,11.82,12.15,12.45,12.75,13.23,13.63,14,14.73,15.23,15.85,16.18],
 setup(){
   keys.clear();if(p.pastime||p.derby)tap('x')
   seek(20);p.now=plan[0];light(12.56,0,65)
   if(!p.dive)throw Error('Dive')
   return state()
 },
 control(i,t,dt){
   const {yaw,pitch,w,dn}=swimplan(t,plan)
   p.yaw=yaw+2.734*ramp(9.653,14.591,t)
   p.pitch=pitch+.652*ramp(9.92,11.367,t)-1.082*ramp(11.29,13.622,t)+.201*ramp(13.33,15.616,t)
   s.fov=64-12*ramp(.455,2.7,t)+8*ramp(3.08,5.696,t)-9*ramp(6.257,8.886,t)+20*ramp(9.32,12.33,t)
   if(i===46||i===278)tap('z')
   hold('w',w||t>10.15)
   hold('q',dn)
   hold('e',t>10.78&&!!p.dive)
   hold('ShiftLeft',t>11.14&&!!p.dive)
   if(i)move(dt)
   return [p.mode,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),p.dive?.lamp,Math.round(p.v*10)/10]
 }
}
