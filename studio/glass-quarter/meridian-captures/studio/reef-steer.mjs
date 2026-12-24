const {sin,cos,min,max}=Math
const ease=(a,b,t)=>{let u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
export function swimplan(t,settings){
  const [at,yaw,north,turn1,turn2,tip,rise,focus,break1,release1,trail,forward,dip]=settings
  const look=yaw+(north-yaw)*ease(turn1,turn2,t)+tip*ease(6.6,10.3,t)
  const pitch=-.188+.291*ease(1.53,3.5,t)+rise*ease(3.92,7.65,t)+focus*ease(7.24,9.71,t)
  return {yaw:look,pitch:Math.min(.87,pitch),w:t<break1||t>=release1&&t<=trail||t>=forward&&t<10.15,dn:t>.52&&t<=dip}
}
