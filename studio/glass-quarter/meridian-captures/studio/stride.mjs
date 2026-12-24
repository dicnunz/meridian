// The hour at the Exchange. Standard W/A, Q for a slow walk and S to back up.
const {PI,sin,cos,exp,hypot,min,max,atan2}=Math
const swing=(a,b,t)=>{let x=min(1,max(0,(t-a)/(b-a)));return x*x*x*(10+x*(6*x-15))}
export const origin=[3.929,-.239]
export const steps=399,approach=24
export function lead(i){
 const t=i/60
 let yaw=-.063+.093*swing(.32,3.641,t)-.012*swing(3.79,4.654,t)+1.555*swing(4.39,8.418,t)
 let pitch=.094+.285*swing(.159,3.253,t)-.371*swing(3.26,6.06,t)-.363*swing(6.33,8.807,t)+.644*swing(9.836,13.61,t)-.221*swing(13.37,16.731,t)
 let fov=61.6+6.542*swing(.72,4.172,t)-6.81*swing(4.56,8.324,t)-4.32*swing(8.7,9.66,t)+10.136*swing(9.754,12.89,t)-4.492*swing(13.39,16.371,t)
 yaw+=.032*swing(6.43,8.63,t)-.036*swing(9.65,12.45,t)
 const onward=i<485&&yaw<PI*.375
 const side=i<485&&yaw>=PI*.125
 const back=i>638&&i<775
 const latter=i>721&&i<857
 yaw+=.434*swing(11.47,14.82,t)
 return {yaw,pitch,fov,slow:i>297,w:onward,a:side||latter,s:back}
}
export function path(){
 let x=origin[0],z=origin[1],vx=0,vz=0,inc=1-exp(-13/60)
 let path=[]
 for(let i=1-steps-approach;i<16*60;i++){
   let {yaw,pitch,fov,slow,w,a,s}=i>0?lead(i):{yaw:0,w:i>-approach,a:false,s:i<=-approach,slow:false}
   let rate=slow?1.5:3.45, f=+w-+s, q=-a
   const mult=rate/max(1,hypot(f,q))
   vx+=((sin(yaw)*f+cos(yaw)*q)*mult-vx)*inc
   vz+=((-cos(yaw)*f+sin(yaw)*q)*mult-vz)*inc
   x+=vx/60;z+=vz/60
   if(i>=0)path.push([x,z,yaw,pitch,fov])
 }
 return path
}
