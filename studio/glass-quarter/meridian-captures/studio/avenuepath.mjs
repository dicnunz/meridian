// A climb over Bellwether, then let cruise hold the heading for the orbit.
const {cos,sin,hypot,abs,exp,min,max,round,atan2}=Math
const f=(a,b,t)=>{let x=min(1,max(0,(t-a)/(b-a)));return x*x*x*(10-15*x+6*x*x)}
export const launch=241
export const switchAt=615
export const startH=49.2
export function preset(i){
 const t=i/60
 const pitch=-.416+.434*f(.63,4.01,t)+.36*f(3.98,6.65,t)-.591*f(6.49,10.65,t)-.216*f(6.11,9.87,t)
 const yaw=-.044*f(5.11,7.58,t)+.129*f(8.14,10.25,t)
 const speed=5*round((40+14.6*f(.21,3.71,t)+15.27*f(3.77,6.75,t)-24.54*f(10.5,13.66,t)-15.721*f(15.01,17.61,t))/5)
 const lift=i>=293&&i<615
 return {t,yaw,pitch,speed,lift}
}
export function travel(){
 let x=240,y=43.332+startH,z=launch, vx=0,vy=0,vz=0
 const k=1-exp(-4.6/60)
 const out=[]
 for(let i=0;i<18*60;i++){
    let {t,yaw,pitch,speed,lift}=preset(i)
    const cruise=i>=switchAt
    const a=cruise?preset(switchAt).yaw:yaw
    const forward=speed*(cruise?1:cos(pitch))
    vx+=(sin(a)*forward-vx)*k
    vz+=(-cos(a)*forward-vz)*k
    vy+=(speed*(+lift+(cruise?0:sin(pitch)))-vy)*k
    if(i){
      x+=vx/60*(15000/(15000-(y+vy/60)))
      z+=vz/60
      y+=vy/60
    }
    let actual=[x,y,z]
    let line=[184.73-x,251.485-y,-543.227-z]
    const span=hypot(line[0],line[2])
    let angle=atan2(line[0],-line[2])
    let dip=atan2(line[1],span)
    out.push({i,t,speed,lift,actual,span,angle,dip,pitch,yaw})
 }
 return out
}
if(typeof process!=="undefined"&&process.argv[1]?.includes('avenuepath')){
  const path=travel()
  console.log('minH',min(...path.map(x=>x.actual[1])))
  for(let {t,speed,lift,actual,yaw,pitch,angle,dip} of path.filter(v=>v.i%30===0))console.log(t,...actual.map(round),speed,+lift,...[pitch,yaw,dip,angle].map(v=>+v.toFixed(2)))
}
