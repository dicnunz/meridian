// Native portrait composition, one unbroken flight using the same E, D, Q, W route.
import {scene as route} from './sky.mjs'
export const scene={
 ...route, name:'vertical',title:'Over the Divide',portrait:true,width:1296,duration:30,
 samples:[0,.5,1.2,2,3,4.2,5.3,6.4,7.3,8.1,9.35,10.6,11.9,13.1,14.6,15.97,17.31,18.7,19.84,21.4,22.46,23.29,24,24.64,25.3,25.98,26.76,27.69,28.42,29.02,29.95],
 control(i,t,dt){
    const v=route.control(i,t,dt)
    s.fov=71.6+4.4*ramp(.1,4.7,t)-6*ramp(24.22,27.69,t)
    if(i<=590) {
      p.yaw+=.684*(1-ramp(.19,3.9,t))-.13*Math.sin(Math.PI*ease(2.4,8,t))
      p.pitch-=.096*(1-ease(.65,3.7,t))
    }
    p.pitch+=.201*ramp(5.56,10.3,t)-.172*ramp(11,15.26,t)-.029*ramp(16,19,t)
    return v
 }
}
