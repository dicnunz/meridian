// A hand-held inspection lamp. The arm follows an angular ramp,
// including turns across the heading seam. Keep its lens inside the
// clear radius of the person carrying it, even looking straight down.
const {sin,cos,atan2,exp,min,max,PI}=Math
const state=new WeakMap()
const clamp=(x,a,b)=>max(a,min(x,b))
function drag(lag,delta,t){
  // Integral of the relative speed, assuming constant angular
  // velocity over this frame. A bounded lag keeps fast turns legible.
  const a=exp(-t)
  return lag*a+delta*(-Math.expm1(-t))/t
}
export function handheld(U,p,now){
  let aim=state.get(p)
  const dt=aim?now-aim.time:0
  if(!aim||dt<=0||dt>.23||(aim.x-p.x)**2+(aim.z-p.z)**2>6.4){
    aim={twist:0,lift:0}
    state.set(p,aim)
  }else{
    const turn=p.yaw-aim.yaw
    const velocity=atan2(sin(turn),cos(turn))
    aim.twist=clamp(drag(aim.twist,velocity,24.34*dt),-.182,.182)
    aim.lift=clamp(drag(aim.lift,p.pitch-aim.pitch,21.31*dt),-.136,.136)
  }
  aim.x=p.x;aim.z=p.z;aim.time=now
  aim.yaw=p.yaw;aim.pitch=p.pitch
  const legs=p.hiker
  const w=2*PI*(legs?.gait||0)
  const air=clamp(legs?.air||0,0,1)
  const stride=clamp((legs?.speed||0)/2.947,0,1.27)*(1-air)
  const pulse=sin(1.54*now+.153*sin(now*2.29))
  const lift=.00316*pulse+.00103*sin(6.67*now)+stride*.0134*sin(w*2+.171)
  const sway=.0022*cos(1.57*now)+.00122*cos(now*5.11)+stride*.0222*sin(w-.237)
  const yaw=aim.yaw-aim.twist-.0272+sway
  const pitch=clamp(aim.pitch-aim.lift+.0142+lift-air*.062,-1.551,1.551)
  const dx=sin(yaw),dz=cos(yaw),t=cos(pitch),u=sin(pitch)
  const right=.155+.022*stride*cos(w-.36)+.063*aim.twist
  const reach=.114+.052*t+.016*stride*sin(w-.1)
  const below=.253-.038*u-.33*lift+.054*air
  U.torch.value.set(
    p.x-U.eye.value.x+dz*right+dx*reach,
    p.y+p.bob-U.eye.value.y-below,
    p.z-U.eye.value.z+dx*right-dz*reach,
    1.08-.518*U.day.value
  )
  U.torchRay.value.set(t*dx,u,-t*dz)
}
