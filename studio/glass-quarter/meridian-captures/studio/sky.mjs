import {route,angleAt,roadAt,up,across,gate} from './turn.mjs'
const {min,max,abs,atan2,hypot,round,PI}=Math
const R=15000
let plan,road,finish
export const scene={
 name:'sky', title:'The Other Side', url:'site=0', fps:60, width:2304, duration:30.5,
 preroll:.624,cuts:[],samples:[0,.6,1.2,2,2.8,3.55,4.3,5.1,5.9,6.7,7.53,8.2,9,9.84,10.7,11.6,12.6,13.55,14.3,15.13,15.95,16.8,17.66,18.52,19.41,20.25,21,21.9,22.69,23.57,24.18,24.78,25.38,25.99,26.6,27.22,27.8,28.4,29.02,29.7,30.48],
 setup(){
  keys.clear();seek(0,{alt:2.33});light(16.75,0,63)
  p.now=30.84;p.zoom=1;p.flySpeed=10
  if(p.mode!=='fly')throw Error('Check free flight')
  road=c.motorway.roads[0]
  finish={x:-42094.6,y:35.18}
  Object.assign(finish,roadAt(road,finish.x))
  plan=route(p,finish)
  return [state(),finish,plan.residual,plan.a,plan.b]
 },
 control(i,t,dt){
  const fullYaw=angleAt(plan,i)
  const next=roadAt(road,finish.x+47)
  const facing=atan2(47,finish.z-next.z)
  if(i<=up){
   p.yaw=lerp(-.126+.387*ramp(0,4,t),fullYaw,ramp(3.15,up/60,t))
  }else if(i<=across)p.yaw=fullYaw
  else if(i<=gate){
    p.yaw=lerp(fullYaw,facing,ramp(across/60,23.7,t))
  }else{
    const span=42
    const goal=roadAt(road,p.x+span)
    p.yaw=atan2(span,p.z-goal.z)
  }
  p.pitch=.099-.774*ramp(.55,4.51,t)+.568*ramp(4.95,9.59,t)-.47*ramp(10.35,15.55,t)-.687*ramp(17.04,21.52,t)+1.23*ramp(21.94,27.47,t)+.078*ramp(27.94,30.9,t)
  s.fov=62+8*ramp(1.06,6.43,t)+6*ramp(8.36,13.67,t)-5*ramp(17.4,21.5,t)-6*ramp(24.5,28.18,t)
  const speed=i<=gate?plan.speed[i]:95
  hold('e',i<=up);hold('d',i>up&&i<=across)
  hold('q',i>across&&i<=gate);hold('w',i>gate)
  p.flySpeed=Math.max(10,speed>450?speed/7.5:speed)
  hold('ShiftLeft',speed>450)
  if(i)move(dt)
  if(i>0 && i<=gate){
   const target=plan.data[i-1]
   const err=hypot((p.x-target[0]+PI*3*R)%(2*PI*R)-PI*R,p.y-target[1],p.z-target[2])
   if(!(err<.008))throw Error('Divergence '+err+' '+[i,p.x,p.y,p.z]+' vs '+target)
  }
  const above=i>=gate?p.z-roadAt(road,p.x).z:0
  if(i>gate&&(Math.abs(above)>1||p.y<24||p.y>42))throw Error('Overpass '+JSON.stringify([i,p.x,p.y,p.z,above]))
  return [p.flySpeed,round(p.x),round(p.y),round(p.z),round(p.v),round(100*above)/100]
 }
}
