import { readFileSync } from 'node:fs'
const {sin,cos,PI,hypot,atan2,abs,pow}=Math
const read=id=>{let {v,report}=JSON.parse(readFileSync('studio/press-shots/receipts/'+id+'.json','utf8'))
 const [x,y,z]=report.eye||report.pose
 const {hour,weather,profile,mm,time,f,ev,wb,yaw,pitch}=v
 return {at:[x,z,.25],y,hour,weather,profile,mm,time,f,ev,wb,yaw,pitch,focus:report.opt.focus}
}
const mix=(a,b,t)=>a+t*(b-a),sm=t=>t*t*(3-2*t),smooth=t=>.5*t+.5*sm(t)
const point=([x,y,z],[a,b,c],opts={})=>({...opts,at:[x,z,.25],y,yaw:atan2(a-x,z-c),pitch:atan2(b-y,hypot(x-a,z-c)),focus:hypot(x-a,y-b,z-c)})
const plant=(p,a,opts)=>point([39+p[0],2.96+p[1],p[2]-25831],[39+a[0],2.96+a[1],a[2]-25831],opts)
const shot=(frame,n,width=1920)=>({frame,n,width})
const hall=u=>{
  const t=.88*u+.12*sm(u),v=plant([5.61-1.282*t,1.535+.205*t+.033*sin(PI*u),22.99-5.48*t],[1.42-1.217*t,3.204+.196*t,-4.683],{hour:16.17,time:21.46+2.47*u,profile:5,weather:0,mm:20.83-.62*t,f:4,ev:.123,wb:5510})
  v.yaw-=.011
  v.focus=12.96-3.7*t
  return v
}
const letter=u=>{
  const t=.59*u+.41*(1-(1-u)**3)
  const x=.117-.149*t,z=.071-.12*t
  const v=point([22.329+x,4.704-.034*t,-25843.292+z],[21.721,4.675,-25843.545],{time:3.744+2.81*u,hour:21.319,weather:0,mm:39.4,ev:.595,wb:5600,f:6.3,profile:4})
  v.pitch-=.005+.006*cos(u*PI)
  v.yaw+=.002-.016*t
  return v
}
export const tracks={hall:shot(hall,75),letter:shot(letter,85,1664)}
// End the climb at the lake-facing side of the house. Make the horizon lift as the foreground falls.
function home(u){
 const t=.62*u+.38*(1-(1-u)**2),a=sm(u),v=point([1.66+7.04*t,142.714+5.96*(.48*t+.52*a),-25180.74-11.98*t],
  [21.975+3.34*t,139.31+1.5*t,-25239.946+1.1*t],{mm:21.97-4.03*t,ev:.345+.02*a,f:5.6,profile:4,time:43.77+2.9*u,wb:5430,weather:1,hour:17.769+.049*t})
 v.pitch-=.044*a; v.yaw+=.043*t;v.focus=50-10*t
 return v
}
function car(u){
 const t=.88*u+.12*sm(u)
 const a=-.24+.524*t, radius=5.3-.51*t, theta=.689+a, x=35.27-radius*sin(theta), z=-25800.82+radius*cos(theta)
 const v=point([x,3.445+.209*t,z],[35.27,3.885,-25800.82],{mm:28.3-1.14*t,hour:7.93,time:508.03+1.233*u,f:2.5,ev:.307,wb:5510,profile:0,weather:0,settings:{front:true}})
 v.yaw+=.015-.049*t;v.focus=4.022-.42*t;
 return v
}
function grove(u){
 const b=read('PressB/family'), t=u-.5
 const v=point([b.at[0]+1.03*t,b.y+.182*t,b.at[1]-.149*t+.49],[-17431.3441263-.167*t,24.859,-38920.68],{...b,time:58.21+2.37*t,mm:35.755+1.1*t})
 v.pitch-=.021; v.focus=7.42-.28*t; v.f=2.8;return v
}
function barley(u){
 const b=read('F/detail'),t=u-.5
 b.time+=1.435*t;b.at[1]+=.191*t;b.at[0]-=.067*t;b.y+=.148*t;b.yaw-=.064*t;b.pitch+=.038*t
 b.focus=1.14+.9*sm(u);b.f=3.2
 return b
}
Object.assign(tracks,{home:shot(home,86,1728),car:shot(car,37,1584),grove:shot(grove,89,1680),barley:shot(barley,39,1696)})
// Option for a frame at the same timestamp with the herd in its settled pose.
tracks.retake=tracks.grove
