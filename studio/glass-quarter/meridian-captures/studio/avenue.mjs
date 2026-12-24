import {launch,switchAt,startH,preset} from './avenuepath.mjs'
const {sin,cos,atan2,hypot,PI,max,min}=Math
const bx=-12.5*PI*30000/64,bz=8593.75
const hr=19.294
export const scene={
 name:'avenue',title:'Into the Blue',url:'site=34',duration:19.4,width:2304,fps:60,cuts:[],preroll:.592,
 samples:[0,.33,.97,1.47,1.99,2.52,3.09,3.57,4.05,4.43,4.89,5.26,5.62,5.98,6.33,6.6,6.97,7.49,8.06,8.76,9.45,10.08,10.42,10.97,11.57,12.06,12.68,13.21,13.83,14.44,15.11,15.76,16.37,17.13,17.87,18.49,19.06,19.37],
 setup(){
  keys.clear();if(p.pastime)tap('x')
  seek(34,{x:bx+240,z:bz+launch,alt:startH,yaw:0,pitch:preset(0).pitch})
  if(p.mode!=='fly')throw Error('Free flight')
  light(hr,0,70);p.now=10.4;p.zoom=1
  return state()
 },
 control(i,t,dt){
    let a=preset(i)
    const u=p.x-bx,v=p.z-bz
    hold('w',i<switchAt)
    hold('e',a.lift)
    p.yaw=a.yaw;p.pitch=a.pitch;p.flySpeed=a.speed
    if(i===switchAt)tap('r')
    if(i>=switchAt){
      if(!p.cruise)throw Error('Lost course')
      const turn=ease(switchAt/60,11.975,t)
      const x=184.73-u,y=251.485-p.y,z=-543.227-v
      p.yaw=lerp(a.yaw,atan2(x,-z)+.009-.093*ramp(15.114,19.239,t),turn)
      p.pitch=lerp(a.pitch,atan2(y,hypot(x,z))+.009-.093*ramp(11.812,13.616,t)+.388*ramp(13.825,18.723,t),turn)
    }
    s.fov=62+11*ramp(.47,4.812,t)-3.67*ramp(6.52,8.86,t)+6.54*ramp(9.07,12.1,t)-10.928*ramp(14.28,19.67,t)
    if(i)move(dt)
    if((p.y<51.4)||(t<6.558&&(u<236||u>244)))throw Error('Flyway '+[i,p.y,u,v])
    return [Math.round(u),Math.round(p.y),Math.round(v),+p.yaw.toFixed(3),+p.pitch.toFixed(3)]
 }
}
