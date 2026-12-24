export const scene={
 name:'bridge',title:'Starlight Bridge',url:'visit=bridge',fps:60,width:2304,duration:16.5,preroll:.84,
 cuts:[8.45],samples:[0,.72,1.5,2.7,3.05,3.88,4.28,5.01,5.74,6.7,7.28,8.41,8.5,9.4,10.41,11,12.12,13.3,14.15,15.1,15.8,16.49],
 setup(){
  keys.clear();c.motorway.traffic.reset()
  p.now=.02+6.922731*72
  p.model=5;p.paint=0;p.driveCam=0
  c.landAtActivity({key:'bridge',code:'R',hour:17.5})
  light(17.56,0,68)
  p.pitch=-.104
  p.zoom=1
  draw()
  return state()
 },
 control(i,t,dt){
  const chase=i>=507
  if(i===507){tap('c');tap('c');tap('c')}
  if(i){
    const a=t-dt
    hold('w')
    hold('ShiftLeft')
    hold('a', [.382,2.67,14.68].some(v=>v<=a&&a<v+.17))
    hold('d', [9.18,11.88].some(v=>v<=a&&a<v+.17))
    move(dt)
  }
  if(!chase) {
    s.fov=66.2+5.5*ramp(0,7.15,t)
    p.yaw=p.heading-.057*Math.sin(Math.PI*ease(.25,1.92,t))+.166*Math.sin(Math.PI*ease(2.76,5.16,t))-.018*ease(5,6.65,t)
    p.pitch=-.124+.062*ease(1.28,5.67,t)-.021*ease(6.02,8.55,t)
  }else{
    p.lastLook=p.now
    s.fov=55.74+2.58*ramp(9.61,15.23,t)
    p.pitch=-.12-.077*ease(8.37,11.94,t)+.093*ease(12.11,16.8,t)
    p.yaw=p.heading-.045+.107*ease(8.56,11.82,t)-.088*ease(12.6,16,t)
  }
  if(p.mode!=='drive'||p.v<16||p.driveCam!==(chase?3:0))throw Error('Unexpected vehicle state at '+i)
  return [p.driveCam,Math.round(p.v*3.6),p.assist?.lane,!!p.braking,Math.round(p.trip),p.warnUntil>p.now?1:0]
 }
}
